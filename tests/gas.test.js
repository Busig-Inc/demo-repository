import { test, expect } from 'vitest'
import { verdict } from '../gas-v3/verdict.js'
import { initial, model, locks, costs, sum } from '../gas-v3/model.js'
const deal = (overrides = {}) => ({
  ...initial(),
  funds: ['inv'],
  amount: { inv: 6000 },
  ...overrides,
})
test('Смета и подготовка расходуют разные деньги', () => {
  expect(sum(costs.map((x) => x[1]))).toBe(6000)
  const s = deal({ rush: true, visits: ['expo'] })
  expect(model(s)).toMatchObject({ days: 0, wallet: 800, total: 6000 })
  expect(locks(s, 'visits', 'lena')).toHaveLength(1)
  expect(locks(s, 'funds', 'industry')).toHaveLength(0)
  expect(locks(s, 'funds', 'loan')).toHaveLength(1)
})
test('Предварительная заявка и согласование ускоряют запуск', () => {
  const s = deal({
    funds: ['grant', 'loan'],
    amount: { grant: 3000, loan: 3000 },
  })
  expect(
    model(s).launch - model({ ...s, visits: ['early', 'uni'] }).launch,
  ).toBe(2)
  expect(model(s).calendar.at(-1).balance).toBe(0)
})
test('Отсрочка продаж не откладывает долг', () => {
  const s = deal({ funds: ['loan'], amount: { loan: 6000 } })
  expect(model(s).debt).toBe(840)
  expect(model({ ...s, delay: true }).debt).toBe(840)
  expect(model({ ...s, years: 5 }).debt).toBe(405)
})
test('Объём поставок, права и время меняют сценарий', () => {
  const s = deal()
  expect(locks(s, 'growth', 'major').map((x) => x[0])).toEqual([3, 3, 5, 5])
  expect(model({ ...s, terms: ['four', 'half'] })).toMatchObject({
    volume: 4,
    share: 0.5,
  })
  expect(model({ ...s, hire: true }).capacity).toBe(7)
  expect(model({ ...s, terms: ['half'], amount: { inv: 7000 } }).share).toBe(
    0.4,
  )
})
test('Открытие совместного предприятия и стоимость доработки', () => {
  const s = deal({
    terms: ['free', 'rights'],
    plan: ['patent', 'abroad', 'buyers'],
  })
  expect(locks(s, 'growth', 'major')).toEqual([])
  expect(model(s).price('abroad')).toBe(3400)
  expect(model({ ...s, visits: ['lawyer'] }).price('abroad')).toBe(3000)
  // шаг 5: нет российской заявки; отдельно может не хватить денег после событий первого года
  expect(locks({ ...s, plan: [] }, 'plan', 'abroad').filter((x) => x[0] === 5)).toHaveLength(1)
})
test('Для лицензии нужны проверка и защита', () => {
  const s = deal({ funds: ['science'], amount: {} })
  expect(locks(s, 'growth', 'license')).toHaveLength(2)
  expect(
    locks({ ...s, visits: ['check'], plan: ['secret'] }, 'growth', 'license'),
  ).toEqual([])
  expect(model({ ...s, growth: 'transfer' }).reports[0].sales).toBe(0)
})
test('Кризис учитывает контакты и отложенные выплаты', () => {
  const s = deal({
    terms: ['free', 'rights'],
    plan: ['buyers'],
    crisis: ['market'],
  })
  const m = model(s)
  expect(m.reports[2].sales).toBeGreaterThan(m.reports[1].sales)
  expect(locks(deal(), 'crisis', 'market')[0][0]).toBe(5)
  expect(locks(s, 'crisis', 'stop')).not.toEqual([])
  expect(locks({ ...s, work: 7 }, 'crisis', 'research')[0][0]).toBe(4)
})
test('Продажа бизнеса и остановка взаимоисключающие', () => {
  const s = deal({ crisis: ['sell'] })
  expect(locks(s, 'crisis', 'stop')).not.toEqual([])
  expect(model(s).reports.every((r) => !r.sales)).toBe(true)
  expect(model(s).endScience).toBe(100)
  expect(model({ ...s, crisis: ['stop'] }).bank).toBe(model(s).bank - 15000)
})
test('Восемь кварталов сходятся с кассой', () => {
  const m = model(deal({ crisis: ['price', 'help'] }))
  expect(m.bank).toBe(m.cash + sum(m.reports.map((r) => r.income - r.expenses)))
  expect(m.reports[2].income - m.reports[2].sales).toBe(6000)
})
test('Выставка, грант и анализ открываются после нужных встреч', () => {
  for (const [id, need] of [['expo', 'uni'], ['early', 'pavel'], ['check', 'lena']]) {
    expect(locks(initial(), 'visits', id).length).toBeGreaterThan(0)
    expect(locks({ ...initial(), visits: [need] }, 'visits', id)).toHaveLength(0)
  }
})
test('Пропущенные встречи стоят денег, а статья сама партнёров не приводит', () => {
  const skipped = model(deal())
  const careful = model(deal({ visits: ['lena', 'uni', 'check'] }))
  expect(skipped.events.map((e) => e.id)).toContain('filter')
  expect(careful.events.map((e) => e.id)).not.toContain('filter')
  expect(model(deal({ plan: ['talk'] })).known).toBe(false)
})
test('Без встреч с Леной и проректором сильного итога нет', () => {
  for (const visits of [[], ['lena'], ['uni']]) {
    const s = deal({ visits })
    const r = verdict(model(s), s)
    expect(r.level === 'Сильная стратегия').toBe(false)
  }
})
