// What the site's forms do when they're sent. Loaded before them, so that none can be sent without it, even while the
// page is still arriving on a slow line.

// A second press while the first is being answered would do the thing twice (a gift added twice), or answer that it's
// already done, as if it had failed. It's ignored for as long as an answer may take, a product lookup included.
const ANSWER_MS = 20_000
const sentAt = new WeakMap()

document.addEventListener('submit', (event) => {
  const form = event.target
  if (Date.now() - (sentAt.get(form) ?? -Infinity) < ANSWER_MS) {
    event.preventDefault()
    return
  }
  // A form with data-confirm asks before it's sent, such as deleting a gift or a user
  if (form.dataset.confirm && !window.confirm(form.dataset.confirm)) {
    event.preventDefault()
    return
  }
  sentAt.set(form, Date.now())
  // Shows that the press counted. Bulma draws this on buttons only
  if (event.submitter?.matches('button')) {
    event.submitter.classList.add('is-loading')
  }
})

// Says whose page the form is on, so that one left open from before another account logged in on this browser is refused
// rather than sent in that account's name (middlewares/verifyAuth.js)
document.addEventListener('formdata', (event) => {
  const { viewer } = document.body.dataset
  if (viewer) event.formData.set('viewer', viewer)
})
