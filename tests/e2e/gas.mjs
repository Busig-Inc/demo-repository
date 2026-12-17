import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { TALK } from '../../gas-v3/prologue.js'
import { storageKey } from '../../gas-v3/config.js'
import { CASE } from '../../gas-v3/real.js'
import { model } from '../../gas-v3/model.js'
import { verdict } from '../../gas-v3/verdict.js'
const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {})
const base = process.env.BASE || 'http://127.0.0.1:4173/'
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
page.setDefaultTimeout(4500)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('response', (r) => { if (r.status() >= 400) errors.push(r.url()) })
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
await page.route('**/*', (route) => route.request().method() === 'POST' ? route.fulfill({ status: 204 }) : route.continue())

const button = (a) => page.locator(`[data-a="${a}"]:visible`).first()
const saveKey = storageKey('gas.v3', new URL(base).pathname)
const reflectionKey = storageKey('reflection', new URL(base).pathname)
const state = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), saveKey)
const restore = async (s) => {
  await page.evaluate(([key, data]) => localStorage.setItem(key, JSON.stringify(data)), [saveKey, s])
  await page.reload()
}
// Разветвления проходят через кнопки игры. Снимки состояния используются только на общих развилках.
async function play(actions) {
  await page.evaluate((list) => {
    for (const action of list) {
      const area = document.querySelector('dialog[open]') || document
      const b = [...area.querySelectorAll('button[data-a]')].find(
        (b) => b.dataset.a === action && b.getClientRects().length,
      )
      if (!b || b.disabled) throw Error(action + ' недоступно · ' + area.innerText?.slice(-170))
      b.click()
      for (const el of document.querySelectorAll('main,footer,dialog[open]')) {
        if (el.scrollWidth > el.clientWidth + 1) throw Error(action + ' · переполнение ' + el.tagName)
      }
    }
  }, actions.split(' ').filter(Boolean))
  assert.deepEqual(errors, [])
}
async function questions() {
  const keys = await page.locator('[data-a^="qa:"]').evaluateAll((els) => els.map((b) => b.dataset.a))
  await play(keys.join(' '))
}
async function prepare(ids, pick = 0) {
  await play('view:list ' + ids.map((key) => 'visits:' + key).join(' '))
  for (const id of ids) {
    await play('next ask:0 ask:1 ' + (id === 'lena' ? 'pickopt:' + pick : '') + ' note close')
  }
  assert.deepEqual((await state()).done, ids)
  await play('next')
  await questions()
}
const production = 'Собственное производство'
const joint = 'Совместное предприятие'
const science = 'Время для исследований'
const dead = 'Лаборатория распадается и переоформляется в R&D-отдел компании'
const matrix = [
  ['inv industry', 3870, production, { obstacle: 'wait', inv: 'terms:free', industry: 'terms:open', work: 5 }],
  ['loan', 9240, production],
  ['loan', 40, production, { growth: 'self' }],
  ['loan', 18576, 'Лаборатория на роялти', { plan: 'secret', growth: 'license' }],
  ['loan', 39040, 'Технология у партнёра', { plan: 'secret', growth: 'transfer' }],
  ['loan', 5384, joint, { plan: 'patent abroad', growth: 'major' }],
  ['loan', 8624, joint, { plan: 'patent abroad', growth: 'minor' }],
  ['loan', 19740, production, { plan: 'buyers', crisis: 'market' }],
  ['loan', 15240, production, { crisis: 'help' }],
  ['loan', 15544, production, { crisis: 'price' }],
  ['industry', 28500, 'Выход из бизнеса', { plan: 'patent', crisis: 'sell' }],
  ['grant orders', 19800, production, { plan: 'talk next', crisis: 'research' }],
  ['science', 300, science],
  ['inv', 390, science, { inv: 'terms:rights terms:free', crisis: 'stop' }],
  ['inv', -5550, dead],
  ['inv', -3342, dead, { crisis: 'price' }],
  ['inv', 450, production, { crisis: 'help' }],
]
function choices(group, keys) {
  return keys ? keys.split(' ').map((k) => group + ':' + k).join(' ') : ''
}
async function checkCoverLayout() {
  const issues = await page.locator('.cover').evaluate(async (cover) => {
    await document.fonts.ready
    const text = cover.querySelector('p').getBoundingClientRect()
    const issues = []
    for (const button of cover.querySelectorAll('button')) {
      const box = button.getBoundingClientRect()
      if (box.left < text.left - 1 || box.right > text.right + 1) issues.push(button.innerText)
    }
    const photo = getComputedStyle(cover, '::before')
    if (photo.position === 'absolute') {
      const edge = cover.getBoundingClientRect().right - parseFloat(photo.right) - parseFloat(photo.width)
      if (cover.firstElementChild.getBoundingClientRect().right > edge + 1) issues.push('Фото под текстом')
    }
    return issues
  })
  assert.deepEqual(issues, [], 'Нарушены границы текстовой колонки')
}
async function checkMapLayout() {
  const viewport = page.viewportSize()
  await play('view:map')
  for (const [width, height] of [[1366, 768], [1200, 480], [854, 350], [320, 568]]) {
    await page.setViewportSize({ width, height })
    const layout = await page.evaluate(async () => {
      await document.fonts.ready
      const logo = document.querySelector('header strong')
      const pins = [...document.querySelectorAll('.mapimg .pin')].map((el) => el.getBoundingClientRect())
      return {
        count: pins.length,
        overlap: pins.some((a, i) => pins.slice(i + 1).some((b) =>
          a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top,
        )),
        logoFits: logo.scrollWidth <= logo.clientWidth + 1,
      }
    })
    assert.deepEqual(layout, { count: 8, overlap: false, logoFits: true }, 'Карта ' + width)
  }
  await page.setViewportSize(viewport)
}
async function checkIntroScroll() {
  const cue = page.locator('footer .scroll-cue')
  await cue.waitFor({ state: 'visible' })
  const button = page.locator('footer .primary')
  const visible = await button.evaluate((el) => {
    const b = el.getBoundingClientRect()
    const pane = document.querySelector('main').getBoundingClientRect()
    return b.top >= pane.bottom && b.bottom <= innerHeight &&
      [b.left + 5, b.right - 5].every((x) => document.elementFromPoint(x, b.top + b.height / 2)?.closest('button') === el)
  })
  assert.ok(visible, 'Нижняя кнопка перекрыта')
  await cue.click()
  await page.waitForFunction(() => document.querySelector('main').scrollTop > 0)
  await page.locator('main').evaluate((el) => el.scrollTo({ top: el.scrollHeight, behavior: 'instant' }))
  await cue.waitFor({ state: 'hidden' })
}
async function checkDocuments() {
  await play('book')
  const styles = await page.locator('.asks .doc, .inbox .doc, dialog .doc').evaluateAll((cards) =>
    cards.map((card) => {
      const style = getComputedStyle(card)
      return [style.backgroundColor, style.border, style.borderRadius, style.padding, style.boxShadow]
    }),
  )
  assert.ok(await page.locator('dialog .doc').count() > 0)
  assert.ok(await page.locator('.asks .doc').count() > 0)
  for (const style of styles) assert.deepEqual(style, styles[0])
  await play('close')
}
async function route(sources, bank, ending, opts = {}) {
  const pure = sources === 'science'
  await play(choices('funds', sources) + ' next')
  await questions()
  await play('next')
  if (!pure) {
    await play('obstacle:' + (opts.obstacle || 'teach'))
    for (const k of sources.split(' ')) {
      assert.match(await button('next').innerText(), /следующему договору/)
      await play('next')
      assert.equal((await state()).contractView.current, k)
      if (opts[k]) await play(opts[k])
    }
  }
  await play('next')
  assert.equal((await state()).page, 4)
  await questions()
  await play('next ' + (pure ? '' : 'work:' + (opts.work || 3)) + (opts.hire ? ' hire' : '') + ' next page:5')
  await questions()
  await play('next ' + choices('plan', opts.plan) + ' next')
  await questions()
  await play('next growth:' + (opts.growth || 'stay') + ' next page:7')
  await questions()
  await play('next ' + choices('crisis', opts.crisis || 'none') + ' next' + (opts.crisis ? '' : ' page:8'))
  const s = await state()
  const m = model(s)
  assert.equal(s.page, 8)
  assert.equal(await page.innerText('h1'), ending || verdict(m, s).ending)
  await checkCoverLayout()
  if (bank === 9240) {
    const original = page.viewportSize()
    for (const [width, height] of [[2560, 1257], [801, 780], [320, 568]]) {
      await page.setViewportSize({ width, height })
      await page.reload()
      await checkCoverLayout()
    }
    await page.setViewportSize(original)
  }
  await play('reports')
  assert.equal(await page.locator('dialog tbody tr').count(), 8)
  await play('close next next')
  for (let i = 1; i <= 7; i++) await play('detail:' + i + ' close')
  await play('next')
  const rows = await page.locator('main .row.total').first().locator('..').locator('.row strong').allTextContents()
  const dollars = rows.map((r) => Number(r.replace('−', '-').replace(/[\s$]/g, '')))
  const shown = dollars.pop()
  assert.equal(shown, bank ?? Math.round(m.bank), sources + ' ' + JSON.stringify(opts))
  assert.equal(dollars.reduce((a, b) => a + b, 0), shown)
  if (await button('gap').count()) await play('gap close')
  await play('next')
  assert.equal(await page.locator('.verdict .row').count(), 7)
  if (bank === 3870) {
    const file = page.waitForEvent('download')
    await play('refl:file')
    const result = JSON.parse(await readFile(await (await file).path(), 'utf8'))
    assert.equal(result.total, 9)
    assert.equal(result.decisions.length, 7)
    assert.equal(Object.keys(result.scores).length, 7)
  }
  await play('next ' + 'next '.repeat(CASE.length))
  assert.equal(await page.locator('textarea').count(), 2)
  await play('refl:send')
  assert.match(await page.innerText('main'), /Напишите хотя бы один ответ/)
  await page.locator('textarea').first().fill('Проверить риски')
  await play('refl:send next')
  assert.equal((await state()).page, 12)
  await page.reload()
  assert.match(await page.innerText('h1'), /Вы прошли кейс/)
  await checkCoverLayout()
  await play('restart reset')
  assert.equal((await state()).page, 0)
  assert.deepEqual((await state()).funds, [])
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), reflectionKey), null)
  console.log('OK', sources, shown, verdict(m, s).ending)
}

