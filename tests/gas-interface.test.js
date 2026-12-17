// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { docCard, MEET, meetingBody } from '../gas-v3/scenes.js'
import { PLACES, worldBody, worldState } from '../gas-v3/world.js'
import { storageKey } from '../gas-v3/config.js'

function fragment(html) {
  const box = document.createElement('div')
  box.innerHTML = html
  return box
}

describe('Подготовка', () => {
  it('нумерует отделы слева направо и сверху вниз, начиная с патентного бюро', () => {
    const ordered = [...PLACES].sort((a, b) => a.y - b.y || a.x - b.x)
    expect(ordered.map(({ n }) => n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(ordered[0].name).toBe('Патентное бюро')
    expect(MEET.lawyer.setting).toContain(ordered[0].name)
  })

  it('подсказка и карточка каждого отдела находятся вне схемы с восемью кнопками', () => {
    const state = worldState()
    const previous = state.place
    try {
      for (const { id } of PLACES) {
        state.place = id
        const view = fragment(worldBody({ preparation: '<h1>Подготовка</h1>' }))
        expect(view.querySelector('.mapinfo h1')).toBeTruthy()
        expect(view.querySelector('.mapinfo .wcard')).toBeTruthy()
        expect(view.querySelectorAll('.mapimg .pin')).toHaveLength(8)
        expect(view.querySelector('.mapimg .wcard, [data-w^="zoom:"]')).toBeNull()
      }
    } finally {
      state.place = previous
    }
  })
})

it('разделяет данные двух версий на одном домене', () => {
  for (const id of ['player', 'onboarded', 'gas.v3', 'gas.v3.finished', 'reflection', 'live', 'outbox']) {
    expect(storageKey(id, '/demo-repository/')).toBe('afg.' + id)
    for (const path of ['v2/', 'v2/index.html', 'v2/gas-v3/']) {
      expect(storageKey(id, '/demo-repository/' + path)).toBe('afg.v2.' + id)
    }
  }
})

describe('Документы и уточнения', () => {
  it('открывает ответ в том же формате, что и документ', () => {
    const data = ['Павел', 'Сколько времени нужно?', 'Не меньше 40%.']
    const before = fragment(docCard(data, 'qa:2-1'))
    expect(before.querySelector('button.doc').dataset.a).toBe('qa:2-1')
    expect(before.textContent).not.toContain(data[2])
    for (const who of ['Университет', 'Павел', 'Аркадий', 'Банк']) {
      const after = fragment(docCard([who, data[1], data[2]]))
      expect(after.querySelector('.doc .sender').textContent).toBe(who)
      expect(after.querySelector('.doc .doc-body').textContent).toBe(data[2])
    }
  })

  it('на каждой встрече сохраняет заданный вопрос рядом с ответом', () => {
    for (const [id, scene] of Object.entries(MEET)) {
      const view = fragment(meetingBody(id, [0], false, '', () => ''))
      const [question, [, answer]] = scene.ask[0]
      const reply = view.querySelectorAll('.meeting .doc')[1]
      expect(reply.textContent).toContain(question)
      expect(reply.textContent).toContain(answer)
      expect(view.querySelector('.doc[data-a="ask:1"]')).toBeTruthy()
    }
  })
})
