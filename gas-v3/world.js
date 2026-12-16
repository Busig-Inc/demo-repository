import { resourceRoot } from './resources.js'
import { visits, costs } from './model.js'
import { factsLine } from './facts.js'

const IMG = resourceRoot + 'illustrations/gas/'
/** Картинка карты. Чтобы заменить её, положите файл в public/resources/illustrations/gas/, поправьте имя и размеры в пикселях,
 *  затем подвиньте x и y пинов в PLACES (проценты от картинки). Остальное подстроится само. */
export const MAP = { file: 'building.webp', w: 1672, h: 941 }

/** Места. x и y: положение пина на карте в процентах от картинки. */
export const PLACES = [
  {
    id: 'lab',
    n: 1,
    x: 9.7,
    y: 81.0,
    name: 'Лаборатория',
    img: 'place-lab.jpeg',
    who: ['pavel'],
    what: 'Здесь работает ваша группа и стоит первая установка. Время на ней делится между опытами и заказами. От этого зависит, успеет ли Павел закончить серию опытов до защиты. Здесь можно поговорить с Павлом.',
  },
  {
    id: 'shop',
    n: 2,
    x: 51.1,
    y: 81.0,
    name: 'Цех',
    img: 'place-shop.jpeg',
    who: ['lena'],
    what: 'Помещение при лаборатории, где работает Лена. Вторая установка появится здесь, если лаборатория найдёт на неё деньги. Здесь можно узнать у Лены, как обслуживать установки и во что это обходится.',
  },
  {
    id: 'admin',
    n: 3,
    x: 9.7,
    y: 59.2,
    name: 'Администрация университета',
    img: 'place-admin.jpeg',
    who: ['prorector'],
    facts: ['emp', 'f217'],
    what: 'Здесь университет принимает решения о развитии лаборатории и оформляет договоры и другие документы. Лаборатория не юридическое лицо, поэтому договоры подписывает университет. Здесь можно поговорить с проректором.',
  },
  {
    id: 'fund',
    n: 4,
    x: 51.1,
    y: 59.2,
    name: 'Научный фонд',
    img: 'place-fund.jpeg',
    who: ['fund'],
    facts: ['start', 'istc'],
    what: 'Здесь принимают заявки на гранты. Решение по заявке занимает квартал, деньги приходят частями. Если подать заявку заранее, решение придёт на квартал раньше. Здесь можно поговорить с сотрудником фонда.',
  },
  {
    id: 'expo',
    n: 5,
    x: 9.7,
    y: 35.8,
    name: 'Выставка',
    img: 'place-expo.jpeg',
    who: ['buyer'],
    facts: ['deal'],
    what: 'Отраслевая выставка: в зале стоят стенды заводов, и на каждом есть человек, готовый обсудить поставки. Здесь можно найти новых покупателей и возможного промышленного партнёра.',
  },
  {
    id: 'arkady',
    n: 6,
    x: 51.1,
    y: 35.8,
    name: 'Завод Аркадия',
    img: 'place-arkady.jpeg',
    who: ['arkady'],
    facts: ['deal'],
    what: 'Небольшой завод, где газ фасуют в баллоны и продают заводам электроники. Аркадий покупает ваш газ полтора года и предлагает деньги на вторую установку. Договор с ним подписывал бы университет.',
  },
  {
    id: 'patent',
    n: 7,
    x: 9.7,
    y: 11.9,
    name: 'Патентная контора',
    img: 'place-patent.jpeg',
    who: ['lawyer'],
    facts: ['emp', 'know'],
    what: 'Контора патентного поверенного в городе. Поверенный объясняет, какие результаты стоит защитить патентом, а какие лучше сохранить в секрете. Если подготовить материалы вместе с ним, международная заявка обойдётся на 400 $ дешевле.',
  },
  {
    id: 'analysis',
    n: 8,
    x: 51.1,
    y: 11.9,
    name: 'Независимая лаборатория',
    img: 'place-analysis.jpeg',
    who: ['lab'],
    facts: ['deal'],
    what: 'Независимая лаборатория проверяет, насколько чист ваш газ. Баллон сдают на анализ и получают протокол чистоты. Без этого документа технологию нельзя передать по лицензии.',
  },
]

