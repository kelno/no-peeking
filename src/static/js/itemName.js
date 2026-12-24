// Says that a gift's name is too long before the form is sent, so nothing typed is lost: the server refuses it too
// (src/utils/itemName.js), but then the form comes back without it. Not `maxlength`, which cuts a pasted text without a
// word, and would count the link the add form takes in the same field.
for (const input of document.querySelectorAll('[data-name-max]')) {
  // A name saved before the limit stays valid while it's left as it is
  const saved = input.defaultValue.replace(/[\r\n]/g, '')

  const typedName = () => {
    const words = input.value.trim().split(' ')
    const endsWithLink = /^https?:\/\//i.test(words.at(-1))
    if ('nameMayEndWithLink' in input.dataset && endsWithLink) words.pop()
    return words.join(' ').trim()
  }

  const check = () => {
    const tooLong =
      input.value !== saved &&
      typedName().length > Number(input.dataset.nameMax)
    input.setCustomValidity(tooLong ? input.dataset.nameTooLong : '')
  }
  input.addEventListener('input', check)
  check()
}
