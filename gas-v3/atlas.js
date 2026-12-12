import { resourceRoot } from './resources.js'
// Карта мира кейсов из первой версии игры (картинка public/img/maps/world.webp). Показывается после входа, до знакомства с кейсом.
// Открыт один кейс, «Особо чистый газ». «Инсулин» закрыт для прохождения. Остальные точки: «скоро».
export const CASES = [
  {
    id: 'usa',
    x: 17.5,
    y: 37.4,
    country: 'США',
    name: 'Кейс в разработке',
    sub: 'скоро',
    text: 'Кейс в разработке.',
    st: 'locked',
  },
  {
    id: 'insulin',
    x: 29.2,
    y: 31.7,
    country: 'Канада',
    name: 'Инсулин',
    sub: 'кейс «Инсулин», закрыт',
    date: 'Торонто, 1922',
    st: 'locked',
    text: 'Кейс закрыт для прохождения. Сейчас команда дорабатывает кейс «Особо чистый газ».',
  },
  {
    id: 'uk',
    x: 47.7,
    y: 30.4,
    country: 'Великобритания',
    name: 'Кейс в разработке',
    sub: 'скоро',
    text: 'Кейс в разработке.',
    st: 'locked',
  },
  {
    id: 'gas',
    x: 64.3,
    y: 25,
    country: 'Россия',
    name: 'Особо чистый газ',
    sub: 'кейс «Особо чистый газ»',
    date: 'Россия, начало 2000-х',
    st: 'active',
    go: 'Начать кейс',
    text: 'Вы заведуете лабораторией в институте. Группа научилась очищать газ для производства микросхем, а денег на развитие нет. Вам предстоит выбрать источники финансирования и договориться об условиях.',
  },
  {
    id: 'cn',
    x: 78.7,
    y: 38.3,
    country: 'Китай',
    name: 'Кейс в разработке',
    sub: 'скоро',
    text: 'Кейс в разработке.',
    st: 'locked',
    lft: 1,
  },
  {
    id: 'jp',
    x: 85.9,
    y: 39.5,
    country: 'Япония',
    name: 'Кейс в разработке',
    sub: 'скоро',
    text: 'Кейс в разработке.',
    st: 'locked',
    lft: 1,
  },
  {
    id: 'in',
    x: 67.8,
    y: 47.3,
    country: 'Индия',
    name: 'Кейс в разработке',
    sub: 'скоро',
    text: 'Кейс в разработке.',
    st: 'locked',
  },
  {
    id: 'au',
    x: 87.9,
    y: 74,
    country: 'Австралия',
    name: 'Кейс в разработке',
    sub: 'скоро',
    text: 'Кейс в разработке.',
    st: 'locked',
    lft: 1,
  },
]

const esc = (t) =>
  String(t).replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ],
  )
const state = { sel: 'gas' }
// Подписи на карте: страна крупно, «кейс» мелко под ней.
export const atlasSelect = (id) => {
  if (CASES.some((c) => c.id === id)) state.sel = id
}

/** Карта мира и карточка выбранного кейса. Кнопки: data-e="pt" data-id, data-e="case" (начать открытый кейс). */
export function atlasHtml() {
  const c = CASES.find((x) => x.id === state.sel)
  const pins = CASES.map(
    (x) =>
      `<button data-e="pt" data-id="${x.id}" class="apin ${x.st}${x.id === state.sel ? ' sel' : ''}${x.lft ? ' lft' : ''}" style="left:${x.x}%;top:${x.y}%" aria-label="${esc(x.country)}. ${esc(x.sub)}"><i></i><span><b>${esc(x.country)}</b><small>${esc(x.sub)}</small></span></button>`,
  ).join('')
  return `<div class="atlas"><div class="amap"><img src="${resourceRoot}illustrations/world.webp" alt="Карта мира" draggable="false">${pins}</div>
<aside class="acard"><span class="tag">${c.st === 'active' ? 'Открыт' : c.id === 'insulin' ? 'Закрыт' : 'Скоро'}</span><h2>${esc(c.country)}</h2><p class="when">${esc(c.date || c.sub)}</p><h3>${esc(c.name)}</h3><p>${esc(c.text)}</p>${
    c.st === 'active'
      ? `<button data-e="case" class="primary">${esc(c.go)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h18m-7-7 7 7-7 7"/></svg></button>`
      : '<button class="primary" disabled>Недоступно</button>'
  }</aside></div>`
}
