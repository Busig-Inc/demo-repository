// Показывает «Листайте вниз», пока ниже на экране или в окне есть непрочитанный текст.
const tip = document.createElement('button')
tip.type = 'button'
tip.className = 'scrollhint'
tip.textContent = 'Листайте вниз ↓'
tip.hidden = true

const scrolls = (el) =>
  el.clientHeight > 0 &&
  el.scrollHeight - el.clientHeight > 24 &&
  (el === document.scrollingElement || /auto|scroll/.test(getComputedStyle(el).overflowY))

let target = null
let queued = false
function update() {
  queued = false
  const modal = document.querySelector('dialog[open]')
  const list = modal
    ? [modal, ...modal.querySelectorAll('*')]
    : [document.querySelector('#game main'), document.scrollingElement]
  target = list.find((el) => el && scrolls(el)) || null
  const host = modal || document.body
  if (tip.parentNode !== host) host.append(tip)
  tip.hidden = !target || target.scrollHeight - target.clientHeight - target.scrollTop < 24
  if (tip.hidden) return
  const page = target === document.scrollingElement
  const box = page
    ? { left: 0, width: innerWidth, bottom: innerHeight }
    : target.getBoundingClientRect()
  // На обложках ставим подсказку под колонкой с текстом, а не посередине картинки.
  const col = target.querySelector('.cover > div')?.getBoundingClientRect() || box
  const top = Math.min(box.bottom, innerHeight) - 46
  // Подсказка не должна закрывать кнопки: пробуем центр, затем края колонки, иначе прячем.
  const busy = (x) =>
    [-60, 0, 60].some((d) =>
      [top + 4, top + 20, top + 36].some((y) =>
        document.elementFromPoint(x + d, y)?.closest('button, a, input, select, textarea, summary, .paging'),
      ),
    )
  tip.style.pointerEvents = 'none'
  const x = [0.5, 0.15, 0.85].map((k) => col.left + col.width * k).find((v) => !busy(v))
  tip.style.pointerEvents = ''
  if (x === undefined) return void (tip.hidden = true)
  tip.style.left = `${x}px`
  tip.style.top = `${top}px`
}
const later = () => {
  if (!queued) {
    queued = true
    requestAnimationFrame(update)
  }
}

tip.addEventListener('click', () =>
  target?.scrollBy({ top: target.clientHeight * 0.7, behavior: 'smooth' }),
)
new MutationObserver(later).observe(document.body, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ['open'],
})
addEventListener('resize', later)
addEventListener('scroll', later, true)
addEventListener('load', later, true)
later()
