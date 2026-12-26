// A gift needs a name or a link, and the server's refusal would lose the rest of what was typed
;(() => {
  const name = document.getElementById('noteName')
  const url = document.getElementById('noteUrl')
  const check = () => {
    name.required = url.value.trim() === ''
  }
  url.addEventListener('input', check)
  check()
})()

// The edit page's "Fill from link" button sends a form of its own, and the page comes back as the gift is then saved, so
// it waits until nothing typed would be lost
;(() => {
  const button = document.getElementById('noteRefresh')
  // Greyed out by the server when the saved gift has no link
  if (button.disabled) return
  const help = document.getElementById('noteRefreshHelp')
  const savedHelp = help.textContent
  const form = document.getElementById('noteForm')
  const fields = [...form.querySelectorAll('input[name], textarea')]
  // The browser takes the line breaks out of a one-line field's value, not out of what it was given
  const saved = (field) =>
    field.matches('textarea')
      ? field.defaultValue
      : field.defaultValue.replace(/[\r\n]/g, '')

  const check = () => {
    button.disabled = fields.some((field) => field.value !== saved(field))
    help.textContent = button.disabled ? help.dataset.unsaved : savedHelp
  }
  form.addEventListener('input', check)
  // A browser may put back what was typed when the page is read again
  window.addEventListener('pageshow', check)
  check()
})()
