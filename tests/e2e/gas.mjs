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
    'visits:check visits:uni next ask:0 ask:1 note close next ask:0 ask:1 note close',
    'funds:inv next terms:rights terms:free next next plan:patent plan:abroad plan:buyers plan:reserve next growth:major next crisis:market crisis:price',
  ],
  [
    'Исследования',
    'rush:yes next visits:pavel next ask:0 ask:1 note close',
    'funds:science next next next plan:reserve next next crisis:none next page:8',
  ],
  [
    'Лицензия',
    'visits:check next ask:0 ask:1 note close',
    'funds:loan next years:5 delay next work:7 next plan:secret next growth:license next crisis:help',
  ],
  [
    'Партнёр',
    'visits:expo next ask:0 ask:1 note close',
    'funds:industry next terms:publish terms:open next work:7 next plan:talk next growth:self next crisis:stop',
  ],
  [
    'Грант и заказы',
    'visits:early next ask:0 ask:1 note close',
    'funds:grant funds:orders next grant:world sheet:1 orders:small next hire next next next crisis:sell',
  ],
  [
    'Продажа прав',
    'visits:check next ask:0 ask:1 note close',
    'funds:science next next next plan:secret next growth:transfer next crisis:help',
  ],
]
try {
  for (const [name, prep, route] of routes) {
    const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    p.setDefaultTimeout(4000)
    await p.addInitScript(() => {
      localStorage.setItem(
        'afg.player',
        JSON.stringify({ id: 'test', name: 'Тест', group: '', at: '' }),
      )
      localStorage.setItem('afg.onboarded', '1')
    })
    await p.goto(new URL('gas-v3/', base).href)
    const run = async (str) => {
      for (const a of str.split(' ')) {
        if (a.startsWith('visits:')) {
          const place = {
            check: 'analysis',
            uni: 'admin',
            pavel: 'lab',
            early: 'fund',
            expo: 'expo',
          }[a.split(':')[1]]
          await p.locator('[data-w="place:' + place + '"]').click()
        }
        await p
          .locator('[data-a="' + a + '"]:visible')
          .first()
          .click()
        if (a.startsWith('ask:')) await p.locator('[data-a=resume]').click()
        if (a === 'next') {
          const transition = p.locator(
            'dialog[open] [data-a="page:5"],dialog[open] [data-a="page:7"]',
          )
          if (await transition.count()) await transition.click()
        }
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
    // вступление: разговор с Аркадием. Поспешное согласие даёт 4 дня на подготовку.
    const rushed = prep.startsWith('rush:yes')
    await run('tin')
    await run(
      rushed ? 'talk:0 talk:1 talk:1 next' : 'talk:0 talk:0 talk:0 next',
    )
    const rest = rushed ? prep.replace('rush:yes next ', '') : prep
    await run(rest + ' next line:2 line:0 line:1 line:3 ' + route)
    if (!route.endsWith('page:8')) await run('next')
    await run('next sheet:1 detail:6 close next')
    await p.reload()
    assert.equal(await p.innerText('h1'), 'Итоги лаборатории')
    await run('next')
    assert.equal(await p.innerText('h1'), 'Сравнение с историей')
    await run(Array(8).fill('hp:1').join(' '))
    assert.equal(await p.locator('textarea').count(), 4)
    await run('refl:send')
    await p.getByText('Напишите хотя бы один ответ.').waitFor()
    await p.locator('textarea').first().fill('Проверить риски')
    await run('next sheet:1 restart reset')
    assert.equal(await p.locator('h1').textContent(), 'Особочистый газ')
    assert.deepEqual(errors, [])
    await p.close()
    console.log('OK', name)
  }
} finally {
  await browser.close()
}
