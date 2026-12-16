import { watchScroll } from './scroll.js'
import { parseDollars, contractIndex } from './navigation.js'
import {
  initial,
  model,
  visits,
  costs,
  funds,
  terms,
  grants,
  plans,
  growth,
  actions,
  locks,
  entries,
  money,
  sum,
  needs,
} from './model.js'
import { E } from './entry.texts.js'
import { meetingBody, lead, inbox, eventOf, ask, MEET } from './scenes.js'
import { caseHtml, CASE } from './real.js'
const CASE_COUNT = CASE.length
import {
  SOURCES,
  worldHtml,
  worldClick,
  worldState,
  worldBody,
  focusPerson,
  worldTabs,
  focusPlace,
  resetView,
  faceOf,
} from './world.js'
import { talkHtml, talkDone, rushed } from './prologue.js'
import { gate, playerChip, helpBody, signOutBody, signOut } from './entry.js'
import { factsBody, factsLine, BY_PAGE } from './facts.js'
import { resourceRoot } from './resources.js'
import { verdict, verdictHtml } from './verdict.js'
import {
  reflectionHtml,
  saveField,
  loadReflection,
  clearReflection,
} from './reflection.js'
import { packet, send, flush, download, progress } from './sync.js'
const root = document.querySelector('#game'),
  modal = document.querySelector('dialog')
const key = 'afg.gas.v3'
let reflStatus = ''
let justNoted = false
let meetingTimer
// Камера возвращается к общему виду, когда окно встречи закрыто. Если игрок только что записал встречу, Книжка подсвечивается.
modal.addEventListener('close', () => {
  clearTimeout(meetingTimer)
  if (s.page === 1) resetView()
  if (justNoted) {
    justNoted = false
    const b = root.querySelector('[data-a="book"]')
    b?.classList.remove('pulse')
    void b?.offsetWidth
    b?.classList.add('pulse')
    setTimeout(() => b?.classList.remove('pulse'), 1600)
  }
})
/** Запись «влетает» в кнопку Книжка. */
function flyToBook(from, text) {
  const to = root.querySelector('[data-a="book"]')
  if (!from || !to || !modal.open) return
  const a = from.getBoundingClientRect(),
    b = to.getBoundingClientRect()
  const el = document.createElement('div')
  el.className = 'flyer'
  el.textContent = text
  el.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px`
  modal.append(el)
  const dx = b.left + b.width / 2 - (a.left + a.width / 2),
    dy = b.top + b.height / 2 - (a.top + a.height / 2)
  const anim = el.animate(
    [
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx}px,${dy}px) scale(.12)`, opacity: 0.2 },
    ],
    { duration: 800, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' },
  )
  anim.onfinish = () => el.remove()
}
let s = initial(),
  m,
  task = '',
  sequence = [],
  error = '',
  detail = 1
