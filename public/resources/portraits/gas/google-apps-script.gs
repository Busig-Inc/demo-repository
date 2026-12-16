/**
 * Приём результатов игры в Google Таблицу.
 * Установка описана в RESULTS.md, раздел «Таблица результатов».
 * Скрипт открывается из самой таблицы: Расширения → Apps Script.
 */
const SHEET = 'Результаты'
const HEAD = [
  'ключ', 'время', 'группа', 'имя', 'id игрока', 'тип', 'уровень', 'финал', 'сумма очков',
  'диверсификация', 'проявленность', 'наука', 'деньги без разрывов', 'права', 'команда', 'разработка в деле',
  'решение 1', 'решение 2', 'решение 3', 'решение 4', 'решение 5', 'решение 6', 'решение 7',
  'вопрос: две цены', 'вопрос: уязвимость', 'вопрос: второй источник', 'вопрос: что оставите себе',
  'данные (JSON)',
]

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet()
  let sh = ss.getSheetByName(SHEET)
  if (!sh) {
    sh = ss.insertSheet(SHEET)
    sh.appendRow(HEAD)
    sh.setFrozenRows(1)
  }
  return sh
}

const LIVE = 'Ход игры'
const LIVE_HEAD = ['id игрока', 'время', 'группа', 'имя', 'шаг', 'название шага', 'деньги', 'данные (JSON)']
function live_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet()
  let sh = ss.getSheetByName(LIVE)
  if (!sh) {
    sh = ss.insertSheet(LIVE)
    sh.appendRow(LIVE_HEAD)
    sh.setFrozenRows(1)
  }
  return sh
}
const safe_ = (value) => (typeof value === 'string' && /^[\s]*[=+@-]/.test(value) ? "'" + value : value)
function saveProgress_(p) {
  const row = [p.player.id, p.at, p.player.group, p.player.name, p.step, p.stepName, p.balance, JSON.stringify(p)].map(safe_)
  const sh = live_()
  const ids = sh.getRange(1, 1, Math.max(1, sh.getLastRow()), 1).getValues().map((x) => x[0])
  const at = ids.indexOf(p.player.id)
  if (at > 0) sh.getRange(at + 1, 1, 1, row.length).setValues([row])
  else sh.appendRow(row)
}

function doPost(e) {
  const lock = LockService.getScriptLock()
  lock.waitLock(20000)
  try {
    const p = JSON.parse(e.postData.contents)
    if (p.kind === 'progress') {
      saveProgress_(p)
      return ContentService.createTextOutput('ok')
    }
    const sc = p.scores || {}
    const r = p.reflection || {}
    const d = p.decisions || []
    const key = (p.player && p.player.id) + '|' + p.kind
    const row = [
      key, p.at, p.player.group, p.player.name, p.player.id, p.kind, p.level, p.ending, p.total,
      sc.divers, sc.visible, sc.science, sc.buffer, sc.rights, sc.team, sc.impl,
      d[0], d[1], d[2], d[3], d[4], d[5], d[6],
      r.prices || '', r.weak || '', r.second || '', r.keep || '',
      JSON.stringify(p.raw || {}),
    ]
    // Пользовательский текст должен остаться текстом в ячейках.
    const values = row.map(value =>
      typeof value === 'string' && /^[\s]*[=+@-]/.test(value) ? "'" + value : value)
    const sh = sheet_()
    const keys = sh.getRange(1, 1, Math.max(1, sh.getLastRow()), 1).getValues().map((x) => x[0])
    const at = keys.indexOf(key)
    if (at > 0) sh.getRange(at + 1, 1, 1, row.length).setValues([values])
    else sh.appendRow(values)
    return ContentService.createTextOutput('ok')
  } finally {
    lock.releaseLock()
  }
}

/** Для страницы ведущего: ?action=list&key=КЛЮЧ&group=КОД. Ключ задаётся в свойствах скрипта: HOST_KEY. */
function doGet(e) {
  const want = PropertiesService.getScriptProperties().getProperty('HOST_KEY')
  const q = (e && e.parameter) || {}
  if (q.action !== 'list' || !want || q.key !== want) {
    return ContentService.createTextOutput('ok')
  }
  const sh = sheet_()
  const rows = sh.getDataRange().getValues().slice(1)
  const out = rows
    .filter((r) => !q.group || String(r[2]).toUpperCase() === String(q.group).toUpperCase())
    .map((r) => ({
      at: r[1], group: r[2], name: r[3], id: r[4], kind: r[5], level: r[6], ending: r[7], total: r[8],
      scores: { divers: r[9], visible: r[10], science: r[11], buffer: r[12], rights: r[13], team: r[14], impl: r[15] },
      decisions: r.slice(16, 23),
      reflection: { prices: r[23], weak: r[24], second: r[25], keep: r[26] },
      raw: (() => { try { return JSON.parse(r[27]) } catch (_) { return {} } })(),
    }))
  live_()
    .getDataRange()
    .getValues()
    .slice(1)
    .filter((r) => !q.group || String(r[2]).toUpperCase() === String(q.group).toUpperCase())
    .forEach((r) => {
      try {
        out.push(JSON.parse(r[7]))
      } catch (_) {}
    })
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON)
}
