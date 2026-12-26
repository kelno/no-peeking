// What the site's forms do when they're sent. Loaded before them, so that none can be sent without it, even while the
// page is still arriving on a slow line.

// A second press while the first is being answered would do the thing twice (a gift added twice), or answer that it's
// already done, as if it had failed. It's ignored for as long as an answer may take, a product lookup included.
const ANSWER_MS = 20_000
const sent = new WeakSet()

document.addEventListener('submit', (event) => {
  const form = event.target
  if (sent.has(form)) {
    event.preventDefault()
    return
  }
  // A form with data-confirm asks before it's sent, such as deleting a gift or a user
  if (form.dataset.confirm && !window.confirm(form.dataset.confirm)) {
    event.preventDefault()
    return
  }
  sent.add(form)
  // Shows that the press counted. Bulma draws this on buttons only, and lets nobody press them meanwhile
  const button = event.submitter?.matches('button') ? event.submitter : null
  button?.classList.add('is-loading')
  // The page is still there when no answer came (a lost connection, a press on "stop"), and so is what was typed
  setTimeout(() => {
    sent.delete(form)
    button?.classList.remove('is-loading')
  }, ANSWER_MS)
})

// Says whose page the form is on, so that one left open from before another account logged in on this browser is refused
// rather than sent in that account's name (middlewares/verifyAuth.js)
document.addEventListener('formdata', (event) => {
  const { viewer } = document.body.dataset
  if (viewer) event.formData.set('viewer', viewer)
})