export const PEOPLE = [
  {
    id: 'arkady',
    photo: 'arkady.jpeg',
    name: 'Аркадий',
    role: 'Директор завода, покупатель газа',
    place: 'Завод Аркадия',
    bio: 'Полтора года покупает у вас газ, фасует его в баллоны и перепродаёт трём заводам электроники. Теперь хочет закупать больше, но ваших объёмов не хватает. Решает быстро и говорит прямо.',
    topic: 'Деньги на вторую установку и условия поставок.',
  },
  {
    id: 'lena',
    photo: 'lena.jpeg',
    name: 'Лена',
    role: 'Инженер лаборатории',
    place: 'Цех',
    bio: 'Обслуживает установку: меняет фильтры, проверяет режимы и следит, чтобы она работала без остановок. Знает, сколько стоит держать установку в работе. Сверхурочные ей пока никто не оплачивает.',
    topic: 'Как обслуживать вторую установку и во что это обойдётся.',
  },
  {
    id: 'pavel',
    photo: 'pavel.jpeg',
    name: 'Павел',
    role: 'Аспирант',
    place: 'Лаборатория',
    bio: 'Аспирант группы. Свои опыты по очистке газа ставит на той же установке, на которой выполняются заказы. Ему важно закончить серию опытов до защиты диссертации, иначе защита сдвинется.',
    topic: 'Сколько времени группы нужно оставить на опыты.',
  },
  {
    id: 'prorector',
    photo: 'prorector.jpeg',
    name: 'Проректор',
    role: 'Проректор по науке, представитель университета',
    place: 'Администрация университета',
    bio: 'Представляет университет. Лаборатория не юридическое лицо, поэтому договоры подписывает университет, а проректор следит, чтобы условия не навредили университету. Права на технологию числятся за университетом.',
    topic: 'Кто подписывает договор и кому принадлежат права.',
  },
  {
    id: 'prorector2',
    photo: 'prorector2.jpeg',
    name: 'Проректор по учебной работе',
    role: 'Отвечает за обучение студентов',
    place: 'Администрация университета',
    bio: 'Считает, что университет должен учить, а не продавать газ. Может остановить согласование, если от лаборатории нет пользы для учёбы.',
    topic: 'Согласование второй установки.',
  },
  {
    id: 'tamara',
    photo: 'tamara.jpeg',
    name: 'Тамара Игоревна',
    role: 'Бухгалтерия и отчётность',
    place: 'Администрация университета',
    bio: 'Ведёт отчёты по всем грантам и договорам и давно не успевает. Любую новую бумагу считает лишней работой, удерживает накладные и возвращает неверно оформленное.',
    topic: 'Накладные расходы, закупки и отчёты.',
  },
  {
    id: 'lawyer',
    photo: 'lawyer.jpeg',
    name: 'Патентный поверенный',
    role: 'Юрист по патентам',
    place: 'Патентная контора',
    bio: 'Готовит и подаёт патентные заявки. Объясняет, какие результаты стоит защитить патентом, а какие лучше сохранить в секрете.',
    topic: 'Международная заявка и защита технологии.',
  },
  {
    id: 'fund',
    photo: 'fund.jpeg',
    name: 'Сотрудник фонда',
    role: 'Эксперт научного фонда',
    place: 'Научный фонд',
    bio: 'Читает заявки на гранты и оценивает их. Обращает внимание на публикации группы и на то, как лаборатория отчитывалась по прошлым проектам.',
    topic: 'Как подать заявку и что потребуется в отчётах.',
  },
  {
    id: 'buyer',
    photo: 'buyer.jpeg',
    name: 'Представитель завода',
    role: 'Представитель завода на выставке',
    place: 'Выставка',
    bio: 'Работает на заводе, которому нужен высокочистый газ. Собирает сведения о том, какие объёмы и в какие сроки могут поставить разные производители.',
    topic: 'Кто ещё готов покупать ваш газ и в каких объёмах.',
  },
  {
    id: 'lab',
    photo: 'lab.jpeg',
    name: 'Лаборант',
    role: 'Сотрудник независимой лаборатории',
    place: 'Независимая лаборатория',
    bio: 'Проверяет чистоту газа и оформляет протокол анализа. Работает по очереди, анализ платный.',
    topic: 'Протокол чистоты: без него технологию по лицензии не передать.',
  },
]