try {
  await page.goto(base)
  const entry = (k) => page.locator('[data-e="' + k + '"]').click()
  await entry('login')
  assert.equal(await page.locator('.warn').count(), 2)
  await page.fill('[name=name]', 'Тест')
  await page.check('[name=consent]')
  await entry('login')
  await page.locator('[data-id="insulin"]').click()
  assert.ok(await page.locator('.v1drawer button').isDisabled())
  await page.locator('[data-id="gas"]').click()
  await entry('case')
  const viewport = page.viewportSize()
  await page.setViewportSize({ width: 1366, height: 640 })
  for (let step = 1; step <= 4; step++) {
    if (step === 1 || step === 3) await checkIntroScroll()
    await entry('next')
  }
  for (const [width, height] of [[1366, 640], [320, 568]]) {
    await page.setViewportSize({ width, height })
    await button('allcases').click()
    await entry('skip')
    await checkIntroScroll()
    assert.ok(await page.locator('footer [data-a="medone"]').isVisible())
  }
  await page.setViewportSize(viewport)
  const intro = await state()
  for (const [a] of TALK[0][1].entries()) {
    for (const [b] of TALK[1][1].entries()) {
      for (const [c] of TALK[2][1].entries()) {
        if (a === 2 && (b || c)) continue
        await restore(intro)
        await play('medone tin talk:' + a + (a === 2 ? '' : ' talk:' + b + ' talk:' + c) + ' next')
        assert.equal(model(await state()).days, c ? 4 : 10)
      }
    }
  }
  await play('next next next next next next next page:5 next next next next page:7 next crisis:none next page:8')
  assert.equal((await state()).page, 8)
  await restore(intro)
  await play('medone tin talk:0 talk:0 talk:0 next')
  const prep = await state()
  await checkMapLayout()
  await prepare(['pavel', 'early', 'lawyer'])
  await checkDocuments()
  await play('fork:own guess:bank guessdone funds:loan')
  const cash = page.locator('[data-cash=loan]')
  for (const value of ['60.00', '60,00', '-6000', '6e3', '6000abc', '5999', '6001', '0', '6 000', '6\u00a0000', '6\u202f000']) {
    await cash.fill(value)
    const valid = value.replace(/\s/g, '') === '6000'
    assert.equal(await button('next').isEnabled(), valid, value)
    assert.equal(await cash.inputValue(), value)
    if (!valid) assert.notEqual((await state()).amount.loan, 6000)
  }
  await play('next next')
  const equip = button('obstacle:equip')
  await equip.focus()
  await page.keyboard.press('Enter')
  assert.equal(await page.evaluate(() => document.activeElement.dataset.a), 'obstacle:equip')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.dataset.a), 'obstacle:wait')
  await page.keyboard.press('Shift+Tab')
  assert.equal(await page.evaluate(() => document.activeElement.dataset.a), 'obstacle:equip')
  await play('next years:5 delay')
  await page.reload()
  assert.equal(await page.locator('[data-document]:visible').getAttribute('data-document'), 'loan')
  assert.equal((await state()).years, 5)
  assert.equal((await state()).delay, true)
  assert.match(await page.innerText('main'), /405/)
  await play('next back')
  assert.equal((await state()).contractView.current, 'loan')
  for (const pick of [1, 2, 0]) {
    await restore(prep)
    await prepare(['uni', 'expo', 'lena', 'check'], pick)
  }
  await play('fork:arkady guess:bank guessdone')
  const checkpoint = await state()
  await play('funds:inv funds:industry')
  for (const [value, valid] of [['2999', false], ['3000', true], ['4200', true], ['4201', false]]) {
    await page.locator('[data-cash=inv]').fill(value)
    assert.equal(await button('next').isEnabled(), valid)
  }
  await restore(checkpoint)
  await play('funds:inv funds:industry next next obstacle:teach next next next')
  assert.match(await page.innerText('dialog'), /противоречат/)
  await play('close back funds:industry funds:orders next next')
  assert.equal((await state()).contractView.current, 'orders')
  await restore(prep)
  await play('agenda visits:pavel visits:early task:early')
  assert.match(await page.innerText('dialog'), /Сначала другая встреча/)
  await play('task:pavel ask:0 note close')
  assert.deepEqual((await state()).done, ['pavel'])
  await restore(checkpoint)
  await play('funds:loan next next obstacle:teach next next next work:3 next page:5 next plan:secret back work:3 next page:5')
  assert.deepEqual((await state()).plan, ['secret'])
  await play('back work:7')
  assert.deepEqual((await state()).plan, [])
  for (const row of matrix) {
    await restore(checkpoint)
    await route(...row)
  }
  await restore(checkpoint)
  await route('loan', null, 'Исследование остановлено', { work: 3, hire: true })
  const funds = ['inv', 'industry', 'grant', 'loan', 'orders']
  for (const first of funds) {
    for (const second of funds) {
      if (first === second || [first, second].sort().join() === 'inv,loan') continue
      await restore(checkpoint)
      await route(first + ' ' + second, null, null, {
        inv: 'terms:free terms:half',
        industry: 'terms:open terms:publish',
        orders: 'orders:small',
        loan: 'years:5 delay',
        grant: 'grant:world',
        work: 7,
        hire: true,
        obstacle: 'equip',
        crisis: 'help',
      })
    }
  }
  const responses = ['price', 'market', 'help', 'research', 'stop', 'sell']
  for (const [i, a] of responses.entries()) {
    for (const b of responses.slice(i + 1)) {
      if (['stop', 'sell'].includes(b) && ['price', 'market', 'stop'].includes(a)) continue
      await restore(checkpoint)
      await route('loan', null, null, { plan: 'buyers reserve', crisis: a + ' ' + b })
    }
  }
  await restore(prep)
  await prepare(['pavel', 'early'])
  await play('fork:own guess:grant guessdone')
  await route('grant loan', null, null, { grant: 'grant:applied', work: 5 })
  for (const [width, height] of [[320, 568], [360, 740], [390, 844]]) {
    await page.setViewportSize({ width, height })
    await restore(prep)
    assert.ok(await button('visits:pavel').isVisible())
    await page.locator('.scroll-cue').click()
    await page.waitForFunction(() => document.querySelector('main').scrollTop > 0)
    await button('view:map').click()
    assert.equal(await page.locator('.pin span:visible').count(), 0)
    await page.locator('[data-w="place:lab"]').click()
    await button('visits:pavel').click()
    assert.deepEqual((await state()).visits, ['pavel'])
    await restore(checkpoint)
    await button('funds:loan').click()
    const layout = await page.evaluate(() => {
      const main = document.querySelector('main')
      const table = main.querySelector('.table-scroll')
      table.scrollLeft = 240
      return {
        fits: main.scrollWidth <= main.clientWidth + 1,
        prices: [...main.querySelectorAll('.estimate strong')].every((el) => el.getBoundingClientRect().right <= innerWidth),
        table: table.scrollLeft > 0 && Math.abs(table.querySelector('th').getBoundingClientRect().left - table.getBoundingClientRect().left) < 2,
      }
    })
    assert.deepEqual(layout, { fits: true, prices: true, table: true })
    await play('next next obstacle:teach next years:5 delay')
    await page.reload()
    assert.ok(await button('years:5').isVisible())
    await play('next next')
    assert.ok(await button('work:7').isVisible())
    console.log('Mobile OK', width, height)
  }
  assert.deepEqual(errors, [])
} catch (err) {
  console.error((await state())?.page, await page.locator('body').innerText().then((s) => s.slice(-600)), errors)
  throw err
} finally {
  await browser.close()
}
