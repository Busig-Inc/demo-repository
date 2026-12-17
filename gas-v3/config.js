// Настройки отправки результатов. Пока sheetUrl пустой, результаты остаются в браузере игрока
// и их можно скачать файлом. Адрес выдаёт Google Apps Script (см. google-apps-script.gs).
export const CONFIG = {
  sheetUrl: '',
}

// Две версии на одном домене GitHub Pages не должны менять сохранения друг друга.
export function isV2(path = globalThis.location?.pathname || '') {
  return /\/v2\/(?:gas-v3\/)?(?:index\.html)?$/.test(path)
}

export function storageKey(name, path) {
  return (isV2(path) ? 'afg.v2.' : 'afg.') + name
}
