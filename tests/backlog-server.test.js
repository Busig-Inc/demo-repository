import { afterEach, describe, expect, it } from 'vitest';
import { BacklogStore } from '../backlog/store.mjs';

const stores = [];
const seed = () => ({ tasks: { t1: { id: 't1', name: 'Проверить миссию', status: 'plan', owner: 'Команда' } }, stories: { s1: { id: 's1', tasks: ['t1'] }, s2: { id: 's2', tasks: [] } }, time: {}, log: {}, config: {} });
function create() { const store = new BacklogStore({ filename: ':memory:', pin: 'test-editor', seed: seed() }); stores.push(store); return store; }
const login = store => store.handle({ action: 'login', pin: 'test-editor' }, 'test').token;
const write = (store, token, ops, extra = {}) => store.handle({ action: 'write', token, requestId: crypto.randomUUID(), revision: store.handle({ action: 'read' }).revision, ops, ...extra });
afterEach(() => { for (const store of stores.splice(0)) store.close(); });

describe('общая база бэклога', () => {
  it('отдаёт журнал только в действующей сессии, в том числе при неизменной версии', () => {
    let now = Date.now();
    const data = seed(); data.log.entry = { text: 'Закрытая правка' };
    const store = new BacklogStore({ filename: ':memory:', pin: 'test-editor', seed: data, now: () => now });
    stores.push(store);
    const viewer = store.handle({ action: 'read', me: 'Даниил Щедрин', editor: true });
    expect(viewer.state.log).toEqual({});
    expect(JSON.stringify(viewer)).not.toContain('Закрытая правка');
    const session = store.handle({ action: 'login', pin: 'test-editor' });
    expect(session.history).toEqual(data.log);
    expect(store.handle({ action: 'read', token: session.token }).history).toEqual(data.log);
    store.handle({ action: 'logout', token: session.token });
    expect(store.handle({ action: 'read', token: session.token }).code).toBe('AUTH');
    const token = login(store);
    now += 9 * 3600000;
    expect(store.handle({ action: 'read', token, revision: viewer.revision }).code).toBe('AUTH');
  });
  it('показывает правку Даниила всем читателям, не отдавая сессию и пароль', () => {
    const store = create(), token = login(store);
    expect(write(store, token, [{ type: 'update', collection: 'tasks', id: 't1', value: { status: 'done', owner: 'Мария Андриевская' } }]).ok).toBe(true);
    const viewer = store.handle({ action: 'read' });
    expect(viewer.state.tasks.t1.status).toBe('done'); expect(viewer.state.tasks.t1.owner).toBe('Мария Андриевская');
    expect(JSON.stringify(viewer)).not.toContain(token); expect(JSON.stringify(viewer)).not.toContain('test-editor');
    expect(store.handle({ action: 'read', revision: viewer.revision }).unchanged).toBe(true);
  });
  it('отказывает гостю, неверному паролю и завершённой сессии', () => {
    const store = create();
    expect(store.handle({ action: 'login', pin: '0000' }, 'wrong').code).toBe('AUTH');
    expect(write(store, '', [{ type: 'update', collection: 'tasks', id: 't1', value: { status: 'done' } }]).code).toBe('AUTH');
    const token = login(store); store.handle({ action: 'logout', token });
    expect(write(store, token, [{ type: 'delete', collection: 'tasks', id: 't1' }]).code).toBe('AUTH');
    expect(store.handle({ action: 'read' }).state.tasks.t1.status).toBe('plan');
  });
  it('ограничивает подбор пароля', () => {
    const store = create();
    for (let i = 0; i < 5; i++) expect(store.handle({ action: 'login', pin: 'bad' }, 'attacker').code).toBe('AUTH');
    expect(store.handle({ action: 'login', pin: 'test-editor' }, 'attacker').code).toBe('RATE_LIMIT');
    expect(store.handle({ action: 'login', pin: 'test-editor' }, 'daniil').ok).toBe(true);
  });
  it('сохраняет перенос между историями одной транзакцией и не повторяет запрос', () => {
    const store = create(), token = login(store), revision = store.handle({ action: 'read' }).revision;
    const request = { action: 'write', token, revision, requestId: 'move-once', ops: [
      { type: 'update', collection: 'stories', id: 's1', value: { tasks: [] } },
      { type: 'update', collection: 'stories', id: 's2', value: { tasks: ['t1'] } },
    ] };
    const first = store.handle(request), second = store.handle(request);
    expect(first.ok).toBe(true); expect(second.ok).toBe(true); expect(second.revision).toBe(first.revision);
    expect(second.state.stories.s1.tasks).toEqual([]); expect(second.state.stories.s2.tasks).toEqual(['t1']);
  });
  it('отклоняет старую версию и весь некорректный пакет без частичных правок', () => {
    const store = create(), token = login(store);
    expect(write(store, token, [ { type: 'update', collection: 'tasks', id: 't1', value: { status: 'done' } }, { type: 'update', collection: 'tasks', id: 'missing', value: { status: 'done' } } ]).ok).toBe(false);
    expect(store.handle({ action: 'read' }).state.tasks.t1.status).toBe('plan');
    expect(write(store, token, [{ type: 'update', collection: 'tasks', id: 't1', value: { status: 'doing' } }]).ok).toBe(true);
    expect(write(store, token, [{ type: 'delete', collection: 'tasks', id: 't1' }], { revision: 0 }).code).toBe('CONFLICT');
  });
  it('не позволяет подделать автора и очищает связи при удалении задачи', () => {
    const store = create(), token = login(store);
    expect(write(store, token, [{ type: 'set', collection: 'log', id: 'log1', value: { who: 'Кто-то', text: 'правка' } }]).history.log1.who).toBe('Даниил Щедрин');
    const result = write(store, token, [{ type: 'delete', collection: 'tasks', id: 't1' }]);
    expect(result.state.tasks.t1).toBeUndefined(); expect(result.state.stories.s1.tasks).toEqual([]);
  });
  it('разрешает перенос локальной копии только до первой общей правки', () => {
    const store = create(), token = login(store);
    const ops = [{ type: 'update', collection: 'tasks', id: 't1', value: { status: 'done' } }];
    expect(write(store, token, ops, { action: 'import' }).ok).toBe(true);
    expect(write(store, token, ops, { action: 'import' }).code).toBe('CONFLICT');
  });
  it('позволяет перенести локальные правки после отменённого изменения, сохраняя порядок версий', () => {
    const store = create(), token = login(store);
    write(store, token, [{ type: 'update', collection: 'tasks', id: 't1', value: { status: 'done', updatedAt: 1 } }]);
    write(store, token, [{ type: 'update', collection: 'tasks', id: 't1', value: { status: 'plan', updatedAt: 2 } }]);
    const current = store.handle({ action: 'read' }); expect(current.revision).toBe(2); expect(current.canImport).toBe(true);
    expect(write(store, token, [{ type: 'update', collection: 'tasks', id: 't1', value: { owner: 'Мария Андриевская' } }], { action: 'import' }).ok).toBe(true);
  });
});
