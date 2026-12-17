import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';

const COLLECTIONS = ['tasks', 'stories', 'time', 'log', 'config'];
const ADMIN = 'Даниил Щедрин';
const clone = value => JSON.parse(JSON.stringify(value));
const digest = value => createHash('sha256').update(value).digest('hex');
const fail = (code, error) => ({ ok: false, code, error });
const validId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(id) && !['__proto__', 'constructor', 'prototype'].includes(id);
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
function comparable(value) {
  if (Array.isArray(value)) return value.map(comparable);
  if (!object(value)) return value;
  return Object.fromEntries(Object.keys(value).filter(key => key !== 'updatedAt').sort().map(key => [key, comparable(value[key])]));
}

export class BacklogStore {
  constructor({ filename, pin, seed, now = Date.now }) {
    this.now = now;
    this.seed = clone(seed);
    this.db = new DatabaseSync(filename);
    this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS board(id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, state TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS admin(id INTEGER PRIMARY KEY CHECK(id=1), salt TEXT NOT NULL, hash BLOB NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY, expires INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS attempts(ip TEXT PRIMARY KEY, started INTEGER NOT NULL, failures INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS requests(id TEXT PRIMARY KEY, session_hash TEXT NOT NULL, created INTEGER NOT NULL);`);
    if (!this.db.prepare('SELECT 1 FROM admin').get()) {
      if (!pin) throw new Error('An editor PIN is required for the first start');
      const salt = randomBytes(24).toString('hex');
      this.db.prepare('INSERT INTO admin VALUES(1,?,?)').run(salt, scryptSync(pin, salt, 32));
    }
    if (!this.db.prepare('SELECT 1 FROM board').get()) {
      const state = Object.fromEntries(COLLECTIONS.map(key => [key, object(seed?.[key]) ? clone(seed[key]) : {}]));
      this.db.prepare('INSERT INTO board VALUES(1,0,?)').run(JSON.stringify(state));
    }
  }
  read(revision) {
    const row = this.db.prepare('SELECT revision,state FROM board WHERE id=1').get();
    const state = JSON.parse(row.state);
    const canImport = ['tasks', 'stories', 'time', 'config'].every(key => JSON.stringify(comparable(state[key])) === JSON.stringify(comparable(this.seed[key] || {})));
    return revision === row.revision ? { ok: true, revision: row.revision, canImport, unchanged: true }
      : { ok: true, revision: row.revision, canImport, state };
  }
  snapshot(revision, editor = false) {
    const result = this.read(revision);
    if (result.state) {
      // Older clients persist the entire state. Keep private history separate.
      if (editor) result.history = result.state.log;
      result.state.log = {};
    }
    return result;
  }
  handle(request, ip = 'unknown') {
    if (!object(request)) return fail('INVALID', 'Некорректный запрос.');
    const now = this.now();
    if (request.action === 'read' && !request.token) return this.snapshot(request.revision);
    if (request.action === 'login') {
      const previous = this.db.prepare('SELECT * FROM attempts WHERE ip=?').get(ip);
      const active = previous && now - previous.started < 15 * 60_000;
      if (active && previous.failures >= 5) return fail('RATE_LIMIT', 'Слишком много попыток. Повторите через 15 минут.');
      const admin = this.db.prepare('SELECT salt,hash FROM admin WHERE id=1').get();
      const supplied = typeof request.pin === 'string' && request.pin.length <= 100 ? request.pin : '';
      if (!timingSafeEqual(scryptSync(supplied, admin.salt, 32), Buffer.from(admin.hash))) {
        this.db.prepare('INSERT OR REPLACE INTO attempts VALUES(?,?,?)').run(ip, active ? previous.started : now, active ? previous.failures + 1 : 1);
        return fail('AUTH', 'Неверный пароль. Попробуйте ещё раз.');
      }
      this.db.prepare('DELETE FROM attempts WHERE ip=?').run(ip);
      this.db.prepare('DELETE FROM sessions WHERE expires<?').run(now);
      this.db.prepare('DELETE FROM requests WHERE created<?').run(now - 24 * 60 * 60_000);
      const token = randomBytes(32).toString('hex'), expires = now + 8 * 60 * 60_000;
      this.db.prepare('INSERT INTO sessions VALUES(?,?)').run(digest(token), expires);
      return { ok: true, token, expires, ...this.snapshot(undefined, true) };
    }
    const token = typeof request.token === 'string' ? request.token : '';
    const sessionHash = digest(token), session = this.db.prepare('SELECT expires FROM sessions WHERE hash=?').get(sessionHash);
    if (!session || session.expires <= now) return fail('AUTH', 'Войдите как Даниил по паролю.');
    if (request.action === 'read') return this.snapshot(request.revision, true);
    if (request.action === 'logout') {
      this.db.prepare('DELETE FROM sessions WHERE hash=?').run(sessionHash);
      return { ok: true };
    }
    if (!['write', 'import'].includes(request.action)) return fail('INVALID', 'Неизвестное действие.');
    if (!validId(request.requestId) || !Array.isArray(request.ops) || request.ops.length > 500) return fail('INVALID', 'Некорректный пакет правок.');
    const duplicate = this.db.prepare('SELECT session_hash FROM requests WHERE id=?').get(request.requestId);
    if (duplicate) return duplicate.session_hash === sessionHash ? this.snapshot(undefined, true) : fail('INVALID', 'Идентификатор запроса уже занят.');
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const current = this.read();
      if (request.revision !== current.revision || (request.action === 'import' && !current.canImport)) {
        this.db.exec('ROLLBACK');
        return fail('CONFLICT', 'Общая доска уже изменилась. Данные обновлены: повторите правку.');
      }
      const state = current.state;
      for (const op of request.ops) {
        if (!object(op) || !COLLECTIONS.includes(op.collection) || !validId(op.id) || !['set', 'update', 'delete'].includes(op.type)) throw new Error('Некорректная операция.');
        if (op.collection === 'config' && op.id !== 'main') throw new Error('Неизвестная настройка.');
        const collection = op.collection === 'config' ? { main: state.config } : state[op.collection];
        if (op.type === 'delete') {
          if (op.collection === 'config') throw new Error('Нельзя удалить настройки.');
          delete collection[op.id];
          if (op.collection === 'tasks') {
            for (const story of Object.values(state.stories)) story.tasks = (story.tasks || []).filter(id => id !== op.id);
            for (const [id, entry] of Object.entries(state.time)) if (entry.task === op.id) delete state.time[id];
          }
          continue;
        }
        if (!object(op.value) || JSON.stringify(op.value).length > 100_000 || ['__proto__', 'constructor', 'prototype'].some(key => Object.hasOwn(op.value, key))) throw new Error('Некорректные данные.');
        if (op.type === 'update' && !Object.hasOwn(collection, op.id)) throw new Error('Запись уже удалена.');
        const value = op.type === 'update' ? { ...collection[op.id], ...op.value } : clone(op.value);
        if (op.collection === 'tasks' && (!['plan', 'doing', 'review', 'done'].includes(value.status) || typeof value.name !== 'string' || !value.name.trim())) throw new Error('Укажите название и корректный статус задачи.');
        if (op.collection === 'stories' && (!Array.isArray(value.tasks) || value.tasks.some(id => !Object.hasOwn(state.tasks, id)))) throw new Error('В истории есть неизвестная задача.');
        if (['log', 'time'].includes(op.collection)) value.who = ADMIN;
        if (op.collection === 'time' && (!Object.hasOwn(state.tasks, value.task) || !(Number(value.hours) > 0))) throw new Error('Некорректная запись времени.');
        if (op.collection === 'config') state.config = value; else collection[op.id] = value;
      }
      const logs = Object.entries(state.log).sort((a, b) => (b[1].ts || 0) - (a[1].ts || 0));
      for (const [id] of logs.slice(200)) delete state.log[id];
      this.db.prepare('UPDATE board SET revision=?,state=? WHERE id=1').run(current.revision + 1, JSON.stringify(state));
      this.db.prepare('INSERT INTO requests VALUES(?,?,?)').run(request.requestId, sessionHash, now);
      this.db.exec('COMMIT');
      return this.snapshot(undefined, true);
    } catch (error) {
      this.db.exec('ROLLBACK');
      return fail('INVALID', error.message);
    }
  }
  close() { this.db.close(); }
}