export const WORDS = [
  ['Транш', 'Часть денег по договору, которую платят по этапам, а не сразу.'],
  [
    'Софинансирование',
    'Часть расходов вы оплачиваете сами, остальное платит фонд.',
  ],
  ['Эксклюзивность', 'Пока идёт договор, вы продаёте только этому покупателю.'],
  [
    'Лицензия',
    'Вы разрешаете другому использовать технологию, а права остаются у университета. Взамен он платит взнос и процент с продаж.',
  ],
  [
    'Продажа прав',
    'Университет навсегда передаёт права на технологию покупателю и получает одну сумму. В законе это называется отчуждением.',
  ],
  [
    'Патент',
    'Государство охраняет изобретение до двадцати лет. Взамен нужно раскрыть, как оно устроено.',
  ],
  [
    'Секрет производства',
    'Вы никому не раскрываете способ. Защита работает, пока тайна не вскрыта.',
  ],
  ['Роялти', 'Процент с каждой продажи, который получает владелец технологии.'],
  [
    'Кассовый разрыв',
    'Когда на счёте не хватает денег на очередной платёж, хотя в целом дела идут неплохо.',
  ],
  [
    'Диверсификация',
    'Деньги приходят из нескольких мест, и отказ одного источника не останавливает работу.',
  ],
  ['Резерв', 'Деньги про запас на случай задержек и неожиданных расходов.'],
  [
    'Протокол чистоты',
    'Документ от независимой лаборатории: какой чистоты газ. Нужен, чтобы продавать права и давать лицензию.',
  ],
]

export const SOURCES = [
  [
    'Частный инвестор',
    'Быстро: деньги приходят в первом квартале.',
    'Доля прибыли, часть прав и продажи через него.',
    'Нужно вовремя делать поставки.',
  ],
  [
    'Грант',
    'Медленно: решение занимает квартал, деньги приходят частями.',
    'Отчёты и публикации, права остаются у университета.',
    'Расходы идут раньше денег, нужны отчёты.',
  ],
  [
    'Промышленный партнёр',
    'Через два-три квартала, после проверки и запуска.',
    'Приёмка партий, улучшения технологии могут отойти ему.',
    'Два квартала без оплаты.',
  ],
  [
    'Банковский заём',
    'Деньги приходят сразу, в первом квартале. Можно взять на 2 или на 5 лет.',
    'Возвращать нужно равными платежами с процентами. Права на технологию не меняются.',
    'Платежи начинаются с первого квартала, даже если продаж ещё нет.',
  ],
  [
    'Заводские заказы',
    'Постоянно, пока заказывают.',
    'Заказчик получает приоритет на установку.',
    'Нехватка времени на опыты.',
  ],
]

export const ROLE = {
  title: 'Вы заведуете лабораторией',
  text: 'Вы руководите лабораторией при вузе. В команде шесть человек, основной продукт лаборатории очищенный газ, который нужен для производства микросхем. Установка одна. Сейчас лаборатория живёт на базовые деньги университета и небольшие продажи газа Аркадию. Университет обеспечивает лабораторию базовым оборудованием и скромными зарплатами, однако на дополнительное развитие денег у него нет. Вам нужно решить, откуда взять деньги на вторую установку и чем за них заплатить.',
  can: 'Вы можете встречаться с людьми, подавать заявки и договариваться об условиях.',
  cannot:
    'Вы не можете подписывать договоры от своего имени и тратить больше, чем у вас есть.',
  goal: 'Цель: чтобы через два года после начала кризиса лаборатория продолжала работать и вела науку.',
}

export const TABS = [
  ['map', 'Карта'],
  ['people', 'Люди'],
  ['budget', 'Бюджет'],
  ['words', 'Справка'],
  ['role', 'Ваша роль'],
]

const esc = (t) =>
  String(t).replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ],
  )
const money = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' $'

