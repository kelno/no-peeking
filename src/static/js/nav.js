// The menus open on a click or a key, not only on hover, and say whether they're open (aria-expanded), so
// keyboard and screen-reader users can use them. Escape, or a click elsewhere, closes the user menu.
document.addEventListener('DOMContentLoaded', () => {
  const burger = document.getElementById('navBarBurger')
  const navBarMenu = document.getElementById('navBarMenu')
  burger?.addEventListener('click', () => {
    const open = navBarMenu.classList.toggle('is-active')
    burger.classList.toggle('is-active', open)
    burger.setAttribute('aria-expanded', String(open))
  })

  const userMenuItem = document.getElementById('userMenuItem')
  const userMenuButton = document.getElementById('userMenuButton')
  const setUserMenu = (open) => {
    userMenuItem.classList.toggle('is-active', open)
    userMenuButton.setAttribute('aria-expanded', String(open))
  }
  if (userMenuItem && userMenuButton) {
    userMenuButton.addEventListener('click', () =>
      setUserMenu(!userMenuItem.classList.contains('is-active')),
    )
    document.addEventListener('keydown', (event) => {
      if (
        event.key === 'Escape' &&
        userMenuItem.classList.contains('is-active')
      ) {
        setUserMenu(false)
        userMenuButton.focus()
      }
    })
    document.addEventListener('click', (event) => {
      if (!userMenuItem.contains(event.target)) setUserMenu(false)
    })
  }

  // A form with data-confirm asks before it's sent, such as deleting a gift or a user
  for (const form of document.querySelectorAll('form[data-confirm]')) {
    form.addEventListener('submit', (event) => {
      if (!window.confirm(form.dataset.confirm)) event.preventDefault()
    })
  }
})

// A page the browser kept whole and brings back with its back button may be one another person logged in here saw, so it
// is hidden and read again. Pages ask not to be kept (Cache-Control in routes/index.js), which not every browser follows.
window.addEventListener('pageshow', (event) => {
  if (!event.persisted) return
  document.documentElement.hidden = true
  location.reload()
})
