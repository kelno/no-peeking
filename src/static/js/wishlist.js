/* global Sortable */

// Fork: the list page's script, rewritten for its cards. Upstream's price sort went with its table; the cards' up
// and down buttons are plain forms, with no script.

// The cards are dragged whole to reorder them (SortableJS, src/static/js/vendor). On a touch screen a short hold
// starts the drag, so that swiping still scrolls. A drag stays within its group (the owner's own items, or those
// others added), as the server orders them, and the page posts that group's new order.
// Fork: no animation or smooth scrolling for those who ask their device for less motion
const reduceMotion = window.matchMedia(
  '(prefers-reduced-motion: reduce)',
).matches

const wishList = document.querySelector('.wish-list.is-sortable')
const orderApi = document.querySelector('[type="data/order_api"]')?.textContent
if (wishList && orderApi) {
  Sortable.create(wishList, {
    animation: reduceMotion ? 0 : 150,
    delay: 300,
    delayOnTouchOnly: true,
    // Links and buttons inside a card keep working
    filter: 'a, button, input',
    preventOnFilter: false,
    onMove: (event) =>
      event.related.dataset.group === event.dragged.dataset.group,
    onEnd: async (event) => {
      if (event.oldIndex === event.newIndex) return
      const group = event.item.dataset.group
      const order = [...wishList.children]
        .filter((card) => card.dataset.group === group)
        .map((card) => card.id)
      try {
        const res = await fetch(orderApi, {
          method: 'post',
          credentials: 'include',
          headers: { 'content-type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ order: JSON.stringify(order) }),
        })
        const data = await res.json()
        if (data.error) throw new Error(data.error)
      } catch (error) {
        alert(error.message)
        location.reload()
      }
    },
  })
}

// The phone-only button scrolls to the add form and makes it flash, so one sees where it landed, and puts the
// keyboard and screen readers in its first field
document
  .getElementById('addWishlistItemJump')
  ?.addEventListener('click', (event) => {
    const form = document.getElementById('addWishlistItem')
    if (!form) return
    event.preventDefault()
    form.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'center',
    })
    form.querySelector('input, textarea')?.focus({ preventScroll: true })
    form.classList.remove('flash') // so a second press flashes again
    setTimeout(() => form.classList.add('flash'), 300)
  })