/** Размеры лент портретов и высота лица в долях кадра: [высота ленты в пикселях, центр лица]. В ленте пять выражений подряд. */
const STRIP = {
  'arkady.jpeg': [300, 0.4],
  'lena.jpeg': [300, 0.42],
  'pavel.jpeg': [540, 0.4],
  'prorector.jpeg': [300, 0.45],
  'lawyer.jpeg': [300, 0.42],
  'fund.jpeg': [360, 0.39],
  'buyer.jpeg': [300, 0.4],
  'lab.jpeg': [540, 0.36],
  'tamara.jpeg': [300, 0.42],
  'prorector2.jpeg': [300, 0.42],
}
/** Лицо из ленты: mood 0 спокойное, 1 улыбка, 2 тревога, 3 сомнение, 4 недовольство. Рамка 4:5, как в карточке. */
export const avatar = (p, mood = 0, cls = '') => {
  if (!p.photo)
    return `<svg class="avatar" viewBox="0 0 96 96" role="img" aria-label="Фото появится позже"><rect width="96" height="96" rx="14" fill="#d9d9d4"/><circle cx="48" cy="38" r="16" fill="#a9a9a3"/><path d="M16 90c2-20 16-30 32-30s30 10 32 30z" fill="#a9a9a3"/></svg>`
  const [h, cy] = STRIP[p.photo] || [300, 0.4]
  // рамка 4:5 при ширине 4 единицы: лента 5 кадров шире рамки в 5 раз
  const bgH = 5 * 4 * (h / 900),
    boxH = 5
  const y = ((boxH / 2 - cy * bgH) / (boxH - bgH)) * 100
  return `<span class="avatar face ${cls}" role="img" aria-label="${esc(p.name)}" style="background-image:url(${resourceRoot}portraits/gas/${p.photo});background-position:${mood * 25}% ${Math.max(0, Math.min(100, y)).toFixed(1)}%"></span>`
}
/** Лицо по подписи реплики («Лена», «Проректор»). Если человека с таким именем нет, возвращает пустую строку. */
export const faceOf = (name, mood = 0, cls = '') => {
  const p = PEOPLE.find((x) => x.name === name)
  return p ? avatar(p, mood, cls) : ''
}

const ws = {
  days0: 10,
  known: [true, true, true, true, true],
  tab: 'map',
  place: null,
  seen: new Set(),
  view: { x: 0, y: 0, z: 1 },
}
const ZMAX = 4
const clampView = (v) => {
  v.z = Math.min(ZMAX, Math.max(1, v.z))
  v.x = Math.min(0, Math.max(1 - v.z, v.x))
  v.y = Math.min(0, Math.max(1 - v.z, v.y))
  return v
}
/** Масштаб вокруг точки (cx, cy) в долях карты. */
const zoomAt = (z2, cx, cy) => {
  const v = ws.view
  const z1 = v.z
  const z = Math.min(ZMAX, Math.max(1, z2))
  v.x = cx - ((cx - v.x) * z) / z1
  v.y = cy - ((cy - v.y) * z) / z1
  v.z = z
  clampView(v)
}
const viewStyle = () =>
  `transform:translate(${ws.view.x * 100}%,${ws.view.y * 100}%) scale(${ws.view.z});--z:${ws.view.z}`
export const worldState = () => ws
/** Камера: приблизить комнату, где идёт встреча, и вернуть общий вид. Меняем стиль уже нарисованной карты, чтобы работал переход. */
const applyView = () => {
  const el = document.querySelector('.mapin')
  if (el) el.setAttribute('style', viewStyle())
}
export function focusPlace(id) {
  const p = PLACES.find((x) => x.id === id)
  if (!p) return
  const z = 2,
    cx = p.x / 100,
    cy = p.y / 100
  ws.view = clampView({ x: 0.5 - cx * z, y: 0.5 - cy * z, z })
  applyView()
}
export function resetView() {
  ws.view = { x: 0, y: 0, z: 1 }
  applyView()
}

/** Обработка клика по кнопкам мира (data-w). Возвращает true, если клик был по миру: тогда нужно перерисовать. */
export function worldClick(e) {
  const b = e.target.closest('button[data-w]')
  if (!b) return false
  const [kind, id] = b.dataset.w.split(':')
  if (kind === 'tab') ws.tab = id
  else if (kind === 'place') {
    ws.tab = 'map'
    ws.place = id
    ws.seen.add(id)
  } else if (kind === 'close') {
    ws.place = null
  } else if (kind === 'zoom') {
    if (id === 'reset') ws.view = { x: 0, y: 0, z: 1 }
    else zoomAt(ws.view.z * (id === 'in' ? 1.5 : 1 / 1.5), 0.5, 0.5)
  } else if (kind === 'person') {
    ws.tab = 'people'
  } else return false
  return true
}

