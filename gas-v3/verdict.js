// Состояние лаборатории: семь показателей, уровень итога и финал. Единого балла игрок не видит.
// Считается из модели (m) и решений (s) этой версии игры, без изменений в model.js.
const sum = (a) => a.reduce((x, y) => x + y, 0)
const two = (a, b) => (a && b ? 2 : a || b ? 1 : 0)

// [id, название, основной ли, текст при 2, текст при 1, текст при 0]
export const CRITERIA = [
  [
    'divers',
    'Диверсификация',
    true,
    'Деньги идут из нескольких источников, и потеря одного не останавливает лабораторию.',
    'Есть второй источник, но один из них остаётся основным.',
    'Лаборатория держится на одном источнике.',
  ],
  [
    'visible',
    'Известность',
    true,
    'О лаборатории знают в отрасли: были доклад и конференция.',
    'О лаборатории знают отдельные партнёры, но широкой известности нет.',
    'О лаборатории не знают за пределами университета.',
  ],
  [
    'science',
    'Наука сохранена',
    true,
    'На исследования осталась половина времени и больше.',
    'На исследования осталось от трети до половины времени.',
    'Исследования почти остановились.',
  ],
  [
    'buffer',
    'Деньги без разрывов',
    false,
    'Кассовых разрывов нет, запас больше полугода расходов.',
    'Выполнено одно из двух: нет разрывов или есть запас.',
    'Были кассовые разрывы, запаса нет.',
  ],
  [
    'rights',
    'Права и свобода',
    false,
    'Права остаются у университета, можно работать с разными партнёрами, улучшения и режимы остаются у лаборатории.',
    'Права не отчуждены, но есть ограничения.',
    'Права на технологию отданы.',
  ],
  [
    'team',
    'Команда',
    false,
    'Команда сохранена, работа укладывается в расписание.',
    'Работа не помещается в расписание, группа перегружена.',
    'Часть группы уходит.',
  ],
  [
    'impl',
    'Разработка в деле',
    false,
    'Технологию применяют: свой участок, партнёр или лицензиат.',
    'Образцы проверены, но регулярного применения нет.',
    'Разработка не применяется.',
  ],
]

export const LEVELS = {
  strong: 'Сильная стратегия',
  good: 'Хорошая стратегия',
  weak: 'Есть уязвимости',
  dead: 'Тупик',
}

export function largestShare(m, s) {
  const reports = (key) => sum(m.reports.map((r) => r[key] || 0))
  const fund = sum(m.reports.map((r) => r.fund || 0))
  const money = s
    ? [
        s.funds.includes('grant') ? m.grant : 0,
        s.funds.includes('orders') ? 4 * m.orderNet : 0,
        reports('sales'),
        reports('aid') - fund,
        reports('development'),
        m.license ? 8000 : 0,
        m.transfer ? 30000 : 0,
        s.crisis.includes('sell') ? 15000 : 0,
      ]
    : ['sales', 'aid', 'development'].map(reports)
  const sources = money.map((x) => Math.max(0, x))
  const total = sum(sources)
  return total ? Math.round((100 * Math.max(...sources)) / total) : 0
}

