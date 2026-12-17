import { describe, expect, it } from 'vitest'
import { contractIndex, parseDollars } from '../gas-v3/navigation.js'

describe('Ввод сумм', () => {
  it.each(['60.00', '60,00', '-6000', '+6000', '6e3', '60 00', '6000$', '6000.0', '6000 ', '', '1'.repeat(30)])('не меняет смысл %s', (value) => {
    expect(parseDollars(value)).toBeNull()
  })
  it.each(['6000', '6 000', '6\u00a0000', '6\u202f000'])('принимает %s', (value) => {
    expect(parseDollars(value)).toBe(6000)
  })
  it('передаёт ноль и превышение на проверку лимитов', () => {
    expect(parseDollars('0')).toBe(0)
    expect(parseDollars('7 201')).toBe(7201)
  })
})

describe('Чтение договоров', () => {
  const documents = ['obstacle', 'inv', 'industry']
  const saved = { current: 'industry', documents }
  it('возвращает к договору, сумма которого изменилась в смете', () => {
    const amounts = { inv: 3000, industry: 3000 }
    expect(contractIndex({ ...saved, amounts }, documents, { ...amounts, inv: 3200 })).toBe(1)
  })
  it('возвращает текущий лист, включая возражение', () => {
    expect(contractIndex(undefined, documents)).toBe(0)
    expect(contractIndex(saved, documents)).toBe(2)
    expect(contractIndex({ ...saved, current: 'inv' }, documents)).toBe(1)
  })
  it('показывает первое изменение или последний оставшийся документ', () => {
    expect(contractIndex(saved, ['obstacle', 'grant', 'industry'])).toBe(1)
    expect(contractIndex(saved, ['obstacle', 'inv'])).toBe(1)
    expect(contractIndex(saved, ['obstacle', 'inv', 'orders'])).toBe(2)
  })
})
