import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch(
  process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {},
)
const base = process.env.BASE || 'http://127.0.0.1:4173/'
const routes = [
  [
    'Совместное предприятие',
    'visits:check visits:uni next answer:0 close next answer:0 close',
    'funds:inv next terms:rights terms:free next next plan:patent plan:abroad plan:buyers plan:reserve next growth:major next crisis:market crisis:price',
  ],
  [
    'Исследования',
    'rush:yes next visits:pavel next answer:0 answer:1 answer:2 answer:3 close',
    'funds:science next next next plan:reserve next next crisis:none next page:8',
  ],
  [
    'Лицензия',
    'visits:check next answer:0 close',
    'funds:loan next years:5 delay next work:7 next plan:secret next growth:license next crisis:help',
  ],
  [
    'Партнёр',
    'visits:expo next answer:0 close',
    'funds:industry next terms:publish terms:open next work:7 next plan:talk next growth:self next crisis:stop',
  ],
  [
    'Грант и заказы',
    'visits:early next answer:0 answer:1 answer:2 answer:3 close',
    'funds:grant funds:orders next grant:world orders:small next hire next next next crisis:sell',
  ],
  [
    'Продажа прав',
    'visits:check next answer:0 close',
    'funds:science next next next plan:secret next growth:transfer next crisis:help',
  ],
]
try {
  for (const [name, prep, route] of routes) {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    p.setDefaultTimeout(4000)
    await p.goto(new URL('gas-v3/', base).href)
    const run = async (str) => {
      for (const a of str.split(' ')) {
        await p
          .locator('[data-a="' + a + '"]')
          .first()
          .click()
        assert.equal(
          await p.evaluate(
            () =>
              document.querySelector('main').scrollWidth >
              document.querySelector('main').clientWidth,
          ),
          false,
          a,
        )
      }
    }
    if (!prep.startsWith('rush')) await run('next')
    await run(prep + ' next line:2 line:0 line:1 line:3 ' + route)
    if (!route.endsWith('page:8')) await run('next')
    await run('next detail:6 next page:12')
    await p.reload()
    await run('next')
    assert.equal(await p.innerText('h1'), 'Итоги лаборатории')
    await run('next')
    assert.equal(await p.innerText('h1'), 'Сравнение с историей')
    await run('next restart reset')
    assert.equal(await p.locator('h1').textContent(), 'Особочистый газ')
    assert.deepEqual(errors, [])
    await p.close()
    console.log('OK', name)
  }
} finally {
  await browser.close()
}
