// Рефлексия после сравнения с историей: вопросы, сохранение ответов в браузере.
const KEY = 'afg.reflection'

export const QUESTIONS = [
  ['prices', 'Назовите две цены финансирования, кроме суммы. Какой пункт договора закрыл вам ход?'],
  ['weak', 'Какая часть вашего плана самая уязвимая и как её укрепить?'],
  ['second', 'Какой второй источник денег доступен вашей организации?'],
  ['keep', 'Что вы оставите за собой при переговорах?'],
]

export const loadReflection = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {}
  } catch {
    return {}
  }
}
export const saveField = (id, value) => {
  const r = loadReflection()
  r[id] = String(value).slice(0, 2000)
  try {
    localStorage.setItem(KEY, JSON.stringify(r))
  } catch {}
}
export const clearReflection = () => {
  try {
    localStorage.removeItem(KEY)
  } catch {}
}

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

/** Панель с вопросами. Кнопки обрабатываются в game.js: data-a="refl:send" и data-a="refl:file". */
export function reflectionHtml(status = '') {
  const r = loadReflection()
  return `<section class="panel reflection"><h2>Перенесите на свою организацию</h2>
${QUESTIONS.map(([id, q]) => `<label class="ask"><span>${esc(q)}</span><textarea data-r="${id}" rows="3" maxlength="2000">${esc(r[id] || '')}</textarea></label>`).join('')}
<div class="chips"><button data-a="refl:send" class="primary">Сохранить и передать ведущему</button><button data-a="refl:file" class="quiet">Скачать мой результат</button></div>
<p class="note" role="status">${esc(status)}</p></section>`
}
