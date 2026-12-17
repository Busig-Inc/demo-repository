// Отправка результата в Google Таблицу через Apps Script и запасной вариант: скачать файл.
import { CONFIG, storageKey } from './config.js'
import { getPlayer } from './entry.js'

const BOX = storageKey('outbox')
const VERSION = '0.5'

/** Собирает один пакет результата. kind: 'final' после кризиса, 'reflection' после ответов. */
export function packet(kind, { s, v, decisions, reflection }) {
  const p = getPlayer() || { id: 'anon', name: 'Без имени', group: '' }
  return {
    version: VERSION,
    kind,
    at: new Date().toISOString(),
    player: { id: p.id, name: p.name, group: p.group },
    level: v.level,
    ending: v.ending,
    total: v.total,
    scores: Object.fromEntries(v.items.map((i) => [i.id, i.score])),
    decisions,
    raw: {
      rush: s.rush,
      talk: s.talk,
      visits: s.visits,
      funds: s.funds,
      amount: s.amount,
      terms: s.terms,
      grant: s.grant,
      years: s.years,
      delay: s.delay,
      orders: s.orders,
      work: s.work,
      hire: s.hire,
      plan: s.plan,
      growth: s.growth,
      crisis: s.crisis,
      fork: s.fork,
      obstacle: s.obstacle,
      guess: s.guess,
      pick: s.pick,
    },
    reflection: reflection || {},
  }
}

const readBox = () => {
  try {
    return JSON.parse(localStorage.getItem(BOX)) || []
  } catch {
    return []
  }
}
const writeBox = (a) => {
  try {
    localStorage.setItem(BOX, JSON.stringify(a))
  } catch {}
}
const post = (p) =>
  fetch(CONFIG.sheetUrl, {
    method: 'POST',
    mode: 'no-cors', // Apps Script не отвечает на предзапрос, поэтому тип text/plain
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(p),
  })

/** Возвращает 'sent' (ушло), 'queued' (нет сети, повторим) или 'local' (адрес таблицы не задан). */
export async function send(p) {
  if (!CONFIG.sheetUrl) return 'local'
  try {
    await post(p)
    return 'sent'
  } catch {
    writeBox([...readBox().filter((x) => !(x.kind === p.kind && x.player.id === p.player.id)), p])
    return 'queued'
  }
}

/** Повторная отправка отложенного. Вызывается при запуске игры. */
export async function flush() {
  if (!CONFIG.sheetUrl) return
  const rest = []
  for (const p of readBox()) {
    try {
      await post(p)
    } catch {
      rest.push(p)
    }
  }
  writeBox(rest)
}

/** Запасной вариант: файл с результатом, который можно отдать ведущему. */
export function download(p) {
  const blob = new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `результат-${(p.player.group || 'без-группы').toLowerCase()}-${p.player.name.replace(/\s+/g, '_')}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

/** Отметки о ходе игры для ведущего: кто на каком шаге, что выбрал и что с деньгами. */
const LIVE = storageKey('live')
let lastMark = ''
export function progress(data) {
  const p = getPlayer()
  if (!p) return
  const mark = JSON.stringify([p.id, data.step, data.decisions, data.balance, data.events])
  if (mark === lastMark) return
  lastMark = mark
  const row = {
    version: VERSION,
    kind: 'progress',
    at: new Date().toISOString(),
    player: { id: p.id, name: p.name, group: p.group },
    ...data,
  }
  try {
    const all = JSON.parse(localStorage.getItem(LIVE)) || {}
    all[p.id] = { ...row, started: all[p.id]?.started || row.at }
    localStorage.setItem(LIVE, JSON.stringify(all))
  } catch {}
  if (CONFIG.sheetUrl) post(row).catch(() => {})
}
