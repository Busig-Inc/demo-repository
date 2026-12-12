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
} from './model.js'
import { E } from './entry.texts.js'
import { meetingBody, lead } from './scenes.js'
import { talkHtml, talkDone, rushed } from './prologue.js'
import { gate, playerChip, helpBody, signOutBody, signOut } from './entry.js'
import { factsBody } from './facts.js'
import { verdict, verdictHtml } from './verdict.js'
import { reflectionHtml, saveField, loadReflection, clearReflection } from './reflection.js'
import { packet, send, flush, download } from './sync.js'
const root = document.querySelector('#game'),
  modal = document.querySelector('dialog')
const key = 'afg.gas.v3'
let reflStatus = ''
let s = initial(),
  m,
  task = '',
  sequence = [],
  error = '',
  detail = 1
try {
  const data = JSON.parse(localStorage.getItem(key))
  if (data?.page >= 0) s = data
} catch {}
const titles = [
  'Особо чистый газ',
  'Что узнать до сделки?',
  'Соберите стратегию финансирования',
  'На каких условиях брать деньги?',
  'Как разделить время команды?',
  'Что укрепит лабораторию?',
  'Как расширяться?',
  'Как ответить конкуренту?',
  'Два года спустя',
  'Ваш путь',
  'Итоги лаборатории',
  'Сравнение с историей',
  'Кейс 02',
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
const hero = (desc, art = 'plate', title = titles[s.page]) =>
  `<div class="hero ${art}"><div><h1>${title}</h1><p>${lead(s, s.page) ? `<b class="lead">${lead(s, s.page)}</b>` : ''}${desc}</p></div></div>`
const choice = (action, title, desc, on = false, reasons = [], pic = '') =>
  `<button data-a="${action}" aria-pressed="${on}" class="choice ${on ? 'on' : ''}" ${reasons.length ? 'disabled' : ''}><span class="top">${pic ? icon(pic) : ''}<b>${title}</b><i>${on ? '✓' : reasons.length ? icon('lock') : ''}</i></span>${desc ? `<span class="desc">${desc}</span>` : ''}${reasons.length ? `<small>${reasons.map((r) => r[1]).join(' · ')}</small>` : ''}</button>`
const option = (group, k, title, desc, pic = '') => {
  const on = Array.isArray(s[group]) ? s[group].includes(k) : s[group] === k
  return choice(
    group + ':' + k,
    title,
    desc,
    on,
    on ? [] : locks(s, group, k),
    pic,
  )
}
const selected = (k) => s.funds.includes(k)
const book = () =>
  s.done.map((k) => row(visits[k][0], visits[k][5])).join('') ||
  note('Здесь появятся записи после встреч.')
function intro() {
  return talkHtml(s, new URLSearchParams(location.search).has('dev'))
}
function diary() {
  const used = (s.rush ? 4 : 10) - m.days
  return (
    hero(
      'Распланируйте дни до переговоров. Нажмите на дело, чтобы занять время. Снять его можно до начала встречи.',
      'team',
    ) +
    split(
      panel(
        'Ежедневник · свободно ' + m.days + ' дн.',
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
              .join('') || 'Выберите дела ниже'
          }</div>`,
      ),
      panel('Кошелёк', row('Осталось', money(m.wallet))),
    ) +
    grid(
      list(visits, (k, [name, d, c]) =>
        s.done.includes(k)
          ? choice('task:' + k, name, 'Записано в книжку', true)
          : option(
              'visits',
              k,
              name,
              d + ' дн. · ' + (c ? money(c) : 'Без затрат'),
            ),
      ),
      4,
    )
  )
}
function meeting(k) {
  task = k
  const [name, , , , , result] = visits[k]
  show(name, meetingBody(k, sequence, s.done.includes(k), result, btn, note))
}
function budget() {
  const spent = sum(s.lines.map((i) => costs[i][1]))
  if (s.lines.length < 4)
    return (
      hero(
        'Соберите смету второй установки. Перенесите расходы к соответствующим этапам или выберите их щелчком.',
      ) +
      split(
        grid(
          costs
            .map(
              ([name, v], i) =>
                `<div data-drop="${i}" class="panel"><h2>${name}</h2>${['Закупка колонны и приборов', 'Подготовка помещения', 'Проверка первой партии', 'Повторная очистка'][i]}${row('Сумма', s.lines.includes(i) ? money(v) : '—')}</div>`,
            )
            .join(''),
        ) +
          `<div class="chips">${[2, 0, 3, 1]
            .filter((i) => !s.lines.includes(i))
            .map(
              (i) =>
                `<button draggable="true" data-a="line:${i}" class="quiet">${costs[i][0]} · ${money(costs[i][1])}</button>`,
            )
            .join('')}</div>`,
        panel(
          'Ваша смета',
          row('Итого', money(spent)) + bars(s.lines.length, 4),
        ),
      )
    )
  const plan = s.funds
    .map((k) =>
      funds[k][2]
        ? `<label>${funds[k][0]}<input type="number" step="1" min="1" max="${funds[k][2]}" data-cash="${k}" value="${s.amount[k] || ''}"></label>`
        : note('Нового источника для развития нет.'),
    )
    .join('')
  return (
    hero(
      'На вторую установку нужно 6 000 $. Выберите один или два источника и распределите сумму.',
      'lab',
    ) +
    split(
      grid(
        list(funds, (k, [name, d, max]) =>
          option(
            'funds',
            k,
            name,
            d + (max ? `<span class="limit">До ${money(max)}</span>` : ''),
            k,
          ),
        ),
        3,
      ),
      panel(
        'Ваш план',
        plan +
          row('Итого', money(m.total)) +
          (!m.pure
            ? note(
                m.total === 6000
                  ? 'Смета закрыта'
                  : (m.total > 6000 ? 'Сверх сметы ' : 'Не хватает ') +
                      money(Math.abs(6000 - m.total)),
                m.total !== 6000,
              )
            : '') +
          s.funds
            .filter((k) => s.amount[k] > funds[k][2])
            .map((k) =>
              note(funds[k][0] + ': максимум ' + money(funds[k][2]), true),
            )
            .join('') +
          btn('estimate', 'Открыть смету', 'link'),
      ) +
        (!m.pure && s.funds.length
          ? panel('Календарь платежей', timeline())
          : ''),
    )
  )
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
            (!s.visits.includes('uni') ? ' · квартал на документы' : '')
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
        'Ваши условия · ' + count + ' из 2',
        terms[k]
          .map(([id, y]) =>
            choice(
              'terms:' + id,
              y,
              '',
              s.terms.includes(id),
              count >= 2 && !s.terms.includes(id)
                ? [[3, 'Снимите одну правку']]
                : [],
            ),
          )
          .join(''),
      ) +
      panel(
        k === 'inv' ? 'Ответ Аркадия' : 'Ответ партнёра',
        (k === 'inv'
          ? `<label>Сумма Аркадия, $<input type="number" min="1" max="8000" data-cash="inv" value="${s.amount.inv || ''}"></label>` +
            (m.total < 6000
              ? note('Не хватает ' + money(6000 - m.total), true)
              : s.amount.inv > 8000
                ? note('Лимит Аркадия — 8 000 $.', true)
                : s.amount.inv > 6000
                  ? note(
                      'Свыше 6 000 $ Аркадий забирает ещё ' + (s.talk?.[1] === 1 ? 15 : 10) + ' процентных пунктов прибыли.',
                    )
                  : '')
          : row('Сумма', money(s.amount[k]))) +
          terms[k]
            .map(([id, y, n]) =>
              row(
                s.terms.includes(id) ? 'Принято' : 'Уступка',
                s.terms.includes(id) ? y : n,
              ),
            )
            .join('') +
          (k === 'inv'
            ? note(
                'Ваша доля прибыли — ' +
                  Math.round(m.share * 100) +
                  '%. ' +
                  (s.rush && s.amount.inv !== 6000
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
      list(grants, (id, [name, total, d]) =>
        choice('grant:' + id, name, money(total) + ' · ' + d, s.grant === id),
      ) +
        row('На установку', money(s.amount.grant)) +
        row('На исследования', money(m.grant - s.amount.grant)) +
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
        row('Каждый квартал', money(m.debt)) +
        row('Всего к возврату', money(m.debt * s.years * 4)) +
        btn(
          'delay',
          'Продажи ' +
            (s.delay ? 'с задержкой на квартал' : 'сразу после запуска'),
          'quiet',
        ) +
        note(
          'Первые продажи в кв. ' + m.first + '. График возврата сохраняется.',
        ) +
        `<details><summary>График выплат</summary>${Array.from({ length: s.years * 4 }, (_, i) => row('Кв. ' + (i + 1) + ' · остаток долга', money((s.years * 4 - i - 1) * m.debt))).join('')}</details>`,
    )
  if (k === 'orders')
    return panel(
      title,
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
    'План института',
    note(
      'Базовый бюджет покрывает зарплаты и реактивы. Производство отложено, обязательств перед покупателями нет.',
    ),
  )
}
function offerComparison() {
  const offers = [
    ['Аркадий', s.talk?.length > 0 && s.talk[0] !== 2,
      ['До 6 000 $', 'Первый квартал', 'Установка', 'Поставки и доля прибыли', 'Общие права по умолчанию', 'Зависимость от покупателя']],
    ['Научный фонд', s.done.includes('early') || selected('grant'),
      ['8 000–16 000 $ на программу', s.done.includes('early') ? 'Со второго квартала' : 'С третьего квартала', 'Исследования и до 4 000 $ на установку', 'Отчётность по заявке', 'Права остаются у института', 'Расходы раньше траншей']],
    ['Промышленный партнёр', s.done.includes('expo'),
      ['До 6 000 $', 'Третий и четвёртый кварталы', 'Проверка и запуск', 'Протокол и приёмка партии', 'Улучшения у партнёра по умолчанию', 'Два квартала без оплаты']],
  ]
  const labels = ['Сумма', 'Когда', 'Назначение', 'Обязательства', 'Права', 'Главный риск']
  return panel('Сравнение предложений', '<table class="comparison"><thead><tr><th scope="col">Условие</th>' +
    offers.map(([name]) => '<th scope="col">' + name + '</th>').join('') +
    '</tr></thead><tbody>' + labels.map((label, index) =>
      '<tr><th scope="row">' + label + '</th>' +
      offers.map(([, known, values]) => '<td>' + (known ? values[index] : '?') + '</td>').join('') + '</tr>',
    ).join('') + '</tbody></table>' +
    note('Предложения открываются после разговора, заявки или встречи на выставке.'))
}
function actStatus(act) {
  const reserve = act === 1 ? m.pre.at(-1) : act === 2 ? m.cash : m.bank
  const costs = act === 3 ? m.reports.at(-1).expenses : m.overhead + m.debt
  const sources = act === 3
    ? ['sales', 'aid', 'development'].map(key => sum(m.reports.map(r => r[key])))
    : s.funds.map(key => s.amount[key] || 0)
  const total = sum(sources)
  const largest = total ? Math.round(Math.max(...sources) * 100 / total) + '%' : '—'
  return panel('Состояние лаборатории · акт ' + ['I', 'II', 'III'][act - 1],
    grid(row('Остаток', money(reserve)) +
    row('Запас при текущих расходах', costs ? (Math.max(0, reserve) * 3 / costs).toFixed(1) + ' мес.' : 'Нет регулярных расходов') +
    row('Крупнейший источник', largest) +
    row('Команда', act === 3 && m.bank < 0 ? 'Риск ухода сотрудников' : s.hire ? '6 из 6' : '4 из 6') +
    row('Время на исследования', (act === 3 ? m.endScience : m.science) + '%') +
    row('Права', act > 1 && m.transfer ? 'Переданы покупателю' : m.shared ? 'Общие' : m.exclusive ? 'Институт · эксклюзивность' : 'У института') +
    row('Готовность технологии', act > 1 && (m.license || m.transfer) ? 'Передана в применение партнёру' : m.pure ? 'Лабораторный образец' : 'Пилотное производство'), 2))
}
function contracts() {
  return (
    hero(
      offerComparison() + s.funds.some((k) => terms[k])
        ? 'По каждому договору можно отстоять два пункта. Остальные условия сохраняются в редакции партнёра.'
        : 'Сверьте обязательства с записями встреч и подтвердите план работы.',
    ) +
    s.funds
      .map(
        (k) =>
          `<div class="grid n2">${contract(k)}${terms[k] ? '' : panel('Записная книжка', book())}</div>`,
      )
      .join('')
  )
}
function schedule() {
  return (
    hero(
      'Десять блоков — квартал работы группы. Сначала выполняем поставки, затем заводские заказы.',
      'team',
    ) +
    grid(
      panel(
        'Распределение времени',
        m.pure
          ? note('Все десять блоков остаются на опыты.')
          : grid(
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
              choice(
                'hire',
                'Нанять двух сотрудников',
                '+2 блока · 1 500 $ в квартал',
                s.hire,
              ),
      ),
      panel(
        'Расписание группы',
        row('Мощность', m.capacity + ' из ' + m.need + ' блоков') +
          row('Баллоны в месяц', m.output + ' из ' + (m.pure ? 0 : m.volume)) +
          (m.orders ? row('Заказы в квартал', money(m.orderNet)) : '') +
          note(
            m.need > m.capacity
              ? 'Лена: «Не помещается работа: ' +
                  (m.output < m.volume ? 'часть поставок ' : '') +
                  (m.orders ? 'заводские заказы' : '') +
                  '».'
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
          row('Средства к следующему шагу', money(m.pre.at(-1))),
      ),
    )
  )
}
const receipts = {
  patent: 'Чертежи и описание приняты. Дата подачи зафиксирована.',
  abroad: 'Комплект принят для международной подачи.',
  secret: 'Журналы режимов убраны в закрытый архив группы.',
  talk: 'Доклад готов. После выступления вас пригласили на переговоры.',
  buyers: 'Два завода запросили образцы. Адреса внесены в книжку.',
  next: 'Заявка на продолжение опытов отправлена. Решения пока нет.',
  reserve: 'Бухгалтерия согласовала четыре перевода по 500 $.',
}
function develop() {
  return (
    hero(
      'Выберите до четырёх дел. Расходы списываются сразу. Поданные заявки ещё не означают получение патента.',
    ) +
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
          s.plan
            .map((k) => row(plans[k][0], money(m.price(k))) + note(receipts[k]))
            .join('') +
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
          btn('ledger', 'Движение денег', 'link'),
      ),
    )
  )
}
function expand() {
  return (
    hero(
      'Сопоставьте долю, доступный капитал и права на технологию. Капитал предприятия не попадает в кассу лаборатории.',
      'team',
    ) +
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
            m.exclusive
              ? 'Сохраняется эксклюзивность.'
              : 'Продажи другим покупателям разрешены.',
          ),
      ),
    )
  )
}
function reports() {
  const budget = [0, 4].map((start) => {
    const quarters = m.reports.slice(start, start + 4)
    const sources = [['Продажи и роялти', 'sales'], ['Гранты', 'aid'], ['Новая разработка', 'development']].map(
      ([label, key]) => [label, sum(quarters.map(quarter => quarter[key]))],
    )
    const income = sum(sources.map(([, amount]) => amount))
    const strip = income ? '<div class="income-strip" aria-hidden="true">' + sources.map(
      ([, amount]) => '<i style="flex-grow:' + amount + '"></i>',
    ).join('') + '</div>' : ''
    return panel('Год ' + (start / 4 + 1), strip + sources.map(([label, amount]) => row(label, money(amount))).join('') +
      row('Расходы', money(sum(quarters.map(quarter => quarter.expenses)))) +
      row('Остаток', money(quarters.at(-1).bank)))
  }).join('')
  return grid(budget) + `<table><thead><tr><th>Кв.</th><th>Доход</th><th>Расход</th><th>Остаток</th></tr></thead><tbody>${m.reports.map((r) => `<tr><td>${r.q}</td><td>${money(r.income)}</td><td>${money(r.expenses)}</td><td>${money(r.bank)}</td></tr>`).join('')}</tbody></table>`
}
function crisis() {
  return (
    hero(
      'Конкурент получил субсидию и снизил цену с 800 до 550 $ за баллон. Крупный покупатель пересматривает контракт. Выберите до двух действий.',
      'lab',
    ) +
    split(
      grid(
        list(actions, (k, [n, d]) =>
          option(
            'crisis',
            k,
            n,
            k === 'help'
              ? m.rescue
                ? 'Грант 6 000 $ в третьем квартале.'
                : 'Заём 6 000 $ сейчас, затем 8 платежей по 840 $.'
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
          reports() +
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
            ? s.years + ' г. по ' + money(m.debt)
            : k === 'orders'
              ? money(m.orders) + ' в квартал'
              : 'Бюджет института',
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
  m.exclusive
    ? 'Закрыты сделки с другими партнёрами.'
    : 'Нет ограничений на других покупателей.',
  m.capacity < m.need
    ? 'Дефицит времени: ' + (m.need - m.capacity) + ' бл.'
    : 'Вся работа укладывается в расписание.',
  'Перед переговорами доступно ' + money(m.scale) + '.',
  'После сделки осталось ' + money(m.cash) + '.',
  'Через два года на счету ' + money(m.bank) + '.',
]
function epilogue() {
  const v = verdict(m, s)
  const endingText = v.dead ? v.deadText : m.transfer
    ? 'Покупатель получил исключительное право. Лаборатория распоряжается разовой выплатой.'
    : m.license ? 'Лаборатория получает отчисления за продажи партнёра и продолжает исследования.'
    : s.crisis.includes('sell') ? 'После выкупа доли лаборатория больше не получает доход от производства.'
    : m.joint ? 'Лаборатория и партнёр делят доходы совместного предприятия.'
    : m.run ? 'Лаборатория продолжает выпуск газа и несёт расходы на установку.'
    : 'В расписании освободилось время для опытов. Прямых поставок больше нет.'
  const quote =
    m.bank < 0 || v.dead
      ? 'Лена: «Часть группы уже ищет работу. Чем покроем разрыв?»'
      : m.endScience < 40
        ? 'Павел: «Заказы идут, а повторную проверку пришлось отложить».'
        : m.run
          ? 'Лена: «Установка работает. В календаре остались и опыты».'
          : 'Павел: «Теперь можно вернуться к журналу опытов».'
  return `<div class="cover ${v.dead || m.transfer ? 'desk' : m.joint ? 'team' : m.run ? 'factory' : ''}"><div><span class="tag">Два года спустя</span><h1>${v.ending}</h1><p>${endingText} ${effects()[6]}</p><blockquote>${quote}</blockquote>${btn('reports', 'Квартальные отчёты', 'quiet')}</div></div>`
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
  if (k === 'loan') return row('Два или пять лет', s.years + ' г.')
  if (k === 'orders')
    return row(
      'Один договор или несколько',
      s.orders === 'big' ? 'Один' : 'Несколько',
    )
  return note('Подтверждён внутренний бюджет.')
}
function path() {
  return (
    hero(
      'Нажмите на остановку, чтобы увидеть условия и причины закрытых вариантов. Другая развилка открыла бы возможность, но не гарантировала исход.',
    ) +
    grid(
      `<div class="stack">${answers()
        .map((a, i) =>
          choice(
            'detail:' + (i + 1),
            i + 1 + '. ' + titles[i + 1],
            a,
            detail === i + 1,
          ),
        )
        .join('')}</div>`,
      panel(
        [
          '',
          'Ежедневник',
          'Смета',
          'Договор',
          'Расписание',
          'Почта',
          'Схема предприятия',
          'Письмо покупателя',
        ][detail],
        note(effects()[detail - 1]) + alternatives(detail),
      ),
    )
  )
}
function results() {
  const cards = [
    [
      2,
      'Источники средств',
      [
        m.run ? 'Продажи газа' : m.license ? 'Роялти' : 'Бюджет института',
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
    [5, 'Известность', m.known ? 'Есть внешние контакты' : 'Внутри института'],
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
      money(m.bank) + (m.bank < 0 ? ' · дефицит' : ' через два года'),
    ],
    [
      3,
      'Права и свобода',
      m.transfer
        ? 'Переданы покупателю'
        : (m.shared ? 'Общие права' : 'Права института') +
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
    [6, 'Применение технологии', m.ending],
  ]
  return (
    hero('Откройте карточку, чтобы вернуться к связанному решению.', 'team') +
    grid(verdictHtml(verdict(m, s))) +
    grid(
      cards.map(([step, n, d]) => choice('detail:' + step, n, d)).join('') +
        choice('page:12', 'Кейс 02 · В разработке', 'Посмотреть статус →'),
      4,
    ) +
    `<div class="chips">${btn('refl:file', 'Скачать результат', 'quiet')}${btn('restart', 'Пройти кейс заново', 'quiet')}</div>`
  )
}
function history() {
  const real = [
    'Исследование началось из научного интереса. У лаборатории уже был покупатель.',
    'Покупатель предложил несколько тысяч долларов на отдельное производство.',
    'Прибыль делили. Точные пропорции первого договора неизвестны.',
    'Переход из исследований в производство подошёл не всем участникам.',
    'Команда подала патентные заявки в США и Европе.',
    'Немецкий партнёр вложил около 1,7 млн евро. Вкладом команды стала интеллектуальная собственность. Доли — 51/49, кому принадлежало большинство, не установлено.',
    'Конкурент получил субсидии и выиграл ценовую борьбу за крупный контракт. Примерно через 15 лет участия команда продала долю.',
  ]
  return (
    hero(
      'По интервью с участником проекта. Персонажи, расписание, условия договоров и расчёты в игре — учебные допущения.',
    ) +
    grid(
      panel(
        'Ваш путь',
        answers()
          .map((a, i) => row(i + 1, a))
          .join(''),
      ) + panel('Как было в кейсе', real.map((a, i) => row(i + 1, a)).join('')),
    ) +
    reflectionHtml(reflStatus)
  )
}
function second() {
  return `<div class="cover desk"><div><span class="tag">В разработке</span><h1>Кейс 02</h1><p>Следующая история пока в разработке. Когда кейс будет готов, здесь появится новое прохождение.</p></div></div>`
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
  second,
]
const devLink = () =>
  new URLSearchParams(location.search).has('dev')
    ? `<a href="${location.pathname.endsWith('/gas-v3/') || location.pathname.endsWith('/gas-v3/index.html') ? '../insulin.html' : './insulin.html'}">← Демо «Инсулин»</a>`
    : '<span></span>'
function render(reset = false) {
  const scroll = root.querySelector('main')?.scrollTop || 0
  m = model(s)
  const i = s.page
  const pending = s.visits.find((k) => !s.done.includes(k))
  const disabled =
    (i === 2 &&
      (s.lines.length < 4 ||
        (!m.pure &&
          (m.total !== 6000 ||
            s.funds.some(
              (k) => !s.amount[k] || s.amount[k] > funds[k][2],
            ))))) ||
    (i === 3 &&
      (m.co > m.wallet ||
        (selected('inv') &&
          (!s.amount.inv || s.amount.inv > 8000 || m.total < 6000)))) ||
    (i === 7 && !s.crisis.length) ||
    (i === 0 && !talkDone(s))
  const next = [
    'К подготовке',
    pending ? 'К встрече' : 'Продолжить',
    'Продолжить',
    'Подтвердить условия',
    'Продолжить',
    'Продолжить',
    'Подписать план',
    'Подтвердить ответ',
    'Посмотреть свой путь',
    'К итогам лаборатории',
    'Сравнить с реальной историей',
    'К итогам лаборатории',
    'Вернуться к результатам кейса 1',
  ][i]
  root.innerHTML = `<header><strong>Архитектура финансирования</strong><span>Кейс 01 · Особо чистый газ</span><div class="progress">${i > 0 && i < 8 ? 'Акт ' + (i < 5 ? 'I' : i < 7 ? 'II' : 'III') : i > 7 ? 'Итоги' : 'Вступление'}${i > 0 && i < 8 ? bars(i, 7) + i + ' / 7' : ''}</div>${btn('help', 'Как играть', 'book')}${btn('facts', 'Факты', 'book')}${btn('book', icon('book') + ' Книжка', 'book')}${playerChip()}</header>
 <main><article>${i === 5 || i === 7 || i === 9 ? actStatus(i === 5 ? 1 : i === 7 ? 2 : 3) : ''}${screens[i]()}</article></main>
 <footer>${i ? btn('back', icon('back') + (i === 10 ? 'К карте пути' : 'Назад'), 'quiet') : devLink()}
 <small role="status">${i === 3 && m.co > m.wallet ? 'Недостаточно денег для софинансирования' : resetNotice || (i > 0 && i < 8 ? 'Суммы и условия — учебные допущения' : '')}</small>
 ${btn('next', next + icon('next'), 'primary', disabled)}</footer>`
  root.querySelector('main').scrollTop = reset ? 0 : scroll
  try {
    localStorage.setItem(key, JSON.stringify(s))
  } catch {
    root.querySelector('footer small').textContent =
      'Браузер не сохраняет прогресс'
  }
}
function show(title, body) {
  modal.innerHTML = `<div class="top"><h2>${title}</h2>${btn('close', 'Закрыть', 'link')}</div>${body}`
  if (!modal.open) modal.showModal()
}
function go(i) {
  resetNotice = ''
  if (i === 8 && s.page === 7) {
    m = model(s)
    send(packet('final', { s, v: verdict(m, s), decisions: answers(), reflection: loadReflection() }))
    try {
      localStorage.setItem(
        key + '.finished',
        JSON.stringify({ ...s, page: 10 }),
      )
    } catch {}
  }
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
  if (op === 'book')
    return show(
      'Записная книжка',
      book() +
        (devLink() ? btn('restore', 'Открыть последний завершённый путь', 'link') : '') +
        (s.page > 1
          ? answers()
              .slice(1, Math.min(s.page - 1, 7))
              .map((a, i) => row(titles[i + 2], a))
              .join('')
          : ''),
    )
  if (op === 'close') return modal.close()
  if (op === 'help') return show(E.help.title, helpBody())
  if (op === 'facts') return show('Факты о финансировании', factsBody(s.page))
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
  if (op === 'reports') return show('После кризиса', reports())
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
    go(9)
    root
      .querySelector('[data-a="detail:' + detail + '"]')
      .scrollIntoView({ block: 'nearest' })
    return
  }
  if (op === 'page') return go(Number(k))
  if (op === 'back' && s.page === 3 && selected('inv') && s.amount.inv > 6000) {
    s.amount.inv = 6000
    invalidate()
  }
  if (op === 'back')
    return go({ 8: 7, 9: 8, 10: 9, 11: 10, 12: 10 }[s.page] ?? s.page - 1)
  if (op === 'next') {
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
    }
    if (s.page === 7 && s.crisis.includes('none'))
      return show(
        'Оставить всё как есть?',
        note('Лаборатория встретит кризис с текущими договорами и резервом.') +
          btn('page:8', 'Подтвердить', 'primary'),
      )
    return go(s.page >= 11 ? 10 : s.page + 1)
  }
  if (op === 'task') {
    sequence = []
    error = ''
    return meeting(k)
  }
  if (op === 'ask') {
    if (!sequence.includes(+k)) sequence.push(+k)
    return meeting(task)
  }
  if (op === 'note') {
    if (!s.done.includes(task)) s.done.push(task)
    render()
    return meeting(task)
  }
  if (op === 'line') {
    if (!s.lines.includes(+k)) s.lines.push(+k)
    return render(s.lines.length === 4)
  }
  if (op === 'talk') {
    s.talk = [...(s.talk || []), +k]
    s.rush = rushed(s)
  }
  if (op === 'retalk') s = initial()
  if (op === 'funds') {
    toggle(op, k)
    if (selected(k))
      s.amount[k] = Math.min(funds[k][2], Math.max(0, 6000 - m.total))
    else {
      delete s.amount[k]
      s.terms = s.terms.filter((id) => !terms[k]?.some(([x]) => id === x))
      if (k === 'loan') s.delay = false
    }
    if (selected('science')) s.hire = false
  }
  if (['visits', 'terms', 'plan', 'crisis'].includes(op)) toggle(op, k)
  if (op === 'plan' && !s.plan.includes('patent'))
    s.plan = s.plan.filter((x) => x !== 'abroad')
  if (op === 'visits' && !s.visits.includes('expo') && selected('industry'))
    return click('funds:industry')
  if (['hire', 'delay'].includes(op)) s[op] = !s[op]
  if (['work', 'years'].includes(op)) s[op] = +k
  if (['grant', 'orders', 'growth'].includes(op)) s[op] = k
  invalidate()
  render()
}
async function reflect(k) {
  m = model(s)
  const p = packet('reflection', { s, v: verdict(m, s), decisions: answers(), reflection: loadReflection() })
  if (k === 'file') {
    download(p)
    reflStatus = 'Файл сохранён. Передайте его ведущему.'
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
  if ((s.page < 5 && s.plan.length) || (s.page < 6 && s.growth !== 'stay') || (s.page < 7 && s.crisis.length)) {
    resetNotice = 'Поздние решения сброшены. Выберите их заново с учётом изменений.'
  }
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
  s.amount[k] = Math.min(999999, Math.max(0, Math.floor(+e.target.value)))
  invalidate()
  render()
  const field = root.querySelector('[data-cash="' + k + '"]')
  field.focus({ preventScroll: true })
})
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-e]')
  if (!b) return
  if (b.dataset.e === 'signout') signOut([key, key + '.finished', 'afg.reflection', 'afg.outbox'])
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
flush()
gate(root, () => render())
