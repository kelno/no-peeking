/* eslint-env browser */
/* global Sortable */

// Fork: the rows are dragged by their handle (SortableJS, src/static/js/vendor), replacing upstream's up and down
// arrows. A drag stays within its group (the owner's own items, or those others added), as the server orders them.
const wishlistRows = document.querySelector('tbody.wishlist-items')
const orderApi = document.querySelector('[type="data/order_api"]')?.textContent
let wishlistSortable = null
if (wishlistRows && orderApi && wishlistRows.querySelector('.drag-handle')) {
  wishlistSortable = Sortable.create(wishlistRows, {
    handle: '.drag-handle',
    animation: 150,
    onMove: (event) =>
      event.related.dataset.group === event.dragged.dataset.group,
    onEnd: async (event) => {
      if (event.oldIndex === event.newIndex) return
      const rows = [...wishlistRows.children]
      rows.forEach((row, index) => {
        row.querySelector('.rank').textContent = index + 1
      })
      const group = event.item.dataset.group
      const order = rows
        .filter((row) => row.dataset.group === group)
        .map((row) => row.id)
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

// Fork: the phone-only button scrolls to the add form and makes it flash, so one sees where it landed
document
  .getElementById('addWishlistItemJump')
  ?.addEventListener('click', (event) => {
    const form = document.getElementById('addWishlistItem')
    if (!form) return
    event.preventDefault()
    form.scrollIntoView({ behavior: 'smooth', block: 'center' })
    form.classList.remove('flash') // so a second press flashes again
    setTimeout(() => form.classList.add('flash'), 300)
  })

function priceToFloat(input) {
  let cleanedInput = input.replace(/[^\d.,-]/g, '')

  // Handle European decimal format where comma is used as decimal separator
  if (cleanedInput.includes(',')) {
    if (cleanedInput.includes('.')) {
      // If both comma and dot exist, assume dot is for thousands and comma is for decimals
      cleanedInput = cleanedInput.replace(/\./g, '').replace(',', '.')
    } else {
      // If only comma exists, replace it with a dot for decimal conversion
      cleanedInput = cleanedInput.replace(',', '.')
    }
  }
  // Parse and convert to float
  const result = parseFloat(cleanedInput)
  // Return NaN if the result is not a valid number
  return isNaN(result) ? null : result
}

document.addEventListener('DOMContentLoaded', () => {
  let sortBy = 'rank'
  const priceArrow = document.getElementById('price-arrow')
  const sortByPrice = document.getElementById('sort-price')

  function updateArrow(column, order) {
    if (column === 'price') {
      priceArrow.className = order === 'rank' ? '' : 'fas fa-arrow-down'
    }
  }

  sortByPrice.parentElement.addEventListener('click', (e) => {
    e.preventDefault()

    const table = document.getElementById('wishlist-table')
    const tbody = table.querySelector('tbody')
    const rows = Array.from(tbody.querySelectorAll('tr'))
    sortBy = sortBy === 'rank' ? 'price' : 'rank'

    const sortedRows = rows.sort((a, b) => {
      if (sortBy === 'rank') {
        const rankA = Number(a.querySelector('.rank').textContent)
        const rankB = Number(b.querySelector('.rank').textContent)
        return rankA - rankB
      } else if (sortBy === 'price') {
        const priceA = priceToFloat(a.querySelector('.price').textContent)
        const priceB = priceToFloat(b.querySelector('.price').textContent)
        return priceB - priceA
      } else {
        throw new Error('Invalid sort order')
      }
    })

    tbody.innerHTML = ''
    sortedRows.forEach((row) => tbody.appendChild(row))
    updateArrow('price', sortBy)
    wishlistSortable?.option('disabled', sortBy === 'price')
  })
})