function mapTab() {
  const p = PLACES.find((x) => x.id === ws.place)
  const pins = PLACES.map(
    (x) =>
      `<button data-w="place:${x.id}" class="pin${x.id === ws.place ? ' on' : ''}${ws.seen.has(x.id) ? ' seen' : ''}" style="left:${x.x}%;top:${x.y}%" aria-label="${esc(x.name)}" aria-pressed="${x.id === ws.place}"><i>${x.n}</i><span>${esc(x.name)}</span></button>`,
  ).join('')
  // На узком экране карточка идёт под картой.
  const card = p
    ? `<div class="wcard float ${p.x < 50 ? 'right' : 'left'}"><button data-w="close" class="wclose" aria-label="Закрыть">×</button><img src="${IMG}${p.img}" alt=""><div><h3>${esc(p.name)}</h3><p>${esc(p.what)}</p>${factsLine(p.facts || [])}<div class="who">${p.who
        .map((id) => PEOPLE.find((q) => q.id === id))
        .map(
          (q) =>
            `<button data-w="person:${q.id}" class="link">${esc(q.name)}</button>`,
        )
        .join(' ')}</div></div></div>`
    : ''
  return `<div class="wmap"><div class="mapimg" style="aspect-ratio:${MAP.w} / ${MAP.h}"><div class="mapin" style="${viewStyle()}"><img src="${IMG}${MAP.file}" alt="Схема здания: четыре этажа, в каждом два отдела" draggable="false">${pins}</div><div class="zoom"><button data-w="zoom:in" aria-label="Приблизить">+</button><button data-w="zoom:out" aria-label="Отдалить">−</button><button data-w="zoom:reset" aria-label="Вся карта">⌂</button></div></div>${card}<span class="mhint">${p ? '' : 'Нажмите на отдел, чтобы узнать, что в нём происходит. '}Кнопки + и − меняют масштаб. Карту можно перетаскивать.</span></div>`
}

export function focusPerson(event, root) {
  const key = event.target.closest('[data-w]')?.dataset.w
  if (!key?.startsWith('person:')) return
  const person = root.querySelector('[data-profile="' + key.split(':')[1] + '"]')
  person?.focus({ preventScroll: true })
  person?.scrollIntoView({ block: 'center' })
}

function peopleTab() {
  return `<div class="people">${PEOPLE.map(
    (p) =>
      `<div class="person" tabindex="-1" data-profile="${p.id}">${avatar(p)}<div><h3>${esc(p.name)}</h3><span class="role">${esc(p.role)}</span><p>${esc(p.bio)}</p><p class="meta"><b>Где найти:</b> ${esc(p.place)}<br><b>О чём поговорить:</b> ${esc(p.topic)}</p></div></div>`,
  ).join('')}</div>`
}

function budgetTab() {
  const meetings = Object.keys(visits)
    .map(
      (k) =>
        `<div class="row"><span>${esc(visits[k][0])}</span><strong>${visits[k][1]} дн. · ${visits[k][2] ? money(visits[k][2]) : 'без затрат'}</strong></div>`,
    )
    .join('')
  const estimate = costs
    .map(
      ([n, v]) =>
        `<div class="row"><span>${esc(n)}</span><strong>${money(v)}</strong></div>`,
    )
    .join('')
  const total = costs.reduce((a, [, v]) => a + v, 0)
  return `<div class="wgrid"><section class="panel"><h2>На подготовку: 1 500 $ и ${ws.days0 || 10} дн.</h2><p>Встречи могут длиться по несколько дней, а для некоторых нужны и деньги. Всех встреч за отведённое время не провести, поэтому выбирайте те, которые важнее для вашего решения. Любую запланированную встречу можно снять, пока она не началась.</p>${meetings}</section>
<section class="panel"><h2>Вторая установка: ${money(total)}</h2><p>Смету составила группа. Источники финансирования должны покрыть её целиком.</p>${estimate}</section>
<section class="panel wide"><h2>Возможные источники финансирования</h2><div class="sources">${SOURCES.map(
    ([n, when, give, risk], i) =>
      !(ws.known || [])[i] ? `<div class="veiled"><h3>Источник пока неизвестен</h3><p>Узнать о нём можно на встречах.</p></div>` : `<div><h3>${esc(n)}</h3><p><b>Сроки.</b> ${esc(when)}</p><p><b>Требуемые ресурсы.</b> ${esc(give)}</p><p><b>Риски.</b> ${esc(risk)}</p></div>`,
  ).join('')}</div></section></div>`
}