export function verdict(m, s) {
  const reps = m.reports
  const share = largestShare(m, s)
  const gaps = reps.some((r) => r.bank < 0) || m.pre.some((b) => b < 0)
  const months = m.burn > 0 ? m.bank / (m.burn / 3) : 99
  const leaked =
    (s.plan.includes('talk') || s.talk?.[1] === 2) && !m.protectedIP
  const v = {
    divers: !share || share > 70 ? 0 : share >= 50 ? 1 : 2,
    visible: s.plan.includes('talk') ? 2 : m.known ? 1 : 0,
    science: m.endScience >= 50 ? 2 : m.endScience >= 30 ? 1 : 0,
    buffer: two(!gaps && m.bank >= 0, m.burn > 0 ? months >= 6 && m.bank >= m.tail : m.bank >= m.tail),
    rights: m.transfer ? 0 : !m.exclusive && !m.shared && !leaked && !m.improveLost ? 2 : 1,
    team: m.bank < 0 ? 0 : m.run && m.need > m.capacity ? 1 : 2,
    impl: m.closed
      ? 1
      : m.run || m.license || m.transfer || m.joint
        ? 2
        : s.visits.includes('check') || s.funds.includes('industry')
          ? 1
          : 0,
  }
  // Пропущенные встречи при своей второй установке: сильного итога без них не бывает
  const noLena = !m.pure && !s.visits.includes('lena')
  const noUni = !m.pure && !s.visits.includes('uni')
  if (noLena) v.team = Math.min(v.team, 1)
  if (noUni) v.rights = Math.min(v.rights, 1)
  const total = sum(Object.values(v))
  const core = CRITERIA.filter((c) => c[2]).map((c) => v[c[0]])
  // Тупик: деньги на продолжение закончились. Положительная касса тему не закрывает.
  const dead = m.bank < 0
  const moves = v.impl >= 1 || v.visible >= 1
  const level = dead
    ? LEVELS.dead
    : v.divers > 0 && core.every((x) => x === 2) && total >= 12 && !noLena && !noUni
      ? LEVELS.strong
      : v.divers >= 1 && moves
        ? LEVELS.good
        : LEVELS.weak
  const partner =
    s.funds.includes('inv') || s.funds.includes('industry') || m.joint
  const ending = dead
    ? partner
      ? 'Лаборатория распадается и переоформляется в R&D-отдел компании'
      : 'Исследование остановлено'
    : m.ending
  const deadText = dead
    ? partner
      ? 'Денег на свою тему не осталось. Часть людей уходит, остальные работают по задачам компании.'
      : 'Платежи превысили доступные средства. Университет закрывает тему.'
    : ''
  const items = CRITERIA.map(([id, name, main, t2, t1, t0]) => ({
    id,
    name,
    main,
    score: v[id],
    text: v[id] === 2 ? t2 : v[id] === 1 ? t1 : t0,
  }))
  const update = (id, text) => {
    items.find((item) => item.id === id).text = text
  }
  if (noLena && v.team === 1)
    update('team', 'Обслуживание второй установки с Леной не обсудили, и она работает за двоих.')
  if (noUni && v.rights === 1)
    update('rights', 'Договор заранее не согласовали у проректора: кто чем владеет, до конца не ясно.')
  update(
    'divers',
    (m.pure ? '' : 'Источников на установку — ' + s.funds.length + '. Разовые вложения в установку и заём не считаются текущим доходом. ') +
    (share
      ? (m.run && m.reports.some((r) => r.sales) && m.reports.every((r) => r.income === r.sales)
          ? 'После кризиса 100% текущих поступлений дали продажи газа. '
          : '') + 'Крупнейший источник в оценке даёт ' +
          share +
          '% поступлений.' +
          (share > 70 ? ' Его потеря ставит работу под угрозу.' : '')
      : 'За два года новых поступлений нет.'),
  )
  update(
    'science',
    'На исследования отведено ' + m.endScience + '% времени группы.',
  )
  update(
    'buffer',
    'Остаток ' +
      Math.round(m.bank).toLocaleString('ru-RU') +
      ' $.' +
      (m.tail ? ' Заём ещё не погашен: впереди платежи на ' + Math.round(m.tail).toLocaleString('ru-RU') + ' $.' : '') +
      (gaps
        ? ' Был кассовый разрыв.'
        : m.burn
          ? ''
          : m.reports.at(-1).expenses ? '' : ' Регулярных расходов нет.'),
  )
  return {
    level,
    ending,
    deadText,
    dead,
    total,
    items,
    done: items.filter((i) => i.score === 2).map((i) => i.text),
    open: items.filter((i) => i.score < 2).map((i) => i.name + ': ' + i.text),
  }
}

const esc = (t) =>
  String(t).replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ],
  )
/** Панели для экрана итогов. */
export function verdictHtml(r) {
  const lamp = (n) => '●'.repeat(n) + '○'.repeat(2 - n)
  return (
    `<section class="panel verdict"><h2>Состояние вашей лаборатории</h2><p class="level ${r.dead ? 'dead' : ''}"><b>${esc(r.level)}</b>${r.deadText ? ` · ${esc(r.deadText)}` : ''}</p>` +
    r.items
      .map(
        (i) =>
          `<div class="row"><span>${esc(i.name)}${i.main ? ' *' : ''}</span><strong aria-label="${i.score} из 2" title="${esc(i.text)}">${lamp(i.score)}</strong></div>`,
      )
      .join('') +
    `<p class="note">* основные показатели. Единственного верного ответа нет: сильная стратегия учитывает несколько вещей сразу.</p></section>` +
    `<section class="panel"><h2>Что удалось</h2>${r.done.length ? `<ul>${r.done.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p>Пока ничего из показателей не выполнено полностью.</p>'}<h2>Что осталось нерешённым</h2>${r.open.length ? `<ul>${r.open.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p>Все показатели учтены.</p>'}</section>`
  )
}