try {
  const data = JSON.parse(localStorage.getItem(key))
  if (data?.page >= 0) s = { ...initial(), ...data }
} catch {}
const titles = [
  'Особо чистый газ',
  'Подготовка: с кем поговорить',
  'Откуда взять финансирование',
  'На каких условиях привлекать финансирование?',
  'Как разделить время группы?',
  'Что укрепит лабораторию?',
  'Как расширяться?',
  'Как ответить конкуренту?',
  'Два года спустя',
  'Ваш путь',
  'Итоги лаборатории',
  'Сравнение с историей',
  'Конец игры',
]
const icons = {
  inv: 'M3 9c0-4 12-4 12 0s-12 4-12 0v9c0 4 12 4 12 0V9M3 13q6 5 12 0M11 5c0-4 11-4 11 0s-7 3-7 3M22 5v10q0 3-7 3',
  grant: 'M2 8l10-6 10 6zM5 11v8m5-8v8m4-8v8m5-8v8M2 21h20',
  industry: 'M2 8h20v13H2zM8 8V4h8v4M2 13h20m-11 0v2h2v-2',
  loan: 'M2 6h20v13H2zM3 10h18M6 15h4',
  orders: 'M3 21V10l6 4v-4l6 4V3h4l2 18zM7 17h1m4 0h1',
  science: 'M9 3h6m-5 0v8L4 20q0 1 1 1h14q1 0 1-1l-6-9V3M8 15h8',
  book: 'M4 3h16v18H4zM8 3v18m3-13h6m-6 4h4',
  back: 'M21 12H3m7-7-7 7 7 7',
  next: 'M3 12h18m-7-7 7 7-7 7',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3',
}
const icon = (k) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`
const list = (obj, fn) =>
  entries(obj)
    .map(([k, v], i) => fn(k, v, i))
    .join('')
const btn = (action, text, cls = '', disabled = false) =>
  `<button data-a="${action}" class="${cls}" ${disabled ? 'disabled' : ''}>${text}</button>`
const row = (a, b) =>
  `<div class="row"><span>${a}</span><strong>${b}</strong></div>`
const panel = (title, body, cls = '') =>
  `<section class="panel ${cls}"><h2>${title}</h2>${body}</section>`
const note = (text, warn = false) =>
  `<p class="note ${warn ? 'warn' : ''}">${text}</p>`
const grid = (body, n = 2) => `<div class="grid n${n}">${body}</div>`
const split = (a, b) =>
  `<div class="split"><div>${a}</div><aside>${b}</aside></div>`
const bars = (n, total) =>
  `<div class="bars">${Array.from({ length: total }, (_, i) => `<i class="${i < n ? 'fill' : ''}"></i>`).join('')}</div>`
const dayWord = (n) => n + (n % 10 === 1 && n % 100 !== 11 ? ' день' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? ' дня' : ' дней')
const pickLabel = (t) => `<p class="pick">${t}</p>`
const spend = (days, cost) => 'Займёт ' + dayWord(days) + (cost ? ', стоит ' + money(cost) : ', бесплатно')
const titleOf = (i) =>
  i === 7 && !m.production ? 'Как сохранить исследования?' : titles[i]
const hero = (desc, art = 'plate', title = titles[s.page]) =>
  `<div class="hero ${art}"><div><h1>${title}</h1><p>${!inEvent(s.page) && lead(s, s.page) ? `<b class="lead">${lead(s, s.page)}</b> ` : ''}${desc}</p></div></div>`
const choice = (action, title, desc, on = false, reasons = [], pic = '') =>
  `<button data-a="${action}" aria-pressed="${on}" class="choice ${on ? 'on' : ''}" ${reasons.length ? 'disabled' : ''}><span class="top">${pic ? icon(pic) : ''}<b>${title}</b><i>${on ? '✓' : reasons.length ? icon('lock') : ''}</i></span>${desc ? `<span class="desc">${desc}</span>` : ''}${reasons.length ? `<small>${reasons.map((r) => r[1]).join(' · ')}</small>` : ''}</button>`
const option = (group, k, title, desc, pic = '') => {
  const on = Array.isArray(s[group]) ? s[group].includes(k) : s[group] === k
  return choice(
    group + ':' + k,
    title,
    desc,
    on,
    on
      ? []
      : locks(s, group, k).map(([step, msg]) => [
          step,
          group === 'growth' ? msg + ' · шаг ' + step : msg,
        ]),
    pic,
  )
}
const selected = (k) => s.funds.includes(k)
const book = () =>
  s.done.map((k) => row(visits[k][0], resultOf(k))).join('') ||
  note('Здесь появятся записи после встреч.')
function intro() {
  return talkHtml(s, new URLSearchParams(location.search).has('dev'))
}
const visitByPlace = {
  lab: 'pavel',
  shop: 'lena',
  admin: 'uni',
  fund: 'early',
  expo: 'expo',
  patent: 'lawyer',
  analysis: 'check',
}
const placeOf = Object.fromEntries(
  Object.entries(visitByPlace).map(([p, v]) => [v, p]),
)
function diary() {
  const view = worldState()
  const map = document.createElement('div')
  map.innerHTML = worldBody()
  for (const pin of map.querySelectorAll('.pin')) {
    const id = visitByPlace[pin.dataset.w.split(':')[1]]
    if (!id) continue
    const added = s.visits.includes(id)
    pin.classList.toggle('planned', added)
    pin.classList.toggle('locked', !added && !!needs[id] && !s.visits.includes(needs[id][0]))
    pin.classList.toggle(
      'unavailable',
      !added && locks(s, 'visits', id).length > 0,
    )
    if (added) pin.setAttribute('aria-label', pin.getAttribute('aria-label') + ' · в ежедневнике')
  }
  const card = map.querySelector('.wcard.float > div')
  const k = visitByPlace[view.place]
  if (card && k) {
    const [, days, cost] = visits[k]
    const reasons = locks(s, 'visits', k)
    card.insertAdjacentHTML(
      'beforeend',
      note(spend(days, cost) + '. ' + MEET[k].gives) +
        (s.done.includes(k)
          ? btn('task:' + k, 'Прочитать запись', 'quiet')
          : s.visits.includes(k)
            ? btn('visits:' + k, 'Отменить запись', 'quiet')
            : reasons.length
              ? note(reasons.map((r) => r[1]).join('. '), true)
              : btn('visits:' + k, 'Записаться на встречу', 'primary')),
    )
  }
  if (view.tab !== 'map') return map.innerHTML
  const listMode = s.meetingsList ?? matchMedia('(max-width: 800px)').matches
  const visitList =
    '<div class="grid n2 visit-list">' +
    list(visits, (id, [name, days, cost]) =>
      s.done.includes(id)
        ? btn('task:' + id, name + ' · Записано', 'quiet')
        : option(
            'visits',
            id,
            name,
            spend(days, cost) + '. ' + MEET[id].gives,
          ),
    ) +
    '</div>'
  return (
    '<div class="preparation' + (s.hidePrep ? ' folded' : '') + '"><h1>' +
    titles[1] +
    '</h1>' +
    daysLeft() +
    btn('prep', s.hidePrep ? 'Показать подсказку' : 'Скрыть подсказку', 'link foldbtn') +
    (s.hidePrep
      ? ''
      : s.done.length
      ? '<b>Вы побывали на встречах: ' +
        s.done.length +
        '. Вот что вы узнали и чем за это заплатили.</b><ul class="gains">' +
        s.done
          .map(
            (k) =>
              '<li><b>' + visits[k][0] + '</b> (' + visits[k][1] + ' дн., ' + (visits[k][2] ? money(visits[k][2]) : 'без затрат') + '). ' + resultOf(k) + '</li>',
          )
          .join('') +
        '</ul>' +
        (s.visits.some((k) => !s.done.includes(k))
          ? '<p>Запланированы, но ещё не состоялись: ' +
            s.visits
              .filter((k) => !s.done.includes(k))
              .map((k) => visits[k][0])
              .join(', ') +
            '.</p>'
          : '<p>Можно добавить ещё встречи, пока остались дни и деньги, или перейти к решению.</p>')
      : '<b>' + lead(s, 1) + '</b>') +
    '</div>' +
    `<nav class="wtabs meeting-tabs" aria-label="Как выбрать встречу">
       <button data-a="view:list" aria-pressed="${listMode}" class="${listMode ? 'on' : ''}">Список встреч</button>
       <button data-a="view:map" aria-pressed="${!listMode}" class="${listMode ? '' : 'on'}">Карта</button>
     </nav>` +
    (listMode ? visitList : map.innerHTML)
  )
}
/** Документы и ответы на вопросы: хранятся в Книжке, чтобы к ним можно было вернуться. */
function daysLeft() {
  const total = s.rush ? 4 : 10
  return (
    '<div class="daysleft"><span>Осталось ' +
    m.days +
    ' из ' +
    total +
    ' дн. · ' +
    money(m.wallet) +
    ' из 1 500 $</span>' +
    bars(total - m.days, total) +
    '<small>Тратить всё не обязательно. После запланированных встреч можно перейти к финансированию. Остаток сохранится на счёте лаборатории.</small></div>'
  )
}
function mailbox() {
  const pages = [2, 3, 4, 5, 6, 7].filter((p) => s.page >= p)
  const card = (d) => docCard(d)
  const docs = pages.flatMap((p) => inbox(s, m, p))
  const answers = pages.flatMap((p) =>
    ask(s, m, p)
      .filter((_, k) => (s.asked || []).includes(p + '-' + k))
      .map(([who, q, a]) => card([who, q, a])),
  )
  return (
    (docs.length ? '<h3>Пришедшие документы</h3>' + docs.map(card).join('') : '') +
    (answers.length ? '<h3>Что вы уточнили</h3>' + answers.join('') : '')
  )
}
function dailyList() {
  const used = (s.rush ? 4 : 10) - m.days
  return (
    note(
      'На встречи уходят дни, на некоторые ещё и деньги. Нажмите на встречу, чтобы поставить её в ежедневник. Снять встречу можно до того, как она началась.',
    ) +
    panel(
      'Ежедневник · свободно ' + m.days + ' дн. · осталось ' + money(m.wallet),
      bars(used, used + m.days) +
        `<div class="chips">${
          s.visits
            .map((k, i) => {
              const start =
                1 + sum(s.visits.slice(0, i).map((id) => visits[id][1]))
              const end = start + visits[k][1] - 1
              return btn(
                'task:' + k,
                (s.done.includes(k) ? '✓ ' : '') +
                  start +
                  (end > start ? '–' + end : '') +
                  ' · ' +
                  visits[k][0],
                'chip',
              )
            })
            .join('') || 'Выберите встречи ниже'
        }</div>`,
    ) +
    `<div class="agenda">${list(visits, (k, [name, d, c]) =>
      s.done.includes(k)
        ? choice('task:' + k, name, 'Записано в Книжке', true)
        : option(
            'visits',
            k,
            name,
            spend(d, c) +
              `<span class="gives">${MEET[k].gives}</span>`,
          ),
    )}</div>`
  )
}
const resultOf = (k) =>
  MEET[k].pick && s.pick?.[k] != null ? MEET[k].pick.opts[s.pick[k]][2] : MEET[k].result
function meeting(k) {
  task = k
  const [name, , , , , result] = visits[k]
  show(name, meetingBody(k, sequence, s.done.includes(k), result, btn, note, s.pick?.[k]))
  if (s.page === 1 && placeOf[k]) focusPlace(placeOf[k])
}
const GUESS = [
  ['inst', 'Бюджет университета', 'Попросить университет добавить денег'],
  ['grant', 'Научный фонд', 'Подать заявку на грант'],
  ['partner', 'Промышленная компания', 'Предложить сотрудничество предприятию отрасли'],
  ['investor', 'Частный инвестор', 'Найти человека, который вложит свои деньги'],
  ['bank', 'Банк', 'Взять заём и вернуть его с продаж'],
  ['orders', 'Заказчики', 'Взять оплату вперёд за будущие поставки'],
]
function guessStep() {
  const g = s.guess || []
  return (
    hero(
      'Прежде чем смотреть предложения, подумайте сами. Допустим, Аркадий ничего не предлагал, и вам нужно найти деньги на вторую установку. Куда лаборатория пошла бы в первую очередь? Выберите от 1 до 4 вариантов. Потом вы увидите, что на самом деле можно получить и на каких условиях.',
      'plain',
      'Где вы стали бы искать деньги',
    ) +
    estimateCard() +
    panel(
      'Выберите от 1 до 4 · отмечено ' + g.length,
      GUESS.map(([k, n, d]) =>
        choice('guess:' + k, n, d, g.includes(k), g.length >= 4 && !g.includes(k) ? [[2, 'Выбрано четыре варианта. Снимите один, чтобы выбрать другой']] : []),
      ).join('') +
        btn('guessdone', g.length ? 'Показать предложения' : 'Отметьте хотя бы один вариант', 'primary', !g.length),
    )
  )
}
const cashError = 'Введите целую сумму без знака и копеек. Пример — 6 000.'
function cashField(k, label, limit = '') {
  const invalid = s.invalidCash?.[k] != null
  return `<label class="cash">${label}, $<input type="text" inputmode="numeric" autocomplete="off" data-cash="${k}" aria-invalid="${invalid}" aria-describedby="hint-${k}"><small id="hint-${k}" class="${invalid ? 'warn' : ''}">${invalid ? cashError : limit}</small></label>`
}

function budget() {
  if (m.pure && s.fork === 'keep')
    return (
      hero(
        s.talk?.[0] === 2
          ? 'Аркадий ушёл без предложения. Проректор предлагает сосредоточиться на научной программе.'
          : 'Вы решили оставить всё как есть и не расширять производство. Лаборатория продолжает исследования на базовом бюджете.',
        'lab',
        'Бюджет исследований',
      ) +
      panel(
        'Решение группы',
        'Базовый бюджет покрывает зарплаты и реактивы. Вторая установка не строится, новых заказов лаборатория не берёт. Дополнительные средства на опыты можно запросить в плане развития.',
      )
    )
  if (!s.guessed && !s.funds.length) return guessStep()
  const plan = s.funds
    .map((k) =>
      funds[k][2]
        ? cashField(k, funds[k][0], 'не больше ' + money(funds[k][2]))
        : note('Нового источника для развития нет.'),
    )
    .join('')
  const over = m.total - 6000
  const fit = !m.pure
    ? m.total < 6000
      ? note('Не хватает ' + money(-over), true)
      : over === 0
        ? note('Смета закрыта.')
        : over <= 1200
          ? note(
              'Сверх сметы ' +
                money(over) +
                '. Эти деньги останутся в кассе как запас.',
            )
          : note(
              'Больше 7 200 $ взять нельзя. Источники выдают деньги под смету и разрешают запас не больше 20%.',
              true,
            )
    : ''
  const knownSrc = {
    inv: true,
    grant: s.done.includes('early'),
    industry: s.done.includes('expo'),
    loan: s.done.includes('uni'),
    orders: s.done.includes('lena'),
  }
  const src = (k) => {
    const i = ['inv', 'grant', 'industry', 'loan', 'orders'].indexOf(k)
    return i < 0
      ? ''
      : !knownSrc[k] && !s.funds.includes(k)
        ? '<span class="gives">Условия вам пока неизвестны. Узнать их можно на встрече.</span>'
        : `<span class="gives"><b>Сроки.</b> ${SOURCES[i][1]} <b>Риски.</b> ${SOURCES[i][3]}</span>`
  }
  return (
    hero(
      'Вторая установка нужна, чтобы выполнять заказы и не останавливать опыты. Выберите один или два источника финансирования и распределите между ними сумму. Условия части источников вы ещё не знаете: их можно выяснить на встречах, вернувшись на шаг назад. Тогда в таблице появятся новые данные.',
      'plain',
    ) +
    (s.guess?.length
      ? note(
          'Вы называли: ' + GUESS.filter(([k]) => s.guess.includes(k)).map(([, n]) => n.toLowerCase()).join(', ') +
            (GUESS.some(([k]) => !s.guess.includes(k))
              ? '. Не назвали: ' + GUESS.filter(([k]) => !s.guess.includes(k)).map(([, n]) => n.toLowerCase()).join(', ')
              : '') +
            '. Сравните со списком ниже.',
        )
      : '') +
    grid(estimateCard() + offerComparison(), 2) +
    pickLabel('Выберите один или два источника либо только исследования') +
    split(
      grid(
        list(funds, (k, [name, d, max]) =>
          option(
            'funds',
            k,
            name,
            d + (max && (knownSrc[k] || s.funds.includes(k)) ? `<span class="limit">До ${money(max)}</span>` : '') + src(k),
            k,
          ),
        ),
        3,
      ),
      panel(
        'Ваш план',
        plan +
          row('Итого', money(m.total)) +
          fit +
          s.funds
            .filter((k) => s.amount[k] > funds[k][2])
            .map((k) =>
              note(funds[k][0] + ': максимум ' + money(funds[k][2]), true),
            )
            .join('') +
          btn('page:1', 'Вернуться к встречам', 'link'),
      ) +
        (!m.pure && s.funds.length
          ? panel('Календарь платежей', timeline())
          : ''),
    )
  )
}
const SMETA_WHY = [
  'Колонна очистки, приборы',
  'Подготовка помещения, безопасность',
  'Проверка первой партии на чистоту',
  'Повторная очистка при браке',
]
function estimateCard() {
  return `<section class="panel estimate"><img src="${resourceRoot}illustrations/gas/sketch.webp" alt="Чертёж установки"><div><h2>Смета второй установки · ${money(sum(costs.map((c) => c[1])))}</h2>${costs.map(([n, v], i) => `<div class="row"><span>${n}<small>${SMETA_WHY[i]}</small></span><strong>${money(v)}</strong></div>`).join('')}<p class="hint">Смету составила группа. Источники должны покрыть её целиком, всё сверх неё останется в кассе как запас.</p></div></section>`
}
function timeline() {
  return (
    m.calendar
      .filter((x) => x.income || x.q === 1)
      .map((x) =>
        row(
          'Кв. ' + x.q + ' · +' + money(x.income),
          x.balance < 0 ? 'Дефицит ' + money(-x.balance) : 'Собрано',
        ),
      )
      .join('') +
    note(
      m.launch
        ? 'Запуск в кв. ' +
            m.launch +
            (!s.visits.includes('uni') ? ' · квартал на документы' : '') +
            (m.launch > 4
              ? '. До запуска новая установка не приносит выручки, расходы идут из кассы'
              : '')
        : 'Расходы на старте 6 000 $',
    )
  )
}
function contract(k) {
  const title = funds[k][0]
  if (terms[k]) {
    const count = terms[k].filter(([id]) => s.terms.includes(id)).length
    return (
      panel(
        'Проект договора · ' + title,
        pickLabel('Выберите правки: от 0 до 2 · отмечено ' + count) +
        terms[k]
          .map(([id, y, n]) =>
            choice(
              'terms:' + id,
              y,
              'В проекте: ' + n,
              s.terms.includes(id),
              count >= 2 && !s.terms.includes(id)
                ? [[3, 'Двух поправок достаточно: снимите одну, чтобы выбрать другую']]
                : [],
            ),
          )
          .join(''),
      ) +
      panel(
        'Что будет в договоре',
        (k === 'inv'
          ? cashField('inv', 'Сумма Аркадия', 'не больше 7 200 $') +
            (m.total < 6000
              ? note('Не хватает ' + money(6000 - m.total), true)
              : m.total > 7200
                ? note('Общая сумма выше лимита 7 200 $.', true)
                : s.amount.inv > 6000
                  ? note(
                      'Превышение сметы остаётся в кассе. Свыше 6 000 $ Аркадий забирает ещё ' +
                        (s.talk?.[1] === 1 ? 15 : 10) +
                        ' процентных пунктов прибыли.',
                    )
                  : '')
          : row('Сумма', money(s.amount[k]))) +
          terms[k]
            .map(([id, y, n]) =>
              row(
                s.terms.includes(id)
                  ? 'Ваша правка принята'
                  : 'Остаётся как в проекте договора',
                s.terms.includes(id) ? y : n,
              ),
            )
            .join('') +
          (k === 'inv'
            ? note(
                'Ваша доля прибыли — ' +
                  Math.round(m.share * 100) +
                  '%. ' +
                  (s.talk?.[1] === 1 && s.amount.inv !== 6000
                    ? 'На встрече вы называли 6 000 $.'
                    : ''),
              )
            : note('Кв. 3 — протокол проверки. Кв. 4 — приёмка партии.')),
      )
    )
  }
  if (k === 'grant')
    return panel(
      'Программа · два года',
      pickLabel('Выберите одну программу') +
      list(grants, (id, [name, total, d]) =>
        choice('grant:' + id, name, money(total) + ' · ' + d, s.grant === id),
      ) +
        row('На установку', money(s.amount.grant)) +
        row('На исследования', money(m.grant - s.amount.grant)) +
        note('Получатель — университет. Фонд оплачивает только эти расходы. По итогам каждого года нужен отчёт. Условия учебные.') +
        note(
          'Ваши средства: ' +
            money(m.wallet) +
            '. Первый транш в квартале ' +
            (s.visits.includes('early') ? 2 : 3) +
            '.',
          m.wallet < m.co,
        ),
    )
  if (k === 'loan')
    return panel(
      title,
      pickLabel('Выберите срок займа') +
      grid(
        [2, 5]
          .map((n) =>
            choice(
              'years:' + n,
              n === 2 ? 'Два года' : 'Пять лет',
              n * 4 + ' платежей',
              s.years === n,
            ),
          )
          .join(''),
      ) +
        row('Сумма займа', money(s.amount.loan || 0)) +
        row('Каждый квартал', money(m.debt)) +
        row('Всего к возврату', money(m.debt * s.years * 4)) +
        btn(
          'delay',
          'Первые продажи: ' +
            (s.delay ? 'через квартал после запуска' : 'сразу после запуска'),
          'quiet',
        ) +
        note(
          'Первые продажи в кв. ' + m.first + '. Платежи по займу идут с первого квартала, даже если продаж ещё нет.',
        ) +
        `<details><summary>График выплат</summary>${Array.from({ length: s.years * 4 }, (_, i) => row('Кв. ' + (i + 1) + ' · остаток долга', money((s.years * 4 - i - 1) * m.debt))).join('')}</details>`,
    )
  if (k === 'orders')
    return panel(
      title,
      pickLabel('Выберите один вариант') +
      choice(
        'orders:big',
        'Один договор',
        '1 700 $ в квартал · 3 блока · штраф 500 $ за срыв',
        s.orders === 'big',
      ) +
        choice(
          'orders:small',
          'Несколько мелких',
          '1 300 $ в квартал · 2 блока · разные сроки',
          s.orders === 'small',
        ),
    )
  return panel(
    'План университета',
    note(
      'Базовый бюджет покрывает зарплаты и реактивы. Производство отложено, обязательств перед покупателями нет.',
    ),
  )
}
function offerComparison() {
  const offers = [
    [
      'Аркадий',
      s.talk?.length > 0 && s.talk[0] !== 2,
      [
        'До 6 000 $',
        'Первый квартал',
        'Установка',
        'Поставки и доля прибыли',
        'Общие права по умолчанию',
        'Зависимость от покупателя',
      ],
    ],
    [
      'Научный фонд',
      s.done.includes('early') || selected('grant'),
      [
        '8 000–16 000 $ на программу',
        s.done.includes('early')
          ? 'Со второго квартала'
          : 'С третьего квартала',
        'Исследования и до 4 000 $ на установку',
        'Отчётность по заявке',
        'Права остаются у университета',
        'Расходы раньше траншей',
      ],
    ],
    [
      'Промышленный партнёр',
      s.done.includes('expo'),
      [
        'До 6 000 $',
        'Третий и четвёртый кварталы',
        'Проверка и запуск',
        'Протокол и приёмка партии',
        'Улучшения у партнёра по умолчанию',
        'Два квартала без оплаты',
      ],
    ],
    [
      'Банковский заём',
      s.done.includes('uni') || selected('loan'),
      [
        'До 6 000 $',
        'Первый квартал',
        'Установка',
        'Платежи с первого квартала',
        'Права не меняются',
        'Платить нужно и без продаж',
      ],
    ],
    [
      'Заводские заказы',
      s.done.includes('lena') || selected('orders'),
      [
        'До 3 000 $ на установку, затем оплата за заказы',
        'Первый год',
        'Установка и опыты делят время',
        'Выполнить заказы в срок',
        'Права не меняются',
        'Нехватка времени на опыты',
      ],
    ],
  ]
  const labels = [
    'Сумма',
    'Когда',
    'Назначение',
    'Обязательства',
    'Права',
    'Главный риск',
  ]
  return panel(
    'Сравнение предложений',
    '<p class="table-hint">Прокрутите таблицу вправо →</p><div class="table-scroll" tabindex="0" role="region" aria-label="Сравнение предложений"><table class="comparison"><thead><tr><th scope="col">Условие</th>' +
      offers.map(([name]) => '<th scope="col">' + name + '</th>').join('') +
      '</tr></thead><tbody>' +
      labels
        .map(
          (label, index) =>
            '<tr><th scope="row">' +
            label +
            '</th>' +
            offers
              .map(
                ([, known, values]) =>
                  '<td>' + (known ? values[index] : '?') + '</td>',
              )
              .join('') +
            '</tr>',
        )
        .join('') +
      '</tbody></table></div>' +
      note(
        'Предложения открываются после разговора, заявки или встречи на выставке.',
      ),
  )
}
/** Итоги акта: из чего складываются деньги за квартал, семь показателей и бюджет по годам. */
function actSummary(act) {
  const last = m.reports.at(-1),
    next = m.reports[0]
  const r = act === 3 ? last : next
  const parts = (
    m.pure && act === 1
      ? []
      : act === 1
        ? [
            ['Продажа газа', m.margin],
            ['Грант', m.grantQ],
            ['Заводские заказы', Math.max(0, m.orderNet)],
          ]
        : [
            [m.license ? 'Роялти' : 'Продажа газа', r.sales],
            ['Гранты', r.aid],
            ['Новая разработка', r.development],
          ]
  ).filter(([, v]) => v > 0)
  const income = sum(parts.map(([, v]) => v))
  const expense = act === 1 ? m.overhead + m.debt : r.expenses
  const reserve = act === 1 ? m.pre.at(-1) : act === 2 ? m.cash : m.bank
  const top = [...parts].sort((x, y) => y[1] - x[1])[0]
  const pct = (v) => Math.round((v * 100) / income)
  const once = sum(s.funds.filter((k) => ['inv', 'loan', 'industry'].includes(k)).map((k) => s.amount[k] || 0))
  const tile = (name, value, sub = '') =>
    `<div class="tile"><b>${name}</b><span>${value}</span>${sub ? `<small>${sub}</small>` : ''}</div>`
  const tiles = [
    tile(
      'Финансовый резерв',
      money(reserve),
      reserve < 0 ? 'дефицит' : expense ? Math.floor((reserve * 3) / expense) + ' мес. работы' : 'регулярных расходов нет',
    ),
    tile('Крупнейший источник', top ? pct(top[1]) + '%' : '—', top ? top[0] : 'только базовый бюджет'),
    tile('Доход и расход в квартал', money(income), 'расход ' + money(expense)),
    tile(
      'Научная команда',
      reserve < 0 ? 'под угрозой' : s.hire ? '8 человек' : '6 из 6',
      reserve < 0 ? 'платить нечем' : s.hire ? 'наняли двоих' : 'все на месте',
    ),
    tile('Время на исследования', (act === 3 ? m.endScience : m.science) + '%', 'времени группы'),
    tile(
      'Права',
      act > 1 && m.transfer ? 'проданы партнёру' : m.shared ? 'общие с Аркадием' : 'у университета',
      m.exclusive ? 'работать можно только с одним партнёром' : '',
    ),
    tile(
      'Технология',
      act > 1 && (m.license || m.transfer)
        ? 'Передана партнёру'
        : m.pure
          ? 'Лабораторный образец'
          : act === 3 && !m.run
            ? 'Производство закрыто'
            : 'Опытное производство',
      once ? 'разовых поступлений ' + money(once) : '',
    ),
  ]
  const colors = ['var(--green)', '#c99a3b', '#5b7c99']
  const bar = income
    ? `<div class="mixbar">${parts.map(([, v], i) => `<i style="flex-grow:${v};background:${colors[i]}"></i>`).join('')}</div><div class="mixkey">${parts.map(([n, v], i) => `<span><i style="background:${colors[i]}"></i>${n} ${pct(v)}%</span>`).join('')}</div>`
    : note('Регулярных доходов от проекта нет. Зарплаты и реактивы покрывает базовый бюджет университета.')
  const yearRows = (label, inc, out, left) =>
    `<tr><th scope="row">${label}</th><td>${money(inc)}</td><td>${money(out)}</td><td>${money(left)}</td></tr>`
  const firstYear = Object.values(m.preFlows)
  const years = [
    yearRows(
      'До кризиса · кв. 1–' + m.pre.length,
      sum(firstYear.filter((v) => v > 0)),
      -sum(firstYear.filter((v) => v < 0)),
      m.pre.at(-1),
    ),
    ...(act === 3
      ? [0, 4].map((start, i) => {
          const q = m.reports.slice(start, start + 4)
          return yearRows(
            'После кризиса · год ' + (i + 1),
            sum(q.map((x) => x.income)),
            sum(q.map((x) => x.expenses)),
            q.at(-1).bank,
          )
        })
      : []),
  ]
  const flows =
    act === 1
      ? { 'Перед запуском': m.pre.at(-1) - sum(Object.values(m.preFlows)), ...m.preFlows }
      : act === 2
        ? Object.fromEntries(
            [
              ['После первого года', m.pre.at(-1)],
              ...s.plan.map((k) => [plans[k][0], -m.price(k)]),
              ['Резерв из доплат', s.plan.includes('reserve') ? 2000 : 0],
              ...m.events.filter((e) => e.act === 2).map((e) => [e.title, e.amount]),
              ['Решение о расширении', m.cash - m.scale],
            ].filter(([, v]) => v),
          )
        : m.flows
  const happened = m.events.filter((e) => e.act === act)
  const news = happened.length
    ? '<h3 class="newshead">Что случилось и почему</h3><div class="news">' +
      happened
        .map(
          (e) =>
            `<article class="event ${e.amount > 0 ? 'good' : 'bad'}"><div class="eventtop"><b>${e.title}</b><strong>${e.amount ? signed(e.amount) : 'без денег'}</strong></div><div class="eventwho">${faceOf(e.who, e.amount > 0 ? 1 : 4, 'sm')}<p><em>${e.who}.</em> ${e.text}</p></div><small>Почему: ${e.why}.</small></article>`,
        )
        .join('') +
      '</div>'
    : ''
  return panel(
    'После акта ' + ['I', 'II', 'III'][act - 1],
    news +
    '<h3>Из чего складываются деньги за квартал</h3>' +
      bar +
      `<div class="tiles">${tiles.join('')}</div>` +
      `<details><summary>Бюджет лаборатории по периодам</summary><table><thead><tr><th></th><th>Пришло</th><th>Ушло</th><th>Остаток</th></tr></thead><tbody>${years.join('')}</tbody></table></details>` +
      `<details><summary>Откуда взялся остаток</summary>${ledger(flows, act === 3)}<div class="row total"><span>Осталось на счёте</span><strong>${money(reserve)}</strong></div></details>`,
    'actsum',
  )
}
const OBSTACLE = [
  ['teach', 'Взять студентов на практику', 'Практикум занимает десятую часть времени группы в квартал. Это время уходит у опытов.'],
  ['equip', 'Оплатить учебный стенд', '800 $ разово из денег лаборатории.'],
  ['wait', 'Вынести вопрос на ректорат', 'Ничего не уступаете, но ждёте решения: запуск установки сдвигается на квартал.'],
]
function obstaclePanel() {
  return panel(
    'Препятствие: проректор по учебной работе',
    docCard([
      'Проректор по учебной работе',
      'Возражение',
      '«У нас университет, и главное здесь обучение студентов. Ваша установка для учёбы ничего не даёт. Пока это так, вторую я согласовывать не буду».',
    ]) +
      pickLabel('Выберите один способ договориться. Без этого договор не подпишут') +
      OBSTACLE.map(([k, n, d]) => choice('obstacle:' + k, n, d, s.obstacle === k)).join(''),
  )
}
function contracts() {
  if (m.pure)
    return (
      hero(
        'Проректор приглашает вас обсудить план на год.',
        'team',
        'Совещание в университете',
      ) +
      panel(
        'Проректор',
        '«Сверх базового бюджета денег пока нет. Сохраним рабочие места и серию опытов. Для развития понадобится отдельная заявка».',
      )
    )
  return (
    hero(
      s.funds.some((k) => terms[k])
        ? 'Проект договора лежит на столе. Можно изменить до двух условий, остальные останутся как в проекте. Можно и принять проект целиком. Рядом с каждым условием показана формулировка из проекта.'
        : 'Сверьте обязательства с записями встреч и подтвердите план работы.',
    ) +
    `<div data-document="obstacle">${obstaclePanel()}</div>` +
    s.funds
      .map(
        (k) =>
          `<div class="grid n2" data-document="${k}">${contract(k)}${terms[k] || k !== s.funds.find((x) => !terms[x]) ? '' : panel('Книжка', book())}</div>`,
      )
      .join('')
  )
}
function schedule() {
  if (m.pure)
    return (
      hero(
        'Своего производства нет, вся группа работает над опытами.',
        'lab',
        'Расписание группы',
      ) +
      panel('План Павла', bars(10, 10) + row('Время на исследования', '100%'))
    )
  return (
    hero(
      'Время группы в квартал делится на десять блоков, один блок равен десятой части. Сначала выполняем поставки, затем заводские заказы. Остальное идёт на опыты.',
      'team',
    ) +
    grid(
      [
        panel(
          'Распределение времени',
          m.pure
            ? note('Все десять блоков остаются на опыты.')
            : pickLabel('Выберите долю времени на клиентов') +
              grid(
                [3, 5, 7]
                  .map((n) =>
                    choice(
                      'work:' + n,
                      n * 10 + '%',
                      'на работу с клиентами',
                      s.work === n,
                    ),
                  )
                  .join(''),
                3,
              ) +
                bars(s.work, 10) +
                row('Исследования', m.science + '%') +
                (selected('grant') ? row('Работа для фонда', m.grantTime + '%') : '') +
                (s.obstacle === 'teach' ? row('Практикум для студентов', '10%') : '') +
                pickLabel('По желанию') +
                choice(
                  'hire',
                  'Нанять двух сотрудников',
                  '+2 блока · 1 500 $ в квартал',
                  s.hire,
                ),
        ),
        panel(
          'Расписание группы',
          row(
            'Блоки времени на работу с клиентами',
            'выделено ' + m.capacity + ', нужно ' + m.need,
          ) +
            row(
              'Баллонов в месяц',
              m.output + ' из ' + (m.pure ? 0 : m.volume) + (selected('inv') ? ' по договору' : ' в плане'),
            ) +
            (m.orders ? row('Заказы в квартал', money(m.orderNet)) : '') +
            note(
              m.need > m.capacity
                ? 'Лена: «Всё не помещается: ' +
                    ([
                      m.output < m.volume && 'часть поставок',
                      m.orders && 'заводские заказы',
                    ]
                      .filter(Boolean)
                      .join(' и ') || 'всё') +
                    ' не успеем».'
                : 'Лена: «На обязательства времени хватает».',
              m.need > m.capacity,
            ) +
            note(
              'Павел: «' +
                (m.science < 40
                  ? 'Перенесу повторную проверку'
                  : 'Успею завершить серию опытов') +
                '».',
            ) +
            row('Остаток к следующему шагу', money(m.pre.at(-1))),
        ),
      ].join(''),
    )
  )
}
const receipts = {
  patent: 'Чертежи и описание приняты. Дата подачи зафиксирована.',
  abroad: 'Комплект принят для международной подачи.',
  secret: 'Журналы режимов убраны в закрытый архив группы.',
  talk: 'Доклад готов. После выступления вас пригласили на переговоры.',
  buyers: 'Два завода запросили образцы. Адреса внесены в Книжку.',
  next: 'Заявка на продолжение опытов отправлена. Решения пока нет.',
  reserve: 'Бухгалтерия согласовала четыре перевода по 500 $.',
}
function develop() {
  return (
    hero(
      'Выберите до четырёх действий. Расходы списываются сразу. Поданные заявки ещё не означают получение патента.',
    ) +
    pickLabel('Выберите от 0 до 4 дел') +
    split(
      grid(
        list(plans, (k, [name, , d]) =>
          option(
            'plan',
            k,
            name + (m.price(k) ? ' · ' + money(m.price(k)) : ''),
            d +
              (k === 'abroad' && !s.visits.includes('lawyer')
                ? ' Включая 400 $ за доработку.'
                : ''),
          ),
        ),
      ),
      panel(
        'План развития',
        bars(s.plan.length, 4) +
          row('До расходов', money(m.pre.at(-1))) +
          s.plan.map((k) => row(plans[k][0], money(m.price(k)))).join('') +
          row('Свободно', money(m.free)) +
          (s.plan.includes('talk') && !m.protectedIP
            ? note(
                'Доклад раскроет результат до защиты. Конкурент может повторить решение.',
                true,
              )
            : '') +
          note(
            s.plan.includes('reserve')
              ? 'В следующем году в резерв поступит 2 000 $. Команда получит меньше доплат.'
              : 'Доплаты остаются у команды.',
          ) +
          btn('ledger', 'Движение денег', 'link') +
          (s.plan.length ? note(receipts[s.plan.at(-1)]) : ''),
      ),
    )
  )
}
function expand() {
  return (
    hero(
      m.known
        ? 'Клаус звонит из-за границы. «Мы готовы вложить капитал. Какую долю вы хотите оставить за собой?»'
        : 'Директор открывает годовой отчёт. «Какой следующий шаг мы можем себе позволить?»',
      m.known ? 'klaus' : 'team',
    ) +
    pickLabel('Выберите один вариант') +
    split(
      grid(list(growth, (k, [name, d]) => option('growth', k, name, d))),
      panel(
        'Новая схема',
        row('До сделки', money(m.scale)) +
          row('Лаборатория', growth[s.growth][0]) +
          row(
            'Выпуск',
            m.production
              ? m.joint
                ? 'Совместный'
                : 'Собственный'
              : m.pure && !m.license && !m.transfer
                ? 'Нет'
                : 'У партнёра',
          ) +
          row('После сделки', money(m.cash)) +
          note(
            m.pure
              ? 'Группа продолжает опыты.'
              : m.exclusive
                ? 'Сохраняется эксклюзивность.'
                : 'Продажи другим покупателям разрешены.',
          ),
      ),
    )
  )
}
function reports(annual = true) {
  const budget = [0, 4]
    .map((start) => {
      const quarters = m.reports.slice(start, start + 4)
      const sources = [
        ['Продажи и роялти', 'sales'],
        ['Гранты', 'aid'],
        ['Новая разработка', 'development'],
      ].map(([label, key]) => [
        label,
        sum(quarters.map((quarter) => quarter[key])),
      ])
      const income = sum(sources.map(([, amount]) => amount))
      const strip = income
        ? '<div class="income-strip" aria-hidden="true">' +
          sources
            .map(([, amount]) => '<i style="flex-grow:' + amount + '"></i>')
            .join('') +
          '</div>'
        : ''
      return panel(
        'Год ' + (start / 4 + 1),
        strip +
          sources.map(([label, amount]) => row(label, money(amount))).join('') +
          row(
            'Расходы',
            money(sum(quarters.map((quarter) => quarter.expenses))),
          ) +
          row('Остаток', money(quarters.at(-1).bank)),
      )
    })
    .join('')
  return (
    '<h3>8 кварталов после кризиса</h3>' +
    (annual ? grid(budget) : '') +
    `<table><thead><tr><th>Кв.</th><th>Доход</th><th>Расход</th><th>Остаток</th></tr></thead><tbody>${m.reports.map((r) => `<tr><td>${r.q}</td><td>${money(r.income)}</td><td>${money(r.expenses)}</td><td>${money(r.bank)}</td></tr>`).join('')}</tbody></table>`
  )
}
function crisis() {
  return (
    hero(
      !m.production
        ? 'Дирекция заморозила дополнительное финансирование. Павел предлагает подать заявку, чтобы продолжить опыты.'
        : 'Утренняя новость. Конкурент получил субсидию и снизил цену с 800 до 550 $ за баллон. Звонит покупатель. «Мы пересматриваем условия. Что вы предложите?»',
      !m.production ? 'lab' : 'crisis',
      !m.production ? 'Как сохранить исследования?' : titles[7],
    ) +
    pickLabel('Выберите 1 или 2 действия') +
    split(
      grid(
        list(actions, (k, [n, d]) =>
          !m.production && ['sell', 'stop', 'price', 'market'].includes(k)
            ? ''
            : option(
                'crisis',
                k,
                n,
                k === 'help'
                  ? m.rescue
                    ? 'Фонд оценивает заявки экспертами. У вас хватает времени на науку (от 40%, или от 30% при заявке, подготовленной с Павлом или в грантовом отделе), поэтому заявку одобрят. 6 000 $ придут в третьем квартале.'
                    : 'Фонд оценивает заявки экспертами. Науке отведено слишком мало времени (нужно от 40%, или от 30% при заявке, подготовленной с Павлом или в грантовом отделе), заявку не одобрят. Вместо гранта придётся взять заём: 6 000 $ сейчас, затем 8 платежей по 840 $.'
                  : k === 'sell'
                    ? d +
                      ' Это ' +
                      Math.floor(15000 / Math.max(1, m.overhead + m.debt)) +
                      ' кв. прежних расходов.'
                    : d,
              ),
        ),
      ),
      panel(
        'Прогноз · ' + s.crisis.length + ' из 2',
        row('Перед кризисом', money(m.cash)) +
          row('На действия', money(m.spending)) +
          row('Продажи в I квартале', money(m.reports[0].sales)) +
          reports(false) +
          btn('reports', 'Бюджет по годам', 'link') +
          note(
            m.bank < 0
              ? 'План оставляет дефицит.'
              : 'Остаток включает разовые выплаты.',
            m.bank < 0,
          ),
      ),
    )
  )
}
const answers = () => [
  s.visits
    .map(
      (k) =>
        visits[k][0] +
        ' (' +
        visits[k][1] +
        ' дн., ' +
        money(visits[k][2]) +
        ')',
    )
    .join(', ') || 'Без встреч',
  s.funds
    .map((k) => funds[k][0] + (s.amount[k] ? ' · ' + money(s.amount[k]) : ''))
    .join(', '),
  s.funds
    .map((k) =>
      terms[k]
        ? terms[k]
            .map(([id, y, n]) => (s.terms.includes(id) ? y : n))
            .join(' · ')
        : k === 'grant'
          ? grants[s.grant][0]
          : k === 'loan'
            ? (s.years === 2 ? '2 года' : '5 лет') + ' по ' + money(m.debt) + ' в квартал' +
              (s.delay ? ' · продажи отложены на квартал' : '')
            : k === 'orders'
              ? money(m.orders) + ' в квартал'
              : 'Бюджет университета',
    )
    .join(' / '),
  m.science +
    '% на науку' +
    (s.hire ? ' · два сотрудника' : ' · текущая команда'),
  s.plan.map((k) => plans[k][0]).join(', ') || 'Без дополнительных дел',
  growth[s.growth][0],
  s.crisis.map((k) => actions[k][0]).join(', '),
]
const effects = () => [
  'В кошельке осталось ' +
    money(m.wallet) +
    '. ' +
    (s.visits.includes('uni')
      ? 'Документы подготовлены.'
      : 'На согласование потребуется квартал.'),
  m.pure ? 'Вторая установка отложена.' : 'Запуск в квартале ' + m.launch + '.',
  m.pure
    ? 'Бюджет выделен на опыты.'
    : m.exclusive
      ? 'Закрыты сделки с другими партнёрами.'
      : 'Нет ограничений на других покупателей.',
  m.capacity < m.need
    ? 'Дефицит времени: ' + (m.need - m.capacity) + ' бл.'
    : 'Вся работа укладывается в расписание.',
  'Перед переговорами доступно ' + money(m.scale) + '.',
  'После сделки осталось ' + money(m.cash) + '.',
  'Через два года после начала кризиса на счёте ' + money(m.bank) + '.',
]
function epilogue() {
  const v = verdict(m, s)
  const endingText = v.dead
    ? v.deadText
    : m.transfer
      ? 'Покупатель получил исключительное право. Выплату получает университет, лаборатория тратит её по смете.'
      : m.license
        ? 'Лаборатория получает отчисления за продажи партнёра и продолжает исследования.'
        : s.crisis.includes('sell')
          ? 'После выкупа доли лаборатория больше не получает доход от производства.'
          : s.crisis.includes('stop')
          ? 'Производство остановлено, лаборатория вернулась к опытам.'
          : m.joint
            ? 'Лаборатория и партнёр делят доходы совместного предприятия.'
            : m.run
              ? 'Лаборатория продолжает выпуск газа и несёт расходы на установку.'
              : 'Группа продолжает опыты. Теперь можно вернуться к отложенной серии исследований.'
  const quote =
    m.bank < 0
      ? 'Лена: «Часть группы уже ищет работу. Чем покроем разрыв?»'
      : v.dead
        ? 'Павел: «Денег на опыты больше нет, тему закрывают. Остаток в кассе ничего не меняет».'
      : m.run && m.endScience < 40
        ? 'Павел: «Заказы идут, а повторную проверку пришлось отложить».'
        : m.run
          ? 'Лена: «Установка работает. В календаре остались и опыты».'
          : 'Павел: «Теперь можно вернуться к журналу опытов».'
  return `<div class="cover ${v.dead ? (m.joint || selected('inv') || selected('industry') ? 'company' : 'closed') : m.transfer ? 'desk' : m.joint ? 'team' : m.run ? 'factory' : ''}"><div><span class="tag">Два года после начала кризиса</span><h1>${v.ending}</h1><p>${endingText} ${effects()[6]}</p><blockquote>${quote}</blockquote>${btn('reports', 'Квартальные отчёты', 'quiet')}</div></div>`
}
function alternatives(i) {
  const group = [
    null,
    'visits',
    'funds',
    null,
    null,
    'plan',
    'growth',
    'crisis',
  ][i]
  if (i === 3) return s.funds.map((k) => contractSummary(k)).join('')
  if (i === 4)
    return m.pure
      ? note('Коммерческие задачи закрыты решением о финансировании.')
      : [3, 5, 7]
          .map((n) =>
            row(
              n * 10 + '% на коммерцию',
              s.work === n ? 'Выбрано' : 'Вы предпочли другой путь',
            ),
          )
          .join('')
  const data = { visits, funds, plan: plans, growth, crisis: actions }[group]
  return list(data, (k, [name]) => {
    const on = group === 'growth' ? s.growth === k : s[group].includes(k)
    const reasons = on
      ? []
      : locks(s, group, k).filter(
          ([, label]) =>
            ![
              'Оба места заняты',
              'Снимите одно из четырёх дел',
              'Уже выбраны два действия',
            ].includes(label),
        )
    return `<div class="branch ${on ? 'on' : reasons.length ? 'locked' : ''}"><b>${on ? '✓ ' : reasons.length ? icon('lock') : ''}${name}</b>${on ? '' : reasons.length ? reasons.map(([step, msg]) => btn('detail:' + step, msg + ' · шаг ' + step, 'link')).join('') : note('Вы предпочли другой путь')}</div>`
  })
}
function contractSummary(k) {
  if (terms[k])
    return terms[k]
      .map(([id, y, n]) =>
        row(
          s.terms.includes(id) ? y : n,
          s.terms.includes(id) ? 'Правка' : 'Уступка',
        ),
      )
      .join('')
  if (k === 'grant')
    return list(grants, (id, [name]) =>
      row(name, s.grant === id ? 'Выбрано' : 'Вы предпочли другой путь'),
    )
  if (k === 'loan') return row('Два или пять лет', s.years === 2 ? '2 года' : '5 лет')
  if (k === 'orders')
    return row(
      'Один договор или несколько',
      s.orders === 'big' ? 'Один' : 'Несколько',
    )
  return note('Подтверждён внутренний бюджет.')
}
function path() {
  const stops = answers().map((answer, index) =>
    choice(
      'detail:' + (index + 1),
      index + 1 + '. ' + titleOf(index + 1),
      answer,
      detail === index + 1,
    ),
  )
  return (
    hero(
      'Выберите решение, чтобы посмотреть его последствия и закрытые возможности.',
    ) + grid(stops.join(''), 3)
  )
}
const signed = (v) => (v > 0 ? '+' : '−') + money(Math.abs(v))
const ledger = (flows, sorted) =>
  (sorted ? Object.entries(flows).sort((a, b) => b[1] - a[1]) : Object.entries(flows))
    .map(([n, v]) => `<div class="row ${v > 0 ? 'plus' : 'minus'}"><span>${n}</span><strong>${signed(v)}</strong></div>`)
    .join('')
/** Потери и упущенное в цифрах: считаются из тех же решений, что и остаток. */
function losses() {
  const list = []
  const total = m.pre.length + m.reports.length
  if (s.obstacle === 'teach' && !m.pure)
    list.push(['Практикум для студентов', '10% времени', 'цена согласия проректора по учебной работе'])
  if (m.stand) list.push(['Учебный стенд', money(m.stand), 'цена согласия проректора по учебной работе'])
  if (s.obstacle === 'wait' && !m.pure)
    list.push(['Ожидание ректората', '1 кв.', 'запуск сдвинулся, пока решали спор с проректором'])
  m.events
    .filter((e) => e.amount < 0)
    .forEach((e) => list.push([e.title, money(-e.amount), e.why]))
  if (!m.pure && m.lost > 0)
    list.push(['Недопоставки покупателю', money(m.lost), 'не хватает времени: ' + (m.volume - m.output) + ' балл. в месяц не сделано'])
  if (!m.pure && m.taken > 0)
    list.push(['Доля партнёров в прибыли', money(m.taken), 'эти деньги заработала установка, но лаборатория их не получила'])
  if (selected('loan'))
    list.push(['Переплата банку', money(m.debt * s.years * 4 - s.amount.loan), 'заём ' + money(s.amount.loan) + ', вернуть нужно ' + money(m.debt * s.years * 4)])
  if (!m.pure && m.first > 1)
    list.push(['Время без продаж', m.first - 1 + ' кв.', 'установка ещё не зарабатывала'])
  if (!m.pure && m.endScience < 40)
    list.push(['Опыты', 'не хватает ' + (40 - m.endScience) + '% времени', 'Павел не заканчивает серию, защита сдвигается'])
  if (m.pure)
    list.push(['Покупатель', 'потерян', 'новых заказов лаборатория не берёт'])
  if (m.transfer) list.push(['Права на технологию', 'проданы', 'отчислений с продаж больше не будет'])
  return { list, total }
}
function lossPanel() {
  const l = losses()
  return panel(
    'Чего это стоило',
    note((m.pure ? 'За весь путь с подготовкой' : 'За весь путь с подготовкой и запуском') + ' — ' + l.total + ' ' + quarterWord(l.total) + '.') +
    (l.list.length
      ? l.list.map(([n, v, why]) => `<div class="row minus"><span>${n}<small>${why}</small></span><strong>${v}</strong></div>`).join('')
      : note('Заметных потерь нет: поставки выполнены, долгов нет, опыты идут.')),
  )
}
function moneyPanel(flows, title, result, sorted = true) {
  return panel(title, ledger(flows, sorted) + `<div class="row total"><span>Осталось на счёте</span><strong>${money(result)}</strong></div>`)
}
const quarterWord = (n) => n % 100 >= 11 && n % 100 <= 14 ? 'кварталов'
  : n % 10 === 1 ? 'квартал' : [2, 3, 4].includes(n % 10) ? 'квартала' : 'кварталов'

function projectTimeline() {
  const balances = [...m.pre, ...m.reports.map((r) => r.bank)]
  const gap = balances.findIndex((v) => v < 0)
  return panel(
    'Календарь проекта',
    `<div class="milestones">${m.pure ? '<b>Без запуска</b>' : '<b>Запуск · кв. ' + m.launch + '</b>'}
      <b>Начало кризиса · кв. ${m.pre.length + 1}</b><b>Итог · кв. ${balances.length}</b></div>` +
    note('После начала кризиса прошло два года. В отчёте за эти 8 кварталов нумерация начинается заново.') +
    (gap < 0 ? note('На конец каждого квартала остаток был неотрицательным.')
      : btn('gap', 'Первый дефицит · кв. ' + (gap + 1) + ' · ' + money(balances[gap]), 'quiet')) +
    (m.burn > 0 && m.bank >= 0 && m.bank < m.burn
      ? note('Расходы на содержание в квартал — ' + money(m.burn) + '. Хватит ли запаса до следующего платежа?', true)
      : ''),
  )
}

// Сравнение использует ту же модель, что и игра. Выбор игрока не меняется.
function debrief() {
  const last = m.reports.at(-1)
  const fees = (id) => m.events.find((e) => e.id === id)?.amount || 0
  let body = row('Разовые поступления от лицензии или продажи прав', money(m.flows['Взнос за лицензию'] || m.flows['Продажа прав'] || 0)) +
    row(m.license ? 'Роялти за последний квартал' : 'Продажи газа за последний квартал', money(last.sales)) +
    row('Права на технологию', m.transfer ? 'У покупателя' : m.shared ? 'Общие с Аркадием' : 'У университета') +
    row('Время на опыты', m.endScience + '%')
  if (m.license || m.transfer) {
    body += '<h3>Лицензия и продажа прав</h3>' +
      note('Сравнение при том же плане развития, без дополнительных действий во время кризиса.') +
      ['license', 'transfer'].map((key) => {
        const alt = model({ ...s, growth: key, crisis: ['none'] })
        const royalties = sum(alt.reports.map((r) => r.sales))
        return row(growth[key][0] + '<small>' + (alt.license ? 'Право у университета' : 'Право у покупателя') + '</small>',
          money(alt.cash - alt.scale) + ' сразу, ' + money(royalties) + ' роялти за 8 кварталов. На опыты ' +
          alt.endScience + '%. Остаток ' + money(alt.bank))
      }).join('')
  }
  if (selected('grant')) {
    const research = m.grant - s.amount.grant
    const received = m.flows['Грант на исследования'] || 0
    body += '<h3>Целевые средства университета</h3>' +
      row('На установку', money(s.amount.grant)) +
      row('На исследования', money(research)) +
      row('Получено на исследования', money(received)) +
      row('Осталось получить на исследования', money(research - received)) +
      row('Накладные по внешним средствам', signed(fees('overheads'))) +
      (fees('report') ? row('Возврат отчёта', signed(fees('report'))) : '') +
      row('Остаток без поступлений на исследования', money(m.bank - received)) +
      note('Фонд требует отчёт по итогам каждого года. В учебной модели целевые поступления входят в общий остаток. Расходы на исследования отдельно не списываются.')
  }
  if (selected('inv') && s.funds.length === 1) {
    body += '<h3>Один инвестор, три ответа на кризис</h3>' +
      ['none', 'price', 'help'].map((key) => row(actions[key][0], money(model({ ...s, crisis: [key] }).bank))).join('') +
      note((m.rescue ? 'По заявке фонд перечислит 6 000 $ в третьем квартале.' : 'Вместо гранта доступен заём с восемью платежами по 840 $.') +
        ' Что помогло покрыть расходы? Какие обязательства остались?')
  }
  return panel('Доход, права и время на науку', body)
}
function results() {
  const cards = [
    [
      2,
      'Источники средств',
      [
        ...s.funds.filter((k) => k !== 'science').map((k) => funds[k][0]),
        m.run ? 'Продажи газа' : m.license ? 'Роялти' : 'Бюджет университета',
        m.transfer ? 'Разовая продажа прав' : '',
        s.crisis.includes('sell') ? 'Выкуп доли' : '',
        s.crisis.includes('research') ? 'Новая разработка' : '',
        s.plan.includes('next') || s.crisis.includes('help')
          ? 'Финансирование исследований'
          : '',
      ]
        .filter(Boolean)
        .join(' · '),
    ],
    [5, 'Известность', m.known ? 'Есть внешние контакты' : 'Внутри университета'],
    [
      4,
      'Время на исследования',
      m.endScience +
        '% · ' +
        (m.endScience >= 40 ? 'полная серия опытов' : 'опыты перенесены'),
    ],
    [
      7,
      'Резерв',
      money(m.bank) + (m.bank < 0 ? ' · дефицит' : ' через два года') + (m.tail ? ' · впереди платежи по займу ' + money(m.tail) : ''),
    ],
    [
      3,
      'Права и свобода',
      m.transfer
        ? 'Проданы партнёру'
        : (m.shared ? 'Общие права' : 'Права университета') +
          (m.exclusive ? ' · эксклюзивность' : ' · другие клиенты разрешены'),
    ],
    [
      4,
      'Команда',
      m.bank < 0
        ? 'Риск ухода сотрудников'
        : s.hire
          ? 'Два новых сотрудника'
          : 'Исходный состав',
    ],
    [6, 'Применение технологии', verdict(m, s).ending],
  ]
  return (
    hero('Сначала деньги: что пришло, что ушло и чего это стоило. Дальше оценка и ваши решения, каждую карточку можно открыть.', 'team') +
    grid(moneyPanel(m.flows, 'Откуда взялись деньги', m.bank) + lossPanel() + projectTimeline() + debrief(), 2) +
    (!m.pure && m.production && m.output < m.volume
      ? panel(
          'Что обещано и что выполнено',
          row('Обещано поставлять', m.volume + ' балл. в месяц') +
            row('Фактически', m.output + ' балл. в месяц') +
            row('Недопоставка', m.volume - m.output + ' балл. в месяц') +
            note(
              'Прибыль считается с фактического объёма, поэтому недопоставка уменьшает выручку. Поставлять больше можно было, отдав клиентам больше времени группы или наняв сотрудников. ' + (m.events.some((e) => e.id === 'short') ? 'Аркадий также удержал деньги за недопоставку.' : 'Отдельного удержания за недопоставку нет.'),
            ),
        )
      : '') +
    grid(verdictHtml(verdict(m, s))) +
    grid(
      cards.map(([step, n, d]) => choice('detail:' + step, n, d)).join(''),
      4,
    ) +
    `<div class="chips">${btn('refl:file', 'Скачать результат', 'quiet')}${btn('restart', 'Начать заново', 'quiet')}</div>`
  )
}
function history() {
  const talk = s.talk?.length
    ? s.talk[0] === 2
      ? 'вы отказали Аркадию, и предложения от него не было'
      : s.talk[2] === 1
        ? 'вы согласились на предложение Аркадия сразу'
        : 'вы взяли десять дней на обдумывание'
    : ''
  const a = answers()
  const mine = [
    talk && 'Разговор: ' + talk,
    'Деньги: ' + a[1],
    'Условия: ' + a[2],
    'Команда: ' + a[3],
    'Защита: ' + a[4],
    'Развитие: ' + a[5],
    (m.production ? 'Ответ конкуренту: ' : 'Сохранение исследований: ') + a[6],
    'Финал: ' + verdict(m, s).ending,
  ]
  const last = CASE_COUNT // после последней карточки идут вопросы
  const p = Math.min(last, s.hp || 0)
  const pager = `<p class="pagecount">${p < last ? `Сравнение ${p + 1} из ${last}` : 'Последний шаг: ваши выводы'}</p>`
  if (p === last) return pager + reflectionHtml(reflStatus)
  return (
    pager +
    (p === 0
      ? hero(
          'Так всё было на самом деле. Каждая карточка начинается с настоящего события из интервью, затем объясняет, что оно значит, и сравнивает его с вашим выбором. Оценок «верно» и «неверно» нет.',
          'team',
        )
      : '') +
    caseHtml(mine, p)
  )
}
function finale() {
  const v = verdict(m, s)
  return `<div class="cover desk"><div><span class="tag">Конец игры</span><h1>Вы прошли кейс</h1><p>Ваш финал: ${v.ending}. Если вы играете на занятии, скачайте результат и передайте его ведущему.</p><div class="chips">${btn('refl:file', 'Скачать результат', 'quiet')}${btn('allcases', 'Выйти к списку кейсов', 'primary')}${btn('signout', 'Выйти из игры', 'quiet')}${btn('restart', 'Пройти заново', 'quiet')}</div></div></div>`
}
const screens = [
  intro,
  diary,
  budget,
  contracts,
  schedule,
  develop,
  expand,
  crisis,
  epilogue,
  path,
  results,
  history,
  finale,
]
const devLink = () =>
  new URLSearchParams(location.search).has('dev')
    ? `<a href="${location.pathname.endsWith('/gas-v3/') || location.pathname.endsWith('/gas-v3/index.html') ? '../insulin.html' : './insulin.html'}">← Демо «Инсулин»</a>`
    : '<span></span>'
let sheet = 0
let pageCount = 1
const FACTKEY = { emp: 1, start: 1, frp: 1, istc: 1, deal: 1, know: 1, f217: 1, bayh: 1, fra: 1 }
function paginate(turn) {
  pageCount = 1
  const article = root.querySelector('article')
  const sections = [...article.children].filter(
    (el) => !el.matches('.hero, .inbox, .factline'),
  )
  if (![3, 9, 10].includes(s.page) || sections.length < 2) return
  const pages =
    s.page === 10
      ? [[sections[0]], sections.slice(1)]
      : sections.map((el) => [el])
  pageCount = pages.length
  const documents = sections.map((el) => el.dataset.document)
  const contracts = s.page === 3 && documents.every(Boolean)
  if (contracts) sheet = contractIndex(s.contractView, documents, s.amount)
  else sheet = s.reportSheets?.[s.page] ?? 0
  sheet = Math.max(0, Math.min(sheet + turn, pageCount - 1))
  if (contracts) s.contractView = { current: documents[sheet], documents, amounts: { ...s.amount } }
  else {
    s.reportSheets ??= {}
    s.reportSheets[s.page] = sheet
  }
  if (sheet || s.page === 9) article.classList.add('continued')
  if (s.page === 9 && sheet) pages[sheet][0].insertAdjacentHTML('afterbegin', '<h1 class="path-title">Ваш путь</h1>')
  const next = root.querySelector('footer [data-a="next"]')
  if (next && sheet < pageCount - 1) {
    next.innerHTML = (contracts ? 'К следующему договору' : 'К следующему листу') + icon('next')
    // На первом листе нельзя подписывать документы, но можно дойти до правки на другом листе.
    next.disabled = contracts && !sheet && !s.obstacle
  }
  sections.forEach((el) => {
    el.hidden = !pages[sheet].includes(el)
  })
  article.insertAdjacentHTML(
    'beforeend',
    '<nav class="paging">' +
      btn('sheet:-1', 'Предыдущий лист', 'quiet', sheet === 0) +
      `<span aria-live="polite">Лист ${sheet + 1} из ${pages.length}</span>` +
      btn(
        'sheet:1',
        'Следующий лист',
        'quiet',
        sheet === pages.length - 1,
      ) +
      '</nav>',
  )
}
/** Событие шага 2–7: сначала документы и вопросы, и только потом решение. */
const hasEvent = (i) => i >= 2 && i <= 7 && inbox(s, m, i).length > 0
const inEvent = (i) => hasEvent(i) && !(s.read || []).includes(i)
/** Карточка документа или ответа: лицо отправителя, если оно есть. */
const DOCKIND = {
  letter: ['Институт', 'Университет', 'Проректор', 'Проректор по учебной работе', 'Бухгалтерия', 'Дирекция института', 'Дирекция университета'],
  note: ['Лена', 'Павел', 'Книжка'],
  contract: ['Аркадий', 'Банк', 'Промышленный партнёр', 'Научный фонд', 'Сотрудник фонда', 'Заводы', 'Завод'],
}
const docKind = (from) => Object.keys(DOCKIND).find((k) => DOCKIND[k].includes(from)) || 'mail'
const docCard = ([from, subject, body], cls = '') => {
  const face = faceOf(from, 0, 'sm')
  return `<div class="doc ${cls} k-${docKind(from)}${face ? ' hasface' : ''}">${face}<div><b>${from}. ${subject}</b><p>${body}</p></div></div>`
}
function eventHtml(i) {
  const [title, text] = eventOf(s, m, i)
  const docs = inbox(s, m, i)
  const qs = ask(s, m, i)
  const asked = s.asked || []
  const nAsked = qs.filter((_, k) => asked.includes(i + '-' + k)).length
  return (
    hero(text, ({ 2: 'team', 3: 'desk', 4: 'factory', 5: 'lab', 6: 'klaus', 7: 'crisis' })[i] + ' scene', title) +
    panel(
      'Документы',
      docs
        .map((d) => docCard(d))
        .join(''),
      'inbox',
    ) +
    (qs.length
      ? panel(
          'Что можно уточнить · ' + nAsked + ' из ' + qs.length,
          qs
            .map(([who, q, a], k) =>
              asked.includes(i + '-' + k)
                ? docCard([who, q, a], 'answered')
                : `<button data-a="qa:${i}-${k}" class="choice"><span class="top"><b>${who}</b></span><span class="desc">${q}</span></button>`,
            )
            .join('') +
            note('Ответы записываются в Книжку. Решать можно и не уточняя.'),
          'asks',
        )
      : '') +
    (i === 2 && s.talk?.[0] !== 2
      ? panel(
          'Ваш ход: что ответить',
          pickLabel('Выберите один вариант') +
          [
            ['keep', 'Оставить всё как есть', 'Исследования продолжаются на базовом бюджете. Второй установки нет, новых заказов лаборатория не берёт.'],
            ['arkady', 'Принять предложение Аркадия', 'Обсудить условия и выбрать, откуда взять деньги на вторую установку. Аркадий остаётся одним из вариантов.'],
            ['own', 'Найти деньги самим', 'Использовать спрос, но без Аркадия: фонд, промышленный партнёр, банк, заводские заказы.'],
          ]
            .map(
              ([id, name, d]) =>
                `<button data-a="fork:${id}" class="choice${s.fork === id ? ' on' : ''}"><span class="top"><b>${name}</b></span><span class="desc">${d}</span></button>`,
            )
            .join(''),
          'fork',
        )
      : '') +
    factsLine(BY_PAGE[i] || [])
  )
}
/** Кнопки над решением: вернуться к документам и ссылки на факты. */
function withExtras(i, html) {
  const end = '</p></div></div>'
  if (i === 1 || !html.startsWith('<div class="hero')) return html
  const at = html.indexOf(end)
  if (at < 0) return html
  const back = hasEvent(i)
    ? `<p class="factline"><button data-a="docs" class="link">К документам и вопросам</button></p>`
    : ''
  return (
    html.slice(0, at + end.length) +
    back +
    factsLine(BY_PAGE[i] || []) +
    html.slice(at + end.length)
  )
}
function render(reset = false, turn = 0) {
  const active = document.activeElement
  const previous = active?.dataset
  const offset = root.querySelector('header')?.scrollLeft || 0
  const comparisonLeft = root.querySelector('.table-scroll')?.scrollLeft || 0
  const open = reset ? [] : [...root.querySelectorAll('details')].map((el) => el.open)
  if (reset && !turn) sheet = 0
  const scroll = root.querySelector('main')?.scrollTop || 0
  m = model(s)
  Object.assign(worldState(), {
    days0: s.rush ? 4 : 10,
    known:
      s.page > 1
        ? [true, true, true, true, true]
        : [
            s.talk?.length > 0 && s.talk[0] !== 2,
            s.done.includes('early'),
            s.done.includes('expo'),
            s.done.includes('uni'),
            s.done.includes('lena'),
          ],
  })
  const i = s.page
  const pending = s.visits.find((k) => !s.done.includes(k))
  const contractIssue = i === 3 && !inEvent(i) && !m.pure
    ? !s.obstacle ? 'Сначала выберите решение на листе с возражением проректора.'
      : m.co > m.wallet ? 'Для софинансирования не хватает ' + money(m.co - m.wallet) + '. Измените программу на листе гранта.'
        : selected('inv') && (!s.amount.inv || m.total < 6000 || m.total > 7200)
          ? 'Проверьте сумму на листе инвестора. Общая сумма должна быть от 6 000 до 7 200 $.'
          : ''
    : ''
  const disabled =
    !inEvent(i) &&
    ((i === 2 &&
      !m.pure &&
      (m.total < 6000 ||
        m.total > 7200 ||
        s.funds.some((k) => !s.amount[k] || s.amount[k] > funds[k][2]))) ||
    !!contractIssue ||
    (i === 7 && !s.crisis.length) ||
    (i === 1 && !s.visits.length && s.talk?.[0] !== 2) ||
    (i === 2 && s.talk?.[0] !== 2 && !s.fork))
  const next = [
    'К подготовке',
    !s.visits.length
      ? s.talk?.[0] === 2
        ? 'К плану на год'
        : 'Выберите встречи'
      : pending
        ? s.done.length
          ? 'Следующая встреча'
          : 'Начать встречи'
        : 'К деньгам',
    'Дальше',
    m.pure
      ? 'К расписанию'
      : s.terms.length
        ? 'Подтвердить условия'
        : 'Принять исходные условия',
    'Дальше',
    'Дальше',
    'Подтвердить решение',
    'Подтвердить ответ',
    'Посмотреть свой путь',
    'К итогам лаборатории',
    'Сравнить с реальной историей',
    (s.hp || 0) >= CASE_COUNT ? 'Завершить игру' : (s.hp || 0) === CASE_COUNT - 1 ? 'К вашим выводам' : 'Дальше',
    '',
  ][i]
  const why =
    i === 2 && !m.pure && !inEvent(i)
      ? s.funds.some((k) => s.invalidCash?.[k] != null)
        ? cashError
      : m.total < 6000
        ? 'Не хватает ' + money(6000 - m.total) + ' до сметы 6 000 $.'
        : m.total > 7200
          ? 'Сумма больше 7 200 $: источники дают деньги под смету с запасом не больше 20%.'
          : s.funds.some((k) => !s.amount[k])
            ? 'Введите сумму для каждого выбранного источника или снимите выбор.'
            : s.funds.some((k) => s.amount[k] > funds[k][2])
              ? 'У одного из источников сумма выше его лимита.'
              : ''
      : ''
  const forkNeeded = i === 2 && inEvent(i) && s.talk?.[0] !== 2 && !s.fork
  const nextLabel = forkNeeded ? 'Выберите, что делать' : inEvent(i) ? 'К решению' : next
  root.innerHTML = `<header><strong>Архитектура финансирования</strong>${i >= 1 && i <= 7 ? worldTabs(i === 1) : '<span>Кейс 01 · Особо чистый газ</span>'}<div class="progress">${i > 0 && i < 8 ? 'Акт ' + (i < 5 ? 'I' : i < 7 ? 'II' : 'III') + ' · шаг ' : i > 7 ? 'Итоги' : 'Вступление'}${i > 0 && i < 8 ? bars(i, 7) + i + ' / 7' : ''}</div>${i >= 1 && i <= 7 ? '' : btn('worldopen', 'Мир', 'book')}${btn('allcases', 'Все кейсы', 'book')}${btn('help', 'Как играть', 'book')}${btn('facts', 'Факты', 'book')}${btn('book', icon('book') + ' Книжка', 'book')}${playerChip()}</header>
 <main class="${i === 1 ? 'planning' : ''}"><article>${i === 9 ? actSummary(3) : ''}${inEvent(i) ? eventHtml(i) : withExtras(i, screens[i]())}</article></main>
 <footer>${i ? btn('back', icon('back') + (i === 10 ? 'К карте пути' : i === 12 ? 'К выводам' : 'Назад'), 'quiet') : devLink()}
 ${i === 1 ? btn('agenda', 'Ежедневник · ' + m.days + ' дн. · ' + money(m.wallet), 'quiet') : ''}<small role="status">${why || resetNotice || (i > 0 && i < 8 ? 'Суммы и условия учебные' : '')}</small>
 ${i === 0 || i === 12 ? '' : btn('next', nextLabel + icon('next'), 'primary', disabled || forkNeeded)}</footer>`
  progress({
    step: s.page,
    stepName: titles[s.page],
    balance: s.page >= 8 ? m.bank : s.page >= 6 ? m.cash : s.page >= 4 ? m.pre.at(-1) : m.wallet,
    decisions: s.page > 1 ? answers().slice(0, Math.min(s.page - 1, 7)) : [],
    events: m.events.filter((e) => (e.act === 1 && s.page >= 5) || (e.act === 2 && s.page >= 7) || s.page >= 8).map((e) => e.title),
  })
  paginate(turn)
  if (contractIssue && (sheet || s.obstacle)) {
    const nav = root.querySelector('.paging')
    nav?.insertAdjacentHTML('beforebegin', '<p class="note warn" role="alert">' + contractIssue + '</p>')
  }
  for (const input of root.querySelectorAll('[data-cash]')) {
    const k = input.dataset.cash
    input.value = s.invalidCash?.[k] ?? s.amount[k] ?? ''
  }
  root.querySelectorAll('details').forEach((el, i) => { if (open[i]) el.open = true })
  root.querySelector('header').scrollLeft = offset
  const comparison = root.querySelector('.table-scroll')
  if (comparison) comparison.scrollLeft = comparisonLeft
  root.querySelector('main').scrollTop = reset ? 0 : scroll
  if (!modal.open) {
    const id = previous?.a || previous?.w
    const action = id && [...root.querySelectorAll('[data-a], [data-w]')].find(
      (el) => (el.dataset.a || el.dataset.w) === id && !el.disabled && el.getClientRects().length,
    )
    if (!reset && action) {
      action.focus({ preventScroll: true })
      if (action.matches(':focus-visible')) action.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    } else if (!previous?.cash || reset) {
      const title = [...root.querySelectorAll('h1, .step, .pagecount, h2')].find(
        (el) => el.getClientRects().length,
      ) || root.querySelector('main')
      title.tabIndex = -1
      title.focus({ preventScroll: true })
    }
  }
  try {
    localStorage.setItem(key, JSON.stringify(s))
  } catch {
    root.querySelector('footer small').textContent =
      'Браузер не сохраняет прогресс'
  }
}
function show(title, body) {
  clearTimeout(meetingTimer)
  const wasOpen = modal.open
  const previousView = ['.agenda', '.say', '.world'].find((s) => modal.querySelector(s))
  const last = modal.scrollTop
  const active = document.activeElement?.dataset
  modal.classList.remove('wide')
  modal.setAttribute('aria-label', String(title).replace(/<[^>]+>/g, ''))
  modal.innerHTML = `<div class="top"><h2>${title}</h2>${btn('close', 'Закрыть', 'link')}</div>${body}`
  if (!modal.open) modal.showModal()
  const same = wasOpen && previousView && modal.querySelector(previousView)
  const target = same && [...modal.querySelectorAll('button')].find(
    (el) => (active?.a && el.dataset.a === active.a) || (active?.w && el.dataset.w === active.w),
  )
  modal.scrollTop = same ? last : 0
  if (target) target.focus({ preventScroll: true })
  else if (wasOpen) {
    const next = modal.querySelector('.recorded, .wcard h3') || [...modal.querySelectorAll('.say')].at(-1) || modal.querySelector('h2')
    next.tabIndex = -1
    next.focus({ preventScroll: true })
    if (same) next.scrollIntoView({ block: 'nearest' })
  }
}
function go(i) {
  resetNotice = ''
  if (i === 8 && s.page === 7) {
    s.reportSheets = {}
    m = model(s)
    send(
      packet('final', {
        s,
        v: verdict(m, s),
        decisions: answers(),
        reflection: loadReflection(),
      }),
    )
    try {
      localStorage.setItem(
        key + '.finished',
        JSON.stringify({ ...s, page: 10 }),
      )
    } catch {}
  }
  if (i === 1)
    Object.assign(worldState(), {
      tab: 'map',
      place: null,
      view: { x: 0, y: 0, z: 1 },
    })
  if (i === 11 && s.page === 10) s.hp = 0
  s.page = i
  modal.close()
  render(true)
}
function toggle(group, k) {
  const arr = s[group]
  if (arr.includes(k)) arr.splice(arr.indexOf(k), 1)
  else arr.push(k)
}
function click(action) {
  const [op, k] = action.split(':')
  const inAgenda =
    op === 'visits' && modal.open && !!modal.querySelector('.agenda')
  if (op === 'task' && needs[k] && !s.done.includes(needs[k][0])) {
    const first = needs[k][0]
    return show('Сначала другая встреча', note(needs[k][1]) +
      btn('task:' + first, visits[first][0], 'primary'))
  }
  if (op === 'qa') {
    s.asked = s.asked || []
    if (!s.asked.includes(k)) s.asked.push(k)
    const index = +k.split('-')[1]
    render()
    const reply = root.querySelector('.asks')?.children[index + 1]
    if (reply) {
      reply.tabIndex = -1
      reply.focus({ preventScroll: true })
      reply.scrollIntoView({ block: 'nearest' })
    }
    return
  }
  if (op === 'medone') {
    s.meDone = true
    return render(true)
  }
  if (op === 'pickopt') {
    s.pick = s.pick || {}
    s.pick[task] = +k
    invalidate()
    return meeting(task)
  }
  if (op === 'guess') {
    s.guess = s.guess || []
    if (s.guess.includes(k)) s.guess = s.guess.filter((x) => x !== k)
    else if (s.guess.length < 4) s.guess.push(k)
    return render()
  }
  if (op === 'guessdone') {
    s.guessed = true
    return render(true)
  }
  if (op === 'view') {
    s.meetingsList = k === 'list'
    worldState().place = null
    resetView()
    return render()
  }
  if (op === 'prep') {
    s.hidePrep = !s.hidePrep
    return render()
  }
  if (op === 'docs') {
    s.read = (s.read || []).filter((p) => p !== s.page)
    return render(true)
  }
  if (op === 'next' && inEvent(s.page)) {
    s.read = [...(s.read || []), s.page]
    return render(true)
  }
  if (op === 'next' && sheet + 1 < pageCount) return render(true, 1)
  if (op === 'sheet') return render(true, Number(k))
  if (op === 'book')
    return show(
      'Книжка',
      book() +
        mailbox() +
        (new URLSearchParams(location.search).has('dev')
          ? btn('restore', 'Открыть последний завершённый путь', 'link')
          : '') +
        (s.page > 1
          ? answers()
              .slice(1, Math.min(s.page - 1, 7))
              .map((a, i) => row(titleOf(i + 2), a))
              .join('')
          : ''),
    )
  if (op === 'close') return modal.close()
  if (op === 'help') return show(E.help.title, helpBody())
  if (op === 'worldopen') return show('Мир игры', worldHtml())
  if (op === 'facts')
    return show('Факты о финансировании', factsBody(s.page, FACTKEY[k] ? k : ''))
  if (op === 'signout') return show(E.player.outTitle, signOutBody())
  if (op === 'refl') return reflect(k)
  if (op === 'ledger')
    return show(
      'До плана развития',
      note(
        'Остаток кошелька за вычетом софинансирования. Смета установки оплачивается отдельно. ' +
          (m.pure
            ? 'Внешних продаж нет.'
            : 'Первые продажи в кв. ' + m.first + '.'),
      ) + m.pre.map((v, i) => row('Квартал ' + (i + 1), money(v))).join(''),
    )
  if (op === 'estimate')
    return show(
      'Смета',
      costs.map(([n, v]) => row(n, money(v))).join('') +
        row('Всего', '6 000 $'),
    )
  if (op === 'gap') {
    const pre = m.pre.findIndex((b) => b < 0)
    const r = m.reports.find((q) => q.bank < 0)
    return show('Первый дефицит', pre >= 0
      ? row('Квартал проекта', pre + 1) + row('Остаток', money(m.pre[pre])) + note('До кризиса. Сверьте сроки запуска и первых поступлений с расходами.')
      : row('Квартал проекта', m.pre.length + r.q) + row('Квартал после кризиса', r.q) +
        row('Доход', money(r.income)) + row('Расход', money(r.expenses)) + row('Остаток', money(r.bank)))
  }
  if (op === 'reports') return show('Квартальные отчёты', reports())
  if (op === 'restart')
    return show(
      'Начать заново?',
      note('Текущий результат будет удалён.') +
        btn('reset', 'Да, начать заново', 'primary'),
    )
  if (op === 'reset') {
    try {
      localStorage.removeItem(key + '.finished')
    } catch {}
    clearReflection()
    reflStatus = ''
    s = initial()
    detail = 1
    return go(0)
  }
  if (op === 'restore') {
    try {
      const saved = JSON.parse(localStorage.getItem(key + '.finished'))
      if (saved) {
        s = saved
        return go(10)
      }
    } catch {}
    return show(
      'Нет сохранения',
      note('Завершите прохождение в этом браузере.'),
    )
  }
  if (op === 'detail') {
    detail = Number(k)
    if (s.page === 9) {
      for (const b of root.querySelectorAll('[data-a^="detail:"]')) {
        const on = b.dataset.a === action
        b.classList.toggle('on', on)
        b.setAttribute('aria-pressed', String(on))
        b.querySelector('i').textContent = on ? '✓' : ''
      }
    }
    show(
      titleOf(detail),
      note(answers()[detail - 1]) +
        note(effects()[detail - 1]) +
        alternatives(detail),
    )
    return
  }
  if (op === 'page') return go(Number(k))
  if (op === 'back' && s.page === 3 && selected('inv') && s.amount.inv > 6000) {
    s.amount.inv = 6000
    resetNotice = 'Сумма Аркадия возвращена к 6 000 $: на шаге 2 больше нельзя.'
    invalidate()
  }
  if (op === 'back' && s.page === 11 && s.hp > 0) {
    s.hp -= 1
    return render(true)
  }
  if (op === 'back') return go(s.page - 1)
  if (op === 'allcases') return gate(root, () => render(true), { force: true })
  if (op === 'agenda') return show('Ежедневник', dailyList())
  if (op === 'next') {
    if (s.page === 4 || s.page === 6) {
      const first = s.page === 4
      show(
        first ? 'Прошёл первый год' : 'Второй этап пройден',
        note(
          first
            ? m.pure
              ? 'Группа продолжала опыты на базовом бюджете. Исходя из этого решите, во что вложить деньги дальше.'
              : (m.launch > 4
                  ? 'Первые ' + (m.first - 1) + ' кв. ушли на ожидание запуска, продажи начались в квартале ' + m.first + '. '
                  : 'Установка отработала первый год. ') + 'Исходя из этого решите, во что вложить деньги дальше.'
            : 'Условия вокруг лаборатории меняются. Вот с чем вы подходите к следующему решению.',
        ) +
          actSummary(first ? 1 : 2) +
          btn('page:' + (s.page + 1), 'Дальше', 'primary'),
      )
      modal.classList.add('wide')
      return
    }
    if (
      s.page === 3 &&
      selected('industry') &&
      selected('inv') &&
      (!s.terms.includes('open') || !s.terms.includes('free'))
    )
      return show(
        'Договоры противоречат друг другу',
        note(
          'Чтобы работать с обоими партнёрами, исключите эксклюзивность в каждом из двух договоров.',
        ),
      )
    if (s.page === 1) {
      const pending = s.visits.find((k) => !s.done.includes(k))
      if (pending) return click('task:' + pending)
      if (s.talk?.[0] === 2) {
        s.fork = 'keep'
        s.lines = [0, 1, 2, 3]
        s.funds = ['science']
        s.amount = { science: 0 }
      }
    }
    if (s.page === 7 && s.crisis.includes('none'))
      return show(
        'Оставить всё как есть?',
        note('Лаборатория встретит кризис с текущими договорами и резервом.') +
          btn('page:8', 'Подтвердить', 'primary'),
      )
    if (s.page === 11 && (s.hp || 0) < CASE_COUNT) {
      s.hp = (s.hp || 0) + 1
      return render(true)
    }
    return go(s.page + 1)
  }
  if (op === 'visits') {
    if (
      s.done.includes(k) ||
      (!s.visits.includes(k) && locks(s, 'visits', k).length)
    )
      return
    if (!inAgenda) {
      modal.close()
      worldState().place = null
      worldState().view = { x: 0, y: 0, z: 1 }
    }
  }
  // Повторный выбор того же варианта после возврата не отменяет последующие решения.
  if (['obstacle', 'work', 'years', 'growth', 'grant', 'orders'].includes(op) && String(s[op]) === k) return
  if (op === 'obstacle') {
    s.obstacle = k
    invalidate()
    return render()
  }
  if (op === 'fork') {
    if (k === s.fork) {
      s.read = [...new Set([...(s.read || []), 2])]
      return render(true)
    }
    invalidate()
    s.fork = k
    if (k === 'keep') {
      s.lines = [0, 1, 2, 3]
      s.funds = ['science']
      s.amount = { science: 0 }
      s.terms = []
      s.hire = false
      s.delay = false
      s.invalidCash = {}
    } else {
      if (s.funds.includes('science')) {
        s.funds = []
        s.amount = {}
      }
      if (k === 'own' && s.funds.includes('inv')) {
        s.funds = s.funds.filter((x) => x !== 'inv')
        delete s.amount.inv
        if (s.invalidCash) delete s.invalidCash.inv
        s.terms = s.terms.filter((id) => !terms.inv?.some(([x]) => id === x))
      }
    }
    s.read = [...new Set([...(s.read || []).filter((p) => p <= 2), 2])]
    return render(true)
  }
  if (op === 'task') {
    sequence = []
    error = ''
    return meeting(k)
  }
  if (op === 'resume') return meeting(task)
  if (op === 'ask') {
    if (!sequence.includes(+k)) sequence.push(+k)
    return meeting(task)
  }
  if (op === 'note') {
    const from = modal.querySelector('[data-a="note"]')
    const text = (MEET[task].pick && s.pick?.[task] != null ? MEET[task].pick.opts[s.pick[task]][2] : MEET[task].result).replace(/^Записано:\s*/, '')
    if (!s.done.includes(task)) s.done.push(task)
    render()
    meeting(task)
    justNoted = true
    flyToBook(from, text.slice(0, 80))
    meetingTimer = setTimeout(() => modal.open && modal.close(), 1000)
    return
  }
  if (op === 'line') {
    if (!s.lines.includes(+k)) s.lines.push(+k)
    return render(s.lines.length === 4)
  }
  if (op === 'talk') {
    s.talk = [...(s.talk || []), +k]
    s.rush = rushed(s)
  }
  if (op === 'tin') s.tin = true
  if (op === 'retalk') {
    invalidate()
    s = { ...initial(), tin: true, meDone: true }
  }
  if (op === 'funds') {
    toggle(op, k)
    if (selected(k)) {
      const left = Math.max(0, 6000 - m.total)
      if (left > 0 || !s.funds.some((x) => x !== k && s.amount[x] > 0))
        s.amount[k] = Math.min(funds[k][2], left)
      else {
        // смета уже закрыта первым источником: делим её пополам
        const give = Math.min(funds[k][2], 3000)
        s.amount[k] = give
        const other = s.funds.find((x) => x !== k)
        s.amount[other] = Math.max(0, Math.min(s.amount[other], 6000 - give))
      }
    } else {
      delete s.amount[k]
      if (s.invalidCash) delete s.invalidCash[k]
      s.terms = s.terms.filter((id) => !terms[k]?.some(([x]) => id === x))
      if (k === 'loan') s.delay = false
    }
    if (selected('science')) s.hire = false
  }
  if (['visits', 'terms', 'plan', 'crisis'].includes(op)) toggle(op, k)
  if (op === 'plan' && !s.plan.includes('patent'))
    s.plan = s.plan.filter((x) => x !== 'abroad')
  if (op === 'visits')
    for (const [id, [need]] of entries(needs))
      if (!s.visits.includes(need) && s.visits.includes(id) && !s.done.includes(id))
        s.visits.splice(s.visits.indexOf(id), 1)
  if (op === 'plan' && !s.plan.includes('talk'))
    s.plan = s.plan.filter((x) => x !== 'next')
  if (op === 'visits' && !s.visits.includes('expo') && selected('industry'))
    return click('funds:industry')
  if (['hire', 'delay'].includes(op)) s[op] = !s[op]
  if (['work', 'years'].includes(op)) s[op] = +k
  if (['grant', 'orders', 'growth'].includes(op)) s[op] = k
  if (
    [
      'funds',
      'visits',
      'plan',
      'terms',
      'grant',
      'orders',
      'work',
      'years',
      'growth',
      'delay',
      'hire',
    ].includes(op)
  )
    invalidate()
  if (op === 'visits') {
    const mm = model(s)
    resetNotice = s.visits.includes(k)
      ? 'Встреча «' + visits[k][0] + '» в ежедневнике: −' + visits[k][1] + ' дн., −' + money(visits[k][2]) + '. Осталось ' + mm.days + ' дн. и ' + money(mm.wallet) + '. Начните встречу кнопкой внизу экрана. Пока она не началась, запись можно отменить.'
      : 'Встреча «' + visits[k][0] + '» снята, дни и деньги вернулись: ' + mm.days + ' дн. и ' + money(mm.wallet) + '.'
  }
  render(['talk', 'tin', 'retalk'].includes(op))
  if (inAgenda) show('Ежедневник', dailyList())
  if (op === 'visits' && !inAgenda) {
    const place = Object.keys(visitByPlace).find((id) => visitByPlace[id] === k)
    root
      .querySelector('[data-w="place:' + place + '"]')
      ?.focus({ preventScroll: true })
  }
}
async function reflect(k) {
  if (
    s.page !== 10 &&
    s.page !== 12 &&
    !Object.values(loadReflection()).some((value) => value.trim())
  ) {
    reflStatus = 'Напишите хотя бы один ответ.'
    return render()
  }
  m = model(s)
  const p = packet('reflection', {
    s,
    v: verdict(m, s),
    decisions: answers(),
    reflection: loadReflection(),
  })
  if (k === 'file') {
    download(p)
    reflStatus = 'Файл сохранён. Передайте его ведущему.'
    if (s.page === 10 || s.page === 12) resetNotice = reflStatus
  } else {
    const r = await send(p)
    reflStatus =
      r === 'sent'
        ? 'Запрос отправлен. Ведущий может проверить получение в таблице.'
        : r === 'queued'
          ? 'Нет связи. Ответы сохранены и уйдут при следующем запуске игры.'
          : 'Ответы сохранены в этом браузере. Чтобы передать их ведущему, скачайте файл.'
  }
  render()
}
let resetNotice = ''
function invalidate() {
  if (
    (s.page < 5 && s.plan.length) ||
    (s.page < 6 && s.growth !== 'stay') ||
    (s.page < 7 && s.crisis.length)
  ) {
    const affected = []
    if (s.page < 5 && s.plan.length) affected.push('план развития')
    if (s.page < 6 && s.growth !== 'stay') affected.push('расширение')
    if (s.crisis.length) affected.push('ответ на кризис')
    resetNotice =
      'Из-за изменения ' +
      (s.page ? 'шага ' + s.page : 'ответов во вступлении') +
      ' сброшены решения: ' +
      affected.join(', ')
  }
  s.read = (s.read || []).filter((p) => p <= s.page)
  // После смены источника под тем же номером может оказаться другой вопрос.
  s.asked = (s.asked || []).filter((key) => Number(key.split('-')[0]) <= s.page)
  if (s.page < 5) s.plan = []
  if (s.page < 6) s.growth = 'stay'
  if (s.page < 7) s.crisis = []
}
document.addEventListener('click', (e) => {
  const button = e.target.closest('button[data-a]')
  if (button && !button.disabled) click(button.dataset.a)
})
root.addEventListener('input', (e) => {
  if (e.target.dataset.r) return saveField(e.target.dataset.r, e.target.value)
  const k = e.target.dataset.cash
  if (!k) return
  const { value, selectionStart, selectionEnd } = e.target
  const amount = parseDollars(value)
  s.invalidCash ??= {}
  if (amount === null) s.invalidCash[k] = value
  else delete s.invalidCash[k]
  if (s.amount[k] !== (amount ?? 0)) {
    s.amount[k] = amount ?? 0
    if (s.page === 3 && s.contractView?.amounts) s.contractView.amounts[k] = s.amount[k]
    invalidate()
  }
  render()
  const field = root.querySelector('[data-cash="' + k + '"]')
  field.value = value
  field.focus({ preventScroll: true })
  field.setSelectionRange(selectionStart, selectionEnd)
})
document.addEventListener('click', (e) => {
  if (
    !modal.open &&
    root.querySelector('article') &&
    e.target.closest('[data-w]')
  ) {
    const pin = e.target.closest('.pin')
    if (worldClick(e)) {
      if (s.page === 1 && e.target.closest('[data-w="tab:map"]')) s.meetingsList = false
      if (s.page !== 1) {
        show('Мир игры', worldHtml())
        return focusPerson(e, modal)
      }
      render()
      if (e.target.closest('[data-w^="tab:"]')) root.querySelector('main').scrollTop = 0
      focusPerson(e, root)
      if (pin)
        (
          root.querySelector('.wcard [data-a]') ||
          root.querySelector('.wcard .wclose')
        )?.focus({ preventScroll: !matchMedia('(max-width: 800px)').matches })
      return
    }
  }
  if (modal.open && modal.querySelector('.world') && worldClick(e)) {
    show('Мир игры', worldHtml())
    if (e.target.closest('[data-w^="tab:"]')) modal.scrollTop = 0
    return focusPerson(e, modal)
  }
  const b = e.target.closest('button[data-e]')
  if (!b) return
  if (b.dataset.e === 'signout')
    signOut([key, key + '.finished', 'afg.reflection'])
  if (b.dataset.e === 'close') modal.close()
  if (b.dataset.e === 'again') {
    modal.close()
    gate(root, () => render(true), { force: true })
  }
})
root.addEventListener('dragstart', (e) =>
  e.dataTransfer.setData('text/plain', e.target.dataset.a),
)
root.addEventListener('dragover', (e) => {
  if (e.target.closest('[data-drop]')) e.preventDefault()
})
root.addEventListener('drop', (e) => {
  e.preventDefault()
  const target = e.target.closest('[data-drop]')
  if (
    target &&
    e.dataTransfer.getData('text/plain') === 'line:' + target.dataset.drop
  )
    click('line:' + target.dataset.drop)
})
watchScroll(root, modal)
flush()
gate(root, () => render())
