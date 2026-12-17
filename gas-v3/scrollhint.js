// Подсказка появляется только там, где действительно осталось что-то прочитать.
export function watchScroll(root, dialog) {
  const cue = document.createElement('button')
  cue.type = 'button'
  cue.className = 'scroll-cue scrollhint'
  cue.innerHTML = '<span>Листайте вниз</span>↓'
  cue.title = 'Листайте вниз'
  cue.setAttribute('aria-label', cue.title)
  cue.hidden = true
  let frame
  let pane
  const queue = () => {
    if (!frame) frame = requestAnimationFrame(update)
  }
  function update() {
    frame = null
    pane = dialog.open ? dialog : root.querySelector('main, .v1stage:has(.v1drawer)')
    const card = pane?.querySelector('.mapinfo, .v1drawer')
    if (card && card.scrollHeight > card.clientHeight + 1) pane = card
    // Указатель занимает своё место в навигации и не закрывает варианты ответа.
    const bar = dialog.open ? dialog.querySelector(':scope > .top') : root.querySelector('footer')
    const host = bar || document.body
    if (cue.parentElement !== host) host.insertBefore(cue, bar?.querySelector('.primary, [data-a="close"]') ?? null)
    cue.hidden = !pane || pane.scrollHeight - pane.clientHeight - pane.scrollTop <= 3
    // На экранах входа и выбора кейса нет нижней панели.
    if (!cue.hidden && !bar) {
      const rect = pane.getBoundingClientRect()
      cue.style.right = '6px'
      cue.style.bottom = Math.max(0, innerHeight - rect.bottom) + 6 + 'px'
      const box = cue.getBoundingClientRect()
      const controls = pane.querySelectorAll('button, input, summary')
      for (const control of controls) {
        const b = control.getBoundingClientRect()
        if (b.right > box.left && b.top < box.bottom && b.bottom > box.top)
          cue.style.bottom = innerHeight - b.top + 6 + 'px'
      }
    }

    for (const box of root.querySelectorAll('header, .table-scroll')) {
      const more = box.scrollWidth > box.clientWidth + box.scrollLeft + 1
      box.classList.toggle('more-right', more)
      if (box.matches('.table-scroll')) {
        const hint = box.previousElementSibling
        hint.hidden = box.scrollWidth <= box.clientWidth + 1
        const text = more ? 'Прокрутите таблицу вправо →' : '← Прокрутите таблицу влево'
        if (hint.textContent !== text) hint.textContent = text
      }
    }
  }
  cue.onclick = () => pane?.scrollBy({ top: pane.clientHeight * 0.7, behavior: 'smooth' })
  const sizes = new ResizeObserver(queue)
  const changes = new MutationObserver(() => {
    sizes.disconnect()
    for (const el of document.querySelectorAll('main, main > article, .mapinfo, .preparation, .wcard, .v1drawer, dialog, .table-scroll')) sizes.observe(el)
    queue()
  })
  for (const el of [root, dialog]) changes.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] })
  document.addEventListener('scroll', queue, true)
  document.addEventListener('load', queue, true)
  window.addEventListener('resize', queue)
}
