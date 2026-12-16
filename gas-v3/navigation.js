// Суммы задаются в целых долларах. Сначала проверяем всю строку, затем убираем разделители тысяч.
export function parseDollars(value) {
  if (!/^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)$/.test(value)) return null
  const amount = Number(value.replace(/[ \u00a0\u202f]/g, ''))
  return Number.isSafeInteger(amount) ? amount : null
}

// Порядок листов может измениться при возврате к выбору источников.
export function contractIndex(previous, documents, amounts = {}) {
  if (!previous?.documents) return 0
  const changed = documents.findIndex((id, i) =>
    previous.documents[i] !== id || (previous.amounts && previous.amounts[id] !== amounts[id]),
  )
  if (changed >= 0) return changed
  const index = documents.indexOf(previous.current)
  return index < 0 ? documents.length - 1 : index
}
