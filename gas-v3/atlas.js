import { resourceRoot } from './resources.js'
import { storageKey } from './config.js'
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
    lft: 1,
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
    text: 'Вы заведуете лабораторией вуза. Группа научилась очищать газ для производства микросхем, а денег на развитие нет. Покупателю газа Аркадию нужно всё больше. Вам решать, что с этим делать, и от решения зависит, как пойдёт история.',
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

const view = { x: 0, y: 0, z: 1 }
const ZMAX = 4
const clampView = () => {
  view.z = Math.min(ZMAX, Math.max(1, view.z))
  view.x = Math.min(0, Math.max(1 - view.z, view.x))
  view.y = Math.min(0, Math.max(1 - view.z, view.y))
}
const zoomAt = (z2, cx, cy) => {
  const z1 = view.z
  const z = Math.min(ZMAX, Math.max(1, z2))
  view.x = cx - ((cx - view.x) * z) / z1
  view.y = cy - ((cy - view.y) * z) / z1
  view.z = z
  clampView()
}
const panStyle = () =>
  `transform:translate(${view.x * 100}%,${view.y * 100}%) scale(${view.z});--z:${view.z}`
export const atlasZoom = (id) => {
  if (id === 'reset') Object.assign(view, { x: 0, y: 0, z: 1 })
  else zoomAt(view.z * (id === 'in' ? 1.5 : 1 / 1.5), 0.5, 0.5)
}

/** Экран «Карта мира» как в первой версии: карта на весь экран, плашка названия сверху, точки-квадраты, панель слева.
 *  Карту можно двигать и приближать. Кнопки: data-e="pt" data-id (выбрать точку), data-e="case" (начать открытый кейс),
 *  data-e="back", data-e="zoom" data-id="in|out|reset". */
function saved() {
  try {
    return (JSON.parse(localStorage.getItem(storageKey('gas.v3')) || '{}').page || 0) > 0
  } catch {
    return false
  }
}
export function atlasHtml() {
  const c = CASES.find((x) => x.id === state.sel)
  const lock =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'
  const pins = CASES.map(
    (x, i) =>
      `<button data-e="pt" data-id="${x.id}" class="loc ${x.st}${x.id === state.sel ? ' sel' : ''}${x.lft ? ' lft' : ''}" aria-pressed="${x.id === state.sel}" style="left:${x.x}%;top:${x.y}%" aria-label="${esc(x.country)}. ${esc(x.sub)}"><span class="m">${x.st === 'locked' ? lock : String(i + 1).padStart(2, '0')}</span><span class="t"><b>${esc(x.country)}</b><small>${esc(x.sub)}</small></span></button>`,
  ).join('')
  const state1 = c.st === 'active' ? 'Открыт' : c.id === 'insulin' ? 'Закрыт' : 'Скоро'
  return `<div class="v1stage">
<div class="v1pan" style="${panStyle()}">${pins}</div>
<div class="v1bar"><div class="v1case"><img src="${resourceRoot}../logo/logo-horizontal.svg" alt="Архитектура финансирования"><span class="v1lbl">Карта мира</span></div><div class="v1tools"><button data-e="back" class="v1btn" aria-label="Назад">← Назад</button><div class="v1zoom"><button data-e="zoom" data-id="in" class="v1btn" aria-label="Приблизить">+</button><button data-e="zoom" data-id="out" class="v1btn" aria-label="Отдалить">−</button><button data-e="zoom" data-id="reset" class="v1btn" aria-label="Вся карта">⌂</button></div></div></div>
<div class="v1legend"><span><i class="m a"></i>Открыт</span><span><i class="m l"></i>Закрыт или скоро</span></div>
<aside class="v1drawer" aria-live="polite"><span class="v1lbl lamp">${esc(c.country)} · ${state1}</span><h2>${esc(c.name)}</h2><p class="where">${esc(c.date || c.sub)}</p><p>${esc(c.text)}</p>${
    c.st === 'active'
      ? `<button data-e="case" class="v1go">${esc(saved() ? 'Продолжить кейс' : c.go)} →</button>`
      : '<button class="v1go" disabled>Недоступно</button>'
  }</aside></div>`
}

// Колесо мыши приближает карту, перетаскивание двигает её. Работает только на экране карты мира кейсов.
if (typeof document !== 'undefined') {
  let drag = null
  let swallow = false
  const apply = (stage) => {
    const el = stage.querySelector('.v1pan')
    if (el) el.setAttribute('style', panStyle())
  }
  const onUi = (t) => t.closest?.('.v1drawer, .v1bar, .v1legend')
  document.addEventListener(
    'wheel',
    (e) => {
      const stage = e.target.closest?.('.v1stage')
      if (!stage || matchMedia('(max-width: 800px)').matches || !stage.querySelector('.v1drawer') || onUi(e.target)) return
      e.preventDefault()
      const r = stage.getBoundingClientRect()
      zoomAt(
        view.z * Math.exp(-e.deltaY * 0.002),
        (e.clientX - r.left) / r.width,
        (e.clientY - r.top) / r.height,
      )
      apply(stage)
    },
    { passive: false },
  )
  document.addEventListener('pointerdown', (e) => {
    const stage = e.target.closest?.('.v1stage')
    if (!stage || matchMedia('(max-width: 800px)').matches || !stage.querySelector('.v1drawer') || onUi(e.target) || e.button !== 0) return
    drag = { stage, x: e.clientX, y: e.clientY, moved: false }
  })
  document.addEventListener('pointermove', (e) => {
    if (!drag) return
    const dx = e.clientX - drag.x
    const dy = e.clientY - drag.y
    if (!drag.moved && Math.hypot(dx, dy) < 5) return
    drag.moved = true
    const r = drag.stage.getBoundingClientRect()
    view.x += dx / r.width
    view.y += dy / r.height
    clampView()
    drag.x = e.clientX
    drag.y = e.clientY
    apply(drag.stage)
  })
  const end = () => {
    if (drag?.moved) {
      swallow = true
      setTimeout(() => (swallow = false), 0)
    }
    drag = null
  }
  document.addEventListener('pointerup', end)
  document.addEventListener('pointercancel', end)
  document.addEventListener(
    'click',
    (e) => {
      if (swallow) {
        e.stopPropagation()
        e.preventDefault()
      }
    },
    true,
  )
}
