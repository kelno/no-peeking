// Says that a gift's name is too long before the form is sent, so nothing typed is lost: the server refuses it too, by
// the same measure (countedLength in src/utils/itemName.js), but then the form comes back without it. Not `maxlength`,
// which cuts a pasted text without a word, and counts the links.
for (const input of document.querySelectorAll('[data-name-max]')) {
  // A name saved before the limit stays valid while it's left as it is
  const saved = input.defaultValue.replace(/[\r\n]/g, '')

  const check = () => {
    const counted = input.value.replace(/https?:\/\/\S+/gi, '').trim().length
    const tooLong =
      input.value !== saved && counted > Number(input.dataset.nameMax)
    input.setCustomValidity(tooLong ? input.dataset.nameTooLong : '')
  }
  input.addEventListener('input', check)
  check()
}
