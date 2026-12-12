import { afterEach, expect, it, vi } from 'vitest';
import { Window } from 'happy-dom';
import { readFileSync } from 'node:fs';
import { BacklogStore } from '../backlog/store.mjs';

const source = readFileSync(new URL('../public/backlog/shared.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../public/backlog/index.html', import.meta.url), 'utf8');
const resources = [];
const seed = { tasks: { t1: { id: 't1', code: '1.1', name: 'Миссия', owner: 'Команда', status: 'plan', stage: 1, ms: 'k1', plan: 1, comp: 'c_proj' } }, stories: { a: { id: 'a', code: 'И-1', want: 'пройти миссию', role: 'Игрок', why: 'учиться', delivery: 'first', tasks: ['t1'] }, b: { id: 'b', code: 'И-2', want: 'увидеть итог', role: 'Игрок', why: 'сравнить', delivery: 'later', tasks: [] } }, config: {}, time: {}, log: {} };
function client(store) {
  const w = new Window({ url: 'https://busig-inc.github.io/demo-repository/backlog/', settings: { enableJavaScriptEvaluation: true, suppressInsecureJavaScriptEnvironmentWarning: true } });
  w.fetch = async (_url, init) => Response.json(store.handle(JSON.parse(init.body), 'test'));
  w.eval(source);
  const db = w.BacklogShared.connect({ endpoint: 'https://example.test/webhook/backlog-sync', pollMs: 100_000 });
  resources.push(w); return { w, db };
}
afterEach(async () => { for (const w of resources.splice(0)) { await w.happyDOM.abort(); w.close(); } });
it('два независимых браузера видят один статус и одни связи с историями', async () => {
  const store = new BacklogStore({ filename: ':memory:', pin: '4321', seed });
  try {
    const admin = client(store), guest = client(store); let state;
    guest.db.collection('tasks').onSnapshot(snapshot => { state = snapshot.docs[0]?.data(); });
    await guest.db.refresh(); await admin.db.login('4321');
    await admin.db.doc('tasks/t1').update({ status: 'done' });
    await guest.db.refresh(); expect(state.status).toBe('done');
    await admin.db.batch([{ type: 'update', collection: 'stories', id: 'a', value: { tasks: [] } }, { type: 'update', collection: 'stories', id: 'b', value: { tasks: ['t1'] } }]);
    let stories; guest.db.collection('stories').onSnapshot(s => { stories = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); });
    await guest.db.refresh(); expect(stories.a.tasks).toEqual([]); expect(stories.b.tasks).toEqual(['t1']);
    await expect(guest.db.doc('tasks/t1').update({ status: 'plan' })).rejects.toMatchObject({ code: 'AUTH' });
  } finally { store.close(); }
});
it('при обрыве связи сохраняет копию для просмотра и не пишет в локальную доску', async () => {
  const store = new BacklogStore({ filename: ':memory:', pin: '4321', seed });
  try {
    const { w, db } = client(store); await db.login('4321');
    w.fetch = async () => { throw new Error('offline'); };
    await expect(db.refresh()).rejects.toThrow(); expect(db.online).toBe(false);
    await expect(db.doc('tasks/t1').update({ status: 'done' })).rejects.toThrow();
    expect(store.handle({ action: 'read' }).state.tasks.t1.status).toBe('plan');
    expect(w.localStorage.getItem('baf-local-v1')).toBeNull();
    expect(JSON.parse(w.localStorage.getItem('baf-shared-cache-v1')).state.tasks.t1.status).toBe('plan');
  } finally { store.close(); }
});
it('сериализует быстрые правки без потери статуса и исполнителя', async () => {
  const store = new BacklogStore({ filename: ':memory:', pin: '4321', seed });
  try {
    const { db } = client(store); await db.login('4321');
    await Promise.all([db.doc('tasks/t1').update({ status: 'done' }), db.doc('tasks/t1').update({ owner: 'Мария Андриевская' })]);
    expect(store.handle({ action: 'read' }).state.tasks.t1).toMatchObject({ status: 'done', owner: 'Мария Андриевская' });
  } finally { store.close(); }
});
it('после отказа сохранения повторно отдаёт подтверждённое состояние подписчикам', async () => {
  const store = new BacklogStore({ filename: ':memory:', pin: '4321', seed });
  try {
    const { w, db } = client(store); await db.login('4321'); let received = 0;
    db.collection('tasks').onSnapshot(() => { received++; }); await new Promise(resolve => setTimeout(resolve, 0));
    const before = received; w.fetch = async () => { throw new Error('offline'); };
    await expect(db.doc('tasks/t1').update({ status: 'done' })).rejects.toThrow();
    expect(received).toBeGreaterThan(before);
  } finally { store.close(); }
});
it('страница сама подключается к общей базе и показывает правку гостю', async () => {
  const store = new BacklogStore({ filename: ':memory:', pin: '4321', seed });
  const page = async () => {
    const w = new Window({ url: 'https://busig-inc.github.io/demo-repository/backlog/', settings: { enableJavaScriptEvaluation: true, suppressInsecureJavaScriptEnvironmentWarning: true, disableJavaScriptFileLoading: true, disableCSSFileLoading: true } }); resources.push(w);
    w.localStorage.setItem('baf-me', '');
    w.fetch = async (url, init) => String(url).includes('shared-config.json') ? Response.json({ enabled: true, endpoint: 'https://example.test/webhook/backlog-sync', pollMs: 20 }) : Response.json(store.handle(JSON.parse(init.body), 'page'));
    w.document.write(html.replace(/<script>[\s\S]*?<\/script>/g, '')); w.eval(source); w.eval(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
    await vi.waitFor(() => expect(w.document.querySelector('#syncTxt').textContent).toContain('общая доска'));
    w.document.querySelector('[data-tab="backlog"]').click(); return w;
  };
  try {
    const admin = await page(), guest = await page();
    admin.document.querySelector('#loginEditor').click(); admin.document.querySelector('#adminPassword').value = '4321'; admin.document.querySelector('#adminLogin').requestSubmit();
    await vi.waitFor(() => expect(admin.document.querySelector('[data-f2="status"]').disabled).toBe(false));
    const field = admin.document.querySelector('[data-f2="status"]'); field.value = 'done'; field.dispatchEvent(new admin.Event('change', { bubbles: true })); field.blur();
    await vi.waitFor(() => expect(guest.document.querySelector('[data-f2="status"] option[selected]').getAttribute('value')).toBe('done'));
    expect(guest.document.querySelector('[data-f2="status"]').disabled).toBe(true);
  } finally { store.close(); }
});
it('после перезагрузки без сети показывает последнюю общую копию в режиме просмотра', async () => {
  const w = new Window({ url: 'https://busig-inc.github.io/demo-repository/backlog/', settings: { enableJavaScriptEvaluation: true, suppressInsecureJavaScriptEnvironmentWarning: true, disableJavaScriptFileLoading: true, disableCSSFileLoading: true } }); resources.push(w);
  w.localStorage.setItem('baf-me', 'Даниил Щедрин');
  w.localStorage.setItem('baf-shared-config-v1', JSON.stringify({ enabled: true, endpoint: 'https://example.test/webhook/backlog-sync' }));
  w.localStorage.setItem('baf-shared-cache-v1', JSON.stringify({ revision: 5, state: seed }));
  w.fetch = async () => { throw new Error('offline'); };
  w.document.write(html.replace(/<script>[\s\S]*?<\/script>/g, '')); w.eval(source); w.eval(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
  await vi.waitFor(() => expect(w.document.querySelector('#main h1')).not.toBeNull());
  w.document.querySelector('[data-tab="backlog"]').click();
  expect(w.document.querySelector('[data-f2="status"]').disabled).toBe(true);
  expect(w.document.querySelector('#main').textContent).toContain('Миссия');
});
