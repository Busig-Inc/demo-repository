// Состояние лаборатории: семь показателей, уровень итога и финал. Единого балла игрок не видит.
// Считается из модели (m) и решений (s) этой версии игры, без изменений в model.js.
const sum = (a) => a.reduce((x, y) => x + y, 0)
const two = (a, b) => (a && b ? 2 : a || b ? 1 : 0)

// [id, название, основной ли, текст при 2, текст при 1, текст при 0]
export const CRITERIA = [
  ['divers', 'Диверсификация', true,
    'Деньги идут из нескольких источников, и потеря одного не останавливает лабораторию.',
    'Есть второй источник, но один из них остаётся основным.',
    'Лаборатория держится на одном источнике.'],
  ['visible', 'Проявленность', true,
    'О лаборатории знают в отрасли: были доклад и конференция.',
    'О лаборатории знают отдельные партнёры, но широкой известности нет.',
    'О лаборатории не знают за пределами института.'],
  ['science', 'Наука сохранена', true,
    'На исследования осталась половина времени и больше.',
    'На исследования осталось от трети до половины времени.',
    'Исследования почти остановились.'],
  ['buffer', 'Деньги без разрывов', false,
    'Кассовых разрывов нет, запас больше полугода расходов.',
    'Выполнено одно из двух: нет разрывов или есть запас.',
    'Были кассовые разрывы, запаса нет.'],
  ['rights', 'Права и свобода', false,
    'Права у лаборатории, можно работать с разными покупателями, режимы не раскрыты.',
    'Права не отчуждены, но есть ограничения.',
    'Права на технологию отданы.'],
  ['team', 'Команда', false,
    'Команда сохранена, работа укладывается в расписание.',
    'Работа не помещается в расписание, группа перегружена.',
    'Часть группы уходит.'],
  ['impl', 'Разработка в деле', false,
    'Технологию применяют: свой участок, партнёр или лицензиат.',
    'Образцы проверены, но регулярного применения нет.',
    'Разработка не применяется.'],
]

export const LEVELS = {
  strong: 'Сильная стратегия',
  good: 'Хорошая стратегия',
  weak: 'Есть уязвимости',
  dead: 'Тупик',
}

export function verdict(m, s) {
  const reps = m.reports || []
  const income = sum(reps.map((r) => r.income))
  const sales = sum(reps.map((r) => r.sales))
  const mainShare = income > 0 ? sales / income : 0
  const active = [
    m.run,
    m.license,
    s.plan.includes('next') || (s.crisis.includes('help') && m.rescue),
    s.crisis.includes('research'),
  ].filter(Boolean).length
  const everExt = ['inv', 'grant', 'industry', 'orders'].filter((k) => s.funds.includes(k)).length
  const gaps = reps.some((r) => r.bank < 0)
  const months = m.burn > 0 ? m.bank / (m.burn / 3) : 99
  const leaked = (s.plan.includes('talk') || s.talk?.[1] === 2) && !m.protectedIP
  const v = {
    divers: active >= 2 && mainShare <= 0.6 ? 2 : active >= 2 || (active === 1 && mainShare <= 0.6 && income > 0) || everExt >= 2 ? 1 : 0,
    visible: s.plan.includes('talk') ? 2 : m.known ? 1 : 0,
    science: m.endScience >= 50 ? 2 : m.endScience >= 30 ? 1 : 0,
    buffer: two(!gaps && m.bank >= 0, months >= 6),
    rights: m.transfer ? 0 : !m.exclusive && !m.shared && !leaked ? 2 : 1,
    team: m.bank < 0 ? 0 : m.need > m.capacity ? 1 : 2,
    impl: m.closed ? 1 : m.run || m.license || m.transfer || m.joint ? 2 : s.visits.includes('check') || s.funds.includes('industry') ? 1 : 0,
  }
  const total = sum(Object.values(v))
  const core = CRITERIA.filter((c) => c[2]).map((c) => v[c[0]])
  // Тупик: денег на продолжение нет, или ни денег, ни результата.
  const dead = m.bank < 0 || (m.pure && !m.known && !s.plan.includes('next') && !s.crisis.includes('help'))
  const moves = v.impl >= 1 || v.visible >= 1
  const level = dead
    ? LEVELS.dead
    : core.every((x) => x === 2) && total >= 12
      ? LEVELS.strong
      : v.divers >= 1 && moves
        ? LEVELS.good
        : LEVELS.weak
  const partner = s.funds.includes('inv') || s.funds.includes('industry') || m.joint
  const ending = dead
    ? partner
      ? 'Лаборатория распадается и переоформляется в R&D-отдел компании'
      : 'Исследование остановлено'
    : m.ending
  const deadText = dead
    ? partner
      ? 'Денег на свою тему не осталось. Часть людей уходит, остальные работают по задачам компании.'
      : 'Денег на продолжение нет: источник пропал или так и не появился. Тему приходится закрыть.'
    : ''
  const items = CRITERIA.map(([id, name, main, t2, t1, t0]) => ({ id, name, main, score: v[id], text: v[id] === 2 ? t2 : v[id] === 1 ? t1 : t0 }))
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

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
/** Панели для экрана итогов. */
export function verdictHtml(r) {
  const lamp = (n) => '●'.repeat(n) + '○'.repeat(2 - n)
  return (
    `<section class="panel verdict"><h2>Состояние вашей лаборатории</h2><p class="level ${r.dead ? 'dead' : ''}"><b>${esc(r.level)}</b>${r.deadText ? ` · ${esc(r.deadText)}` : ''}</p>` +
    r.items.map((i) => `<div class="row"><span>${esc(i.name)}${i.main ? ' *' : ''}</span><strong title="${esc(i.text)}">${lamp(i.score)}</strong></div>`).join('') +
    `<p class="note">* основные показатели. Единственного верного ответа нет: сильная стратегия учитывает несколько вещей сразу.</p></section>` +
    `<section class="panel"><h2>Что удалось</h2>${r.done.length ? `<ul>${r.done.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p>Пока ничего из показателей не выполнено полностью.</p>'}<h2>Что осталось нерешённым</h2>${r.open.length ? `<ul>${r.open.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p>Все показатели учтены.</p>'}</section>`
  )
}
