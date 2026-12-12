// Рефлексия после сравнения с историей: вопросы, сохранение ответов в браузере.
import { CONFIG } from './config.js'
const KEY = 'afg.reflection'

export const QUESTIONS = [
  // Идентификаторы не менять: по ним ответы читает страница ведущего и таблица.
  ['prices', 'Какое своё решение в игре вы бы сейчас приняли иначе и почему?'],
  ['weak', 'Какая часть вашего плана самая слабая и как её укрепить?'],
  ['second', 'Какой второй источник финансирования доступен вашей организации?'],
  ['keep', 'Что из игры вы попробуете применить в своей работе в ближайший месяц?'],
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
  return `<section class="panel reflection"><h2>Ваши выводы</h2>
<p>Ответьте своими словами. Правильных решений нет.</p>
${QUESTIONS.map(([id, q]) => `<label class="ask"><span>${esc(q)}</span><textarea data-r="${id}" rows="3" maxlength="2000">${esc(r[id] || '')}</textarea></label>`).join('')}
<div class="chips"><button data-a="refl:send" class="primary">${CONFIG.sheetUrl ? 'Сохранить и отправить ведущему' : 'Сохранить ответы'}</button><button data-a="refl:file" class="quiet">Скачать мой результат</button></div>
<p class="note" role="status">${esc(status)}</p></section>`
}
