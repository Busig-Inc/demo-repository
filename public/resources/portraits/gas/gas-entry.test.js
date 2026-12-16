import { describe, it, expect } from 'vitest'
import { initial, model, locks } from '../gas-v3/model.js'
import { validate, normalizeGroup } from '../gas-v3/entry.js'
import { talkDone, declined, rushed, TALK } from '../gas-v3/prologue.js'
import { verdict, LEVELS } from '../gas-v3/verdict.js'
import { MEET, lead } from '../gas-v3/scenes.js'
import { visits } from '../gas-v3/model.js'
import { CASE } from '../gas-v3/real.js'
import { PLACES, PEOPLE, WORDS } from '../gas-v3/world.js'
import { CASES } from '../gas-v3/atlas.js'
import { QUESTIONS } from '../gas-v3/reflection.js'

const state = (patch) => ({ ...initial(), page: 8, ...patch })

describe('вход', () => {
  it('имя обязательно, код группы нет', () => {
    expect(validate({ name: '', group: '', consent: true }).err.name).toBeTruthy()
    expect(validate({ name: 'Анна', group: '', consent: true }).err).toEqual({})
  })
  it('код группы приводится к верхнему регистру без пробелов', () => {
    expect(normalizeGroup(' пилот 1 ')).toBe('ПИЛОТ1')
    expect(validate({ name: 'Анна', group: 'п!', consent: true }).err.group).toBeTruthy()
  })
  it('без согласия войти нельзя', () => {
    expect(validate({ name: 'Анна', group: '', consent: false }).err.consent).toBeTruthy()
  })
})

describe('вступление', () => {
  it('три реплики, отказ завершает разговор сразу', () => {
    expect(TALK).toHaveLength(3)
    expect(talkDone({ talk: [] })).toBe(false)
    expect(talkDone({ talk: [2] })).toBe(true)
    expect(talkDone({ talk: [0, 1, 0] })).toBe(true)
  })
  it('поспешное согласие сокращает подготовку до 4 дней', () => {
    expect(rushed({ talk: [0, 0, 1] })).toBe(true)
    expect(model({ ...initial(), rush: true }).days).toBe(4)
  })
  it('после отказа инвестор закрыт', () => {
    const s = { ...initial(), talk: [2] }
    expect(declined(s)).toBe(true)
    expect(locks(s, 'funds', 'inv').length).toBeGreaterThan(0)
  })
  it('названная сумма увеличивает цену превышения', () => {
    const base = { ...initial(), funds: ['inv'], amount: { inv: 7000 }, terms: [] }
    const a = model(base).share
    const b = model({ ...base, talk: [0, 1, 0] }).share
    expect(a - b).toBeCloseTo(0.05, 5)
  })
})

describe('итог лаборатории', () => {
  it('только исследования без контактов: касса положительная, тема не закрыта', () => {
    const s = state({ funds: ['science'] })
    const v = verdict(model(s), s)
    expect(v.dead).toBe(false)
    expect(v.level).not.toBe(LEVELS.dead)
  })
  it('только исследования с отрицательной кассой: тема закрыта', () => {
    const s = state({ funds: ['science'] })
    const v = verdict({ ...model(s), bank: -1 }, s)
    expect(v.level).toBe(LEVELS.dead)
    expect(v.ending).toBe('Исследование остановлено')
  })
  it('заём на пять лет оставляет хвост платежей', () => {
    const s = state({ funds: ['loan'], amount: { loan: 6000 }, years: 5, terms: [] })
    expect(model(s).tail).toBeGreaterThan(0)
    expect(model({ ...s, years: 2 }).tail).toBe(0)
  })
  it('семь показателей и оценка от 0 до 2', () => {
    const s = state({ funds: ['science'], visits: ['expo'] })
    const v = verdict(model(s), s)
    expect(v.items).toHaveLength(7)
    v.items.forEach((i) => expect([0, 1, 2]).toContain(i.score))
  })
  it('тупик с партнёром даёт переоформление в R&D-отдел', () => {
    const s = state({ funds: ['inv'], amount: { inv: 6000 }, terms: [], work: 7, crisis: ['stop'], growth: 'stay' })
    const m = { ...model(s), bank: -1000 }
    const v = verdict(m, s)
    expect(v.dead).toBe(true)
    expect(v.ending).toContain('R&D')
  })
})

describe('встречи и подводки', () => {
  it('у каждой встречи есть сцена с двумя вопросами', () => {
    Object.keys(visits).forEach((k) => {
      expect(MEET[k].ask).toHaveLength(2)
      expect(MEET[k].setting).toBeTruthy()
    })
  })
  it('у экранов первого и второго актов есть подводка', () => {
    ;[1, 2, 3, 4, 5, 6].forEach((p) => expect(lead({ talk: [] }, p)).toBeTruthy())
  })
})

describe('как было на самом деле', () => {
  it('восемь карточек, у каждой событие из интервью и пояснение', () => {
    expect(CASE).toHaveLength(8)
    CASE.forEach((c) => {
      expect(c.fact).toBeTruthy()
      expect(c.what).toBeTruthy()
    })
  })
  it('идентификаторы вопросов рефлексии не менялись', () => {
    expect(QUESTIONS.map((q) => q[0])).toEqual(['prices', 'weak', 'second', 'keep'])
  })
})

describe('мир игры', () => {
  it('8 мест, 10 людей, 12 слов', () => {
    expect(PLACES).toHaveLength(8)
    expect(PEOPLE).toHaveLength(10)
    expect(WORDS).toHaveLength(12)
  })
  it('у каждого места есть человек из списка и картинка', () => {
    PLACES.forEach((p) => {
      expect(p.img).toBeTruthy()
      p.who.forEach((id) => expect(PEOPLE.map((x) => x.id)).toContain(id))
    })
  })
})

describe('карта мира кейсов', () => {
  it('открыт только «Особо чистый газ», «Инсулин» закрыт', () => {
    expect(CASES.filter((c) => c.st === 'active').map((c) => c.id)).toEqual(['gas'])
    expect(CASES.find((c) => c.id === 'insulin').st).toBe('locked')
  })
  it('у каждой точки есть страна и мелкая подпись', () => {
    CASES.forEach((c) => {
      expect(c.country).toBeTruthy()
      expect(c.sub).toBeTruthy()
    })
  })
})

it('единственный источник ограничивает оценку стратегии', () => {
  const s = state({ funds: ['inv'], amount: {inv:6000}, crisis:['price'] })
  const v = verdict(model(s),s)
  expect(v.items.find(i=>i.id==='divers').text).toContain('100%')
  expect(v.level).toBe(LEVELS.weak)
})
it('Павел помогает подготовить грант при 30% времени на науку', () => {
  const s = state({funds:['loan'], amount:{loan:6000}, work:7, visits:[]})
  expect(model(s).rescue).toBe(false)
  expect(model({...s,visits:['pavel']}).rescue).toBe(true)
})