function wordsTab() {
  return `<p class="count">Значения терминов из игры.</p><div class="words">${WORDS.map(([w, d]) => `<div class="word"><h3>${esc(w)}</h3><p>${esc(d)}</p></div>`).join('')}</div>`
}

function roleTab() {
  return `<section class="panel role"><h2>${esc(ROLE.title)}</h2><p>${esc(ROLE.text)}</p><p>${esc(ROLE.can)}</p><p>${esc(ROLE.cannot)}</p><p><b>${esc(ROLE.goal)}</b></p></section>`
}

/** Содержимое мира целиком: вкладки и выбранная вкладка. */
export const worldTabs = (active = true) =>
  `<nav class="wtabs" role="tablist">${TABS.map(
    ([id, n]) =>
      `<button data-w="tab:${id}" role="tab" aria-selected="${active && ws.tab === id}" class="${active && ws.tab === id ? 'on' : ''}">${n}</button>`,
  ).join('')}</nav>`
export const worldBody = () =>
  `<div class="world">${{ map: mapTab, people: peopleTab, budget: budgetTab, words: wordsTab, role: roleTab }[ws.tab]()}</div>`
export const worldSeen = () => ws.seen.size
export const worldTotal = PLACES.length
export const worldHtml = () => worldTabs() + worldBody()

// Приближение и сдвиг карты: колесо мыши и перетаскивание. Состояние хранится в ws.view и переживает перерисовку.
if (typeof document !== 'undefined') {
  let drag = null
  let swallow = false
  const apply = (box) => {
    const el = box.querySelector('.mapin')
    if (el) el.setAttribute('style', viewStyle())
  }
  document.addEventListener(
    'wheel',
    (e) => {
      const box = e.target.closest?.('.mapimg')
      if (!box) return
      const pane = box.closest('main, dialog')
      if (pane && !e.ctrlKey && pane.scrollHeight > pane.clientHeight + 1) return
      e.preventDefault()
      const r = box.getBoundingClientRect()
      zoomAt(
        ws.view.z * Math.exp(-e.deltaY * 0.002),
        (e.clientX - r.left) / r.width,
        (e.clientY - r.top) / r.height,
      )
      apply(box)
    },
    { passive: false },
  )
  document.addEventListener('pointerdown', (e) => {
    const box = e.target.closest?.('.mapimg')
    if (!box || e.target.closest('.zoom, .wcard') || e.button !== 0) return
    drag = { box, x: e.clientX, y: e.clientY, moved: false }
  })
  document.addEventListener('pointermove', (e) => {
    if (!drag) return
    const dx = e.clientX - drag.x
    const dy = e.clientY - drag.y
    if (!drag.moved && Math.hypot(dx, dy) < 5) return
    drag.moved = true
    const r = drag.box.getBoundingClientRect()
    ws.view.x += dx / r.width
    ws.view.y += dy / r.height
    clampView(ws.view)
    drag.x = e.clientX
    drag.y = e.clientY
    drag.box.classList.add('moving')
    apply(drag.box)
  })
  const end = () => {
    if (!drag) return
    if (drag.moved) {
      swallow = true
      setTimeout(() => (swallow = false), 0)
    }
    drag.box.classList.remove('moving')
    drag = null
  }
  document.addEventListener('pointerup', end)
  document.addEventListener('pointercancel', end)
  // клик после перетаскивания не должен открывать место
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

// Картинки мест, портреты и иллюстрации экранов подгружаются заранее, пока игрок читает вход и знакомство,
// чтобы карточки на карте не ждали фото.
if (typeof window !== 'undefined' && typeof Image !== 'undefined') {
  const art = ['lab', 'team', 'desk', 'factory', 'klaus', 'crisis', 'closed', 'company']
  const urls = [
    IMG + MAP.file,
    ...PLACES.map((p) => IMG + p.img),
    ...PEOPLE.filter((p) => p.photo).map((p) => `${resourceRoot}portraits/gas/${p.photo}`),
    ...art.map((n) => `${resourceRoot}illustrations/gas/${n}.jpeg`),
  ]
  const run = () =>
    urls.forEach((u) => {
      new Image().src = u
    })
  if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 1500 })
  else setTimeout(run, 300)
}
