// Fork: the language dropdown at the bottom of each page (includes/languagePicker.pug) opens without a script; this
// closes it on Escape, giving the focus back to it, or on a click elsewhere, as the user menu does (nav.js).
document.addEventListener('DOMContentLoaded', () => {
  const menu = document.querySelector('.language-menu')
  if (!menu) return
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false
      menu.querySelector('summary')?.focus()
    }
  })
  document.addEventListener('click', (event) => {
    if (
      menu.open &&
      event.target instanceof Node &&
      !menu.contains(event.target)
    )
      menu.open = false
  })
})
