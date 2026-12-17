import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { Window } from 'happy-dom';

const html = readFileSync(new URL('../public/backlog/index.html', import.meta.url), 'utf8');
const shared = readFileSync(new URL('../public/backlog/shared.js', import.meta.url), 'utf8');
const windows = [];
const daniil = 'Даниил Щедрин';
const initial = () => ({
  tasks: { t1: { id: 't1', code: '1.1', name: 'Проверить миссию', owner: daniil, status: 'plan', order: 1, stage: 1, ms: 'k1', plan: 2, comp: 'c_proj' } },
  stories: {
    a: { id: 'a', code: 'И-1', want: 'пройти миссию', role: 'Игрок', why: 'учиться', order: 1, delivery: 'first', tasks: ['t1'] },
    b: { id: 'b', code: 'И-2', want: 'увидеть итог', role: 'Игрок', why: 'понять решения', order: 2, delivery: 'first', tasks: [] },
    c: { id: 'c', code: 'И-3', want: 'обсудить результат', role: 'Игрок', why: 'сравнить', order: 3, delivery: 'later', tasks: ['t1'] },
  }, log: [], config: {}, time: {},
});

async function openPage(me = null, data = initial()) {
  const w = new Window({ url: 'http://localhost/backlog/', settings: {
    enableJavaScriptEvaluation: true, suppressInsecureJavaScriptEnvironmentWarning: true,
    disableCSSFileLoading: true, disableComputedStyleRendering: true,
    disableJavaScriptFileLoading: true,
  } });
  windows.push(w);
  w.localStorage.setItem('baf-local-v1', JSON.stringify(data));
  if (me !== null) w.localStorage.setItem('baf-me', me);
  w.fetch = async () => Response.json({ enabled: false, localPinHash: createHash('sha256').update('test-editor').digest('hex') });
  w.eval(shared);
  w.document.write(html.replace(/<script>[\s\S]*?<\/script>/g, ''));
  w.eval(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
  await vi.waitFor(() => expect(w.document.querySelector('#syncTxt').textContent).toBe('локальная копия'));
  return w;
}
const saved = w => JSON.parse(w.localStorage.getItem('baf-local-v1'));
const click = (w, selector) => { const el = w.document.querySelector(selector); expect(el, selector).not.toBeNull(); el.click(); };
async function login(w, pin = 'test-editor') {
  if (!w.document.querySelector('[data-me]')) click(w, '#meBtn');
  click(w, `[data-me="${daniil}"]`);
  expect(w.document.querySelector('#adminPassword'), 'Даниил должен вводить пароль').not.toBeNull();
  w.document.querySelector('#adminPassword').value = pin;
  w.document.querySelector('#adminLogin').requestSubmit();
  await vi.waitFor(() => expect(w.document.querySelector('#adminSubmit')?.disabled ?? false).toBe(false));
}
function change(w, selector, value) {
  const el = w.document.querySelector(selector); expect(el, selector).not.toBeNull();
  el.value = value; el.dispatchEvent(new w.Event('change', { bubbles: true })); el.blur();
}
function drag(w, source, target) {
  const from = w.document.querySelector(source), to = w.document.querySelector(target);
  expect(from, source).not.toBeNull(); expect(to, target).not.toBeNull();
  from.dispatchEvent(new w.DragEvent('dragstart', { bubbles: true, dataTransfer: new w.DataTransfer() }));
  to.dispatchEvent(new w.DragEvent('drop', { bubbles: true, cancelable: true }));
}
afterEach(async () => { for (const w of windows.splice(0)) { await w.happyDOM.abort(); w.close(); } });

describe('редактор бэклога', () => {
  it.each([undefined, '3.5', '0', ''])('создаёт задачу с часом по умолчанию и сохраняет выбранную оценку %s', async (hours) => {
    const w = await openPage(''); await login(w); click(w, '[data-tab="backlog"]'); click(w, '#addBtn');
    expect(w.document.querySelector('#mPlan').value).toBe('1');
    w.document.querySelector('#mName').value = 'Новая оценка';
    if (hours !== undefined) w.document.querySelector('#mPlan').value = hours;
    click(w, '#mSave');
    await vi.waitFor(() => expect(Object.values(saved(w).tasks).find(t => t.name === 'Новая оценка')?.plan).toBe(hours === undefined || hours === '' ? 1 : Number(hours)));
  });
  it('сохраняет выбранные Даниилом часы при редактировании и повторном открытии', async () => {
    const w = await openPage(''); await login(w); click(w, '[data-tab="backlog"]'); click(w, '[data-open="t1"]');
    expect(w.document.querySelector('#mPlan').value).toBe('2');
    w.document.querySelector('#mPlan').value = '4.5'; click(w, '#mSave');
    await vi.waitFor(() => expect(saved(w).tasks.t1.plan).toBe(4.5));
    click(w, '[data-open="t1"]'); expect(w.document.querySelector('#mPlan').value).toBe('4.5');
  });
  it('показывает 40% задач в КТ3, когда четыре готовые задачи ещё не оценены в часах', async () => {
    const data = initial(); data.tasks = {};
    for (let i = 0; i < 10; i++) data.tasks['t' + i] = { id: 't' + i, code: '6.' + i, name: 'Материал к защите ' + i, owner: daniil, status: i >= 2 && i < 6 ? 'done' : 'plan', order: i, stage: 6, ms: 'k3', plan: i === 0 ? 6 : i === 1 ? 2 : 0, comp: 'c_proj' };
    const w = await openPage('', data);
    const checkpoint = Array.from(w.document.querySelectorAll('.hero .kpi')).find(el => el.textContent.includes('КТ3'));
    expect(checkpoint.textContent).toContain('Готово 40% задач');
    expect(checkpoint.textContent).toContain('4 из 10');
    expect(Object.values(saved(w).tasks).filter(t => t.plan === 0)).toHaveLength(8);
  });
  it('сохраняет расчёт объёма по часам, когда оценки есть у каждой задачи', async () => {
    const data = initial(); data.tasks.t1.ms = 'k3'; data.tasks.t1.plan = 6;
    data.tasks.t2 = { ...data.tasks.t1, id: 't2', code: '6.2', name: 'Показ игры', plan: 2, status: 'done' };
    const w = await openPage('', data);
    const checkpoint = Array.from(w.document.querySelectorAll('.hero .kpi')).find(el => el.textContent.includes('КТ3'));
    expect(checkpoint.textContent).toContain('Готово 25% объёма по часам');
  });
  it('оставляет участникам только просмотр и не принимает изменение через событие', async () => {
    const w = await openPage('Ксения Попова'); click(w, '[data-tab="backlog"]');
    expect(w.document.querySelector('[data-f2="status"]').disabled).toBe(true);
    change(w, '[data-f2="status"]', 'done');
    await new Promise(r => setTimeout(r, 5));
    expect(saved(w).tasks.t1.status).toBe('plan');
  });
  it('не открывает редактор Даниилу при неверном пароле', async () => {
    const w = await openPage(''); await login(w, '0000');
    expect(w.document.querySelector('#adminError').textContent).toContain('Неверный пароль');
    expect(w.localStorage.getItem('baf-me')).toBe('');
    expect(w.document.querySelector('#adminPassword').type).toBe('password');
  });
  it('открывает редактор по паролю и сохраняет статус и исполнителя', async () => {
    const w = await openPage(''); await login(w); click(w, '[data-tab="backlog"]');
    expect(w.document.querySelector('[data-f2="status"]').disabled).toBe(false);
    change(w, '[data-f2="status"]', 'done');
    await vi.waitFor(() => expect(saved(w).tasks.t1.status).toBe('done'));
    change(w, '[data-f2="owner"]', 'Мария Андриевская');
    await vi.waitFor(() => expect(saved(w).tasks.t1.owner).toBe('Мария Андриевская'));
  });
  it('не считает сохранённое имя Даниила входом по паролю', async () => {
    const w = await openPage(daniil); click(w, '[data-tab="backlog"]');
    expect(w.document.querySelector('[data-f2="status"]').disabled).toBe(true);
  });
  it('переносит задачу между историями, сохраняет остальные связи и убирает в «Без истории»', async () => {
    const w = await openPage(''); await login(w); click(w, '[data-tab="backlog"]'); click(w, '[data-tab="stories"]');
    drag(w, '[data-story-drop="a"] [data-task-drag="t1"]', '[data-story-drop="b"]');
    await vi.waitFor(() => expect(saved(w).stories.b.tasks).toEqual(['t1']));
    expect(saved(w).stories.a.tasks).toEqual([]); expect(saved(w).stories.c.tasks).toEqual(['t1']);
    drag(w, '[data-story-drop="b"] [data-task-drag="t1"]', '[data-story-drop=""]');
    await vi.waitFor(() => expect(saved(w).stories.c.tasks).toEqual([]));
    expect(saved(w).stories.b.tasks).toEqual([]);
  });
  it('даёт изменить связи с историями в карточке без перетаскивания', async () => {
    const w = await openPage(''); await login(w); click(w, '[data-tab="backlog"]'); click(w, '[data-open="t1"]');
    const a = w.document.querySelector('#mStories input[value="a"]'), b = w.document.querySelector('#mStories input[value="b"]');
    expect(a).not.toBeNull(); expect(b).not.toBeNull(); a.checked = false; b.checked = true;
    click(w, '#mSave');
    await vi.waitFor(() => expect(saved(w).stories.b.tasks).toEqual(['t1']));
    expect(saved(w).stories.a.tasks).toEqual([]); expect(saved(w).stories.c.tasks).toEqual(['t1']);
  });
  it('меняет статус переносом на доске и закрывает доступ при смене пользователя', async () => {
    const w = await openPage(''); await login(w); click(w, '[data-tab="backlog"]'); click(w, '[data-tab="kanban"]');
    drag(w, '.tc[data-id="t1"]', '[data-col="done"]');
    await vi.waitFor(() => expect(saved(w).tasks.t1.status).toBe('done'));
    click(w, '#meBtn'); click(w, '[data-me="Ксения Попова"]');
    click(w, '[data-tab="backlog"]');
    expect(w.document.querySelector('[data-f2="status"]').disabled).toBe(true);
    const again = await openPage(daniil, saved(w)); click(again, '[data-tab="backlog"]');
    expect(saved(again).tasks.t1.status).toBe('done');
    expect(again.document.querySelector('[data-f2="status"] option[selected]').getAttribute('value')).toBe('done');
    expect(again.document.querySelector('[data-f2="status"]').disabled).toBe(true);
  });
  it('при переносе между дорожками назначает исполнителя вместе со статусом', async () => {
    const data = initial(); data.tasks.t2 = { ...data.tasks.t1, id: 't2', code: '1.2', name: 'Подготовить текст', order: 2, owner: 'Мария Андриевская' };
    const w = await openPage('', data); await login(w); click(w, '[data-tab="backlog"]'); click(w, '[data-tab="kanban"]');
    change(w, '#fg', 'owner');
    drag(w, '.tc[data-id="t1"]', '[data-task-field="owner"][data-task-value="Мария Андриевская"] [data-col="done"]');
    await vi.waitFor(() => expect(saved(w).tasks.t1.owner).toBe('Мария Андриевская'));
    expect(saved(w).tasks.t1.status).toBe('done');
  });
  it.each([{ view: 'road', field: 'ms', value: 'k2' }, { view: 'pbs', field: 'comp', value: 'c_cases' }])('переносит задачу в $field на экране $view', async ({ view, field, value }) => {
    const w = await openPage(''); await login(w); click(w, '[data-tab="backlog"]'); click(w, `[data-tab="${view}"]`);
    drag(w, '[data-task-drag="t1"]', `[data-task-field="${field}"][data-task-value="${value}"]`);
    await vi.waitFor(() => expect(saved(w).tasks.t1[field]).toBe(value));
  });
});
