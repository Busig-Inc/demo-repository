// Вход и знакомство. Подключается одной строкой в game.js (см. ИНСТРУКЦИЯ_РАЗРАБОТЧИКУ.md).
// Кнопки здесь используют data-e, поэтому обработчик игры (button[data-a]) их не видит.
import { E } from './entry.texts.js'
import { storageKey } from './config.js'
import { atlasHtml, atlasSelect, atlasZoom } from './atlas.js'
import { resourceRoot } from './resources.js'
import {
  worldState,
  worldTabs,
  worldBody,
  worldSeen,
  worldTotal,
  worldClick,
  focusPerson,
} from './world.js'

const PLAYER = storageKey('player')
const DONE = storageKey('onboarded')

export const getPlayer = () => {
  try {
    const p = JSON.parse(localStorage.getItem(PLAYER))
    return p?.name ? p : null
  } catch {
    return null
  }
}
const onboarded = () => {
  try {
    return localStorage.getItem(DONE) === '1'
  } catch {
    return false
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
const bars = (n, total) =>
  `<div class="bars">${Array.from({ length: total }, (_, i) => `<i class="${i < n ? 'fill' : ''}"></i>`).join('')}</div>`
const uid = () => Math.random().toString(36).slice(2, 10)

export function normalizeGroup(v) {
  return String(v || '')
    .toUpperCase()
    .replace(/\s+/g, '')
}
export function validate({ name, group, consent }) {
  const n = String(name || '').trim()
  const g = normalizeGroup(group)
  const err = {}
  if (n.length < 2 || n.length > 30) err.name = E.login.errName
  if (g && !/^[A-ZА-ЯЁ0-9]{3,12}$/.test(g)) err.group = E.login.errGroup
  if (!consent) err.consent = E.login.errConsent
  return { err, name: n, group: g }
}

/** Кнопка с именем игрока для шапки. */
export const playerChip = () => {
  const p = getPlayer()
  if (!p) return ''
  return `<button data-a="signout" class="player" title="Сменить игрока"><b>${esc(p.name)}</b>${p.group ? ` · ${esc(p.group)}` : ''}</button>`
}

/** Содержимое окна «Как играть». Кнопка data-a="helpfull" в game.js. */
export const helpBody = () => {
  const st = E.steps
  return (
    `<p>${esc(st[0].text)}</p>` +
    `<h3>${esc(st[1].title)}</h3><ul>${st[1].points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` +
    `<h3>${esc(st[2].title)}</h3><ul>${st[2].points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` +
    `<h3>Что означают подписи в игре</h3>${E.help.ui.map(([n, d]) => `<div class="row"><span>${esc(n)}</span><strong>${esc(d)}</strong></div>`).join('')}` +
    `<div class="chips"><button data-e="again" class="link">${E.help.again}</button></div>`
  )
}

/** Окно подтверждения смены игрока. */
export const signOutBody = () =>
  `<p>${E.player.outText}</p><div class="chips"><button data-e="signout" class="primary">${E.player.outYes}</button><button data-e="close" class="quiet">Отмена</button></div>`

export function signOut(keys) {
  try {
    localStorage.removeItem(PLAYER)
    localStorage.removeItem(DONE)
    keys.forEach((k) => localStorage.removeItem(k))
  } catch {}
  location.reload()
}

/**
 * gate(root, modal, start): если игрок вошёл и прошёл знакомство, сразу вызывает start().
 * Иначе показывает вход и знакомство в том же каркасе (шапка, сцена, подвал).
 * Команды data-e="again" и data-e="signout" обрабатывает handleEntryClick, он подключается в game.js.
 */
export function gate(root, start, { force = false } = {}) {
  const player = getPlayer()
  if (player && onboarded() && !force) return start()
  let step = player ? 1 : 0 // 0 — вход, 1..4 — знакомство
  let form = {
    name: player?.name || '',
    group: player?.group || '',
    consent: !!player,
  }
  let errors = {}
  Object.assign(worldState(), {
    tab: 'map',
    place: null,
  })
  let atlasDone = false // карта мира кейсов показывается после входа
  const total = E.steps.length + 1 // последний шаг: мир игры

  const frame = (main, footer) => {
    root.innerHTML = `<header><strong>Архитектура финансирования</strong><span>Кейс 01 · Особо чистый газ</span><div class="progress">${step === 0 ? 'Вход' : 'Знакомство'}${bars(step, total)} ${step} / ${total}</div></header>
 <main><article>${main}</article></main>
 <footer>${footer}</footer>`
  }
  const foot = (left, right) => `${left}<span></span>${right}`

  function draw() {
    root.classList.remove('bleed')
    if (step === 0) {
      const L = E.login
      root.classList.add('bleed')
      root.innerHTML = `<div class="v1stage"><div class="v1pan"></div><main class="v1start">
<img src="${resourceRoot}../logo/logo-stacked.svg" alt="Архитектура финансирования">
<p class="tl">${L.tagline}</p>
<form data-e="form" class="v1form">
<label>${L.name}<input name="name" autocomplete="off" maxlength="30" placeholder="${L.namePh}" value="${esc(form.name)}" aria-invalid="${!!errors.name}"></label>
<small class="hint">${errors.name ? `<span class="warn">${errors.name}</span>` : L.nameHint}</small>
<label>${L.group}<input name="group" autocomplete="off" maxlength="12" placeholder="${L.groupPh}" value="${esc(form.group)}" aria-invalid="${!!errors.group}"></label>
<small class="hint">${errors.group ? `<span class="warn">${errors.group}</span>` : L.groupHint}</small>
<label class="check"><input type="checkbox" name="consent" ${form.consent ? 'checked' : ''}> <span>${L.consent}</span></label>
<details class="privacy"><summary>${L.consentMore}</summary><p>${L.privacy}</p></details>
${errors.consent ? `<small class="hint warn cerr" role="alert">${errors.consent}</small>` : ''}
</form>
<button data-e="login" class="v1go">${L.next}</button>
</main></div>`
      return
    }
    if (step === 1 && !atlasDone) {
      root.classList.add('bleed')
      root.innerHTML = atlasHtml()
      // Кнопка стоит в одном столбике с «Назад» и масштабом, поэтому не наезжает на них.
      if (onboarded())
        root
          .querySelector('.v1tools')
          ?.insertAdjacentHTML(
            'beforeend',
            '<button data-e="skip" class="v1btn">Пропустить знакомство</button>',
          )
      return
    }
    if (step === total) {
      root.innerHTML = `<header class="whead"><strong>Мир игры</strong>${worldTabs()}<div class="progress">Шаг ${step} из ${total}${bars(step, total)}</div></header>
 <main class="wmain">${worldBody()}</main>
 <footer><button data-e="back" class="quiet"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12H3m7-7-7 7 7 7"/></svg>${E.nav.back}</button><span class="wcount">Осмотрено отделов: ${worldSeen()} из ${worldTotal}</span><button data-e="next" class="primary">${E.nav.start}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h18m-7-7 7 7-7 7"/></svg></button></footer>`
      return
    }
    const s = E.steps[step - 1]
    let body = ''
    if (s.points)
      body = `<ul class="points">${s.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`
    if (s.cast)
      body = `<div class="castlist">${s.cast.map(([n, d]) => `<div class="row"><span>${esc(n)}</span><strong>${esc(d)}</strong></div>`).join('')}</div>${s.outcome ? `<p>${esc(s.outcome)}</p>` : ''}`
    frame(
      `<div class="cover ${s.art}"><div>${s.tag ? `<span class="tag">${s.tag}</span>` : `<span class="tag">Шаг ${step} из ${total}</span>`}<h1>${s.title}</h1>${s.text ? `<p>${esc(s.text)}</p>` : ''}${s.quote ? `<blockquote>${esc(s.quote)}</blockquote>` : ''}${body}</div></div>`,
      foot(
        `<button data-e="back" class="quiet"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12H3m7-7-7 7 7 7"/></svg>${E.nav.back}</button>${onboarded() ? `<button data-e="skip" class="link">${E.nav.skip}</button>` : ''}`,
        `<button data-e="next" class="primary">${step === total ? E.nav.start : E.nav.next}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h18m-7-7 7 7-7 7"/></svg></button>`,
      ),
    )
  }

  const readForm = () => {
    const f = root.querySelector('form[data-e="form"]')
    if (!f) return
    form = {
      name: f.elements.name.value,
      group: f.elements.group.value,
      consent: f.elements.consent.checked,
    }
  }
  const finish = () => {
    try {
      localStorage.setItem(DONE, '1')
    } catch {}
    root.classList.remove('bleed')
    root.removeEventListener('click', onClick)
    root.removeEventListener('keydown', onKey)
    root.removeEventListener('change', onChange)
    start()
  }
  function login() {
    readForm()
    const v = validate(form)
    errors = v.err
    if (Object.keys(errors).length) {
      draw()
      root.querySelector('input[aria-invalid="true"], input[name=consent]')?.focus()
      return
    }
    try {
      const old = getPlayer()
      localStorage.setItem(
        PLAYER,
        JSON.stringify({
          id: old?.id || uid(),
          name: v.name,
          group: v.group,
          at: new Date().toISOString(),
        }),
      )
    } catch {}
    step = 1
    draw()
  }
  function goBack() {
    if (step === 1 && atlasDone === false) {
      if (player && onboarded()) return finish()
      step = 0
    } else if (step === 1) atlasDone = false
    else step -= 1
    draw()
  }
  function onClick(e) {
    if (worldClick(e)) {
      const key = e.target.closest('[data-w]').dataset.w
      const offset = root.querySelector('header')?.scrollLeft || 0
      draw()
      root.querySelector('header').scrollLeft = offset
      const target = key.startsWith('place:') ? root.querySelector('.wclose')
        : [...root.querySelectorAll('[data-w]')].find((b) => b.dataset.w === key)
      target?.focus({ preventScroll: false })
      focusPerson(e, root)
      return
    }
    const b = e.target.closest('button[data-e]')
    if (!b) return
    const act = b.dataset.e
    if (act === 'login') return login()
    if (act === 'zoom') {
      atlasZoom(b.dataset.id)
      return draw()
    }
    if (act === 'pt') {
      atlasSelect(b.dataset.id)
      draw()
      return root.querySelector(`[data-e="pt"][data-id="${b.dataset.id}"]`)?.focus()
    }
    if (act === 'case') {
      atlasDone = true
      return draw()
    }
    if (act === 'next') {
      if (step === total) return finish()
      step += 1
      return draw()
    }
    if (act === 'back') return goBack()
    if (act === 'skip') return finish()
  }
  const onChange = (e) => {
    if (e.target.name === 'consent' && e.target.checked)
      root.querySelector('.cerr')?.remove()
  }
  const onKey = (e) => {
    if (e.key === 'Escape' && step === 1 && !atlasDone) {
      e.preventDefault()
      return goBack()
    }
    if (
      e.key === 'Enter' &&
      step === 0 &&
      e.target.matches('input[type="text"], input:not([type])')
    ) {
      e.preventDefault()
      login()
    }
  }
  root.addEventListener('click', onClick)
  root.addEventListener('keydown', onKey)
  root.addEventListener('change', onChange)
  draw()
  const first = root.querySelector('input[name="name"]')
  if (first) first.focus()
}
