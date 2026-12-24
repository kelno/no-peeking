// What an item may be called: one line, short enough to read as a card's heading (D-04).
export const ITEM_NAME_MAX_LENGTH = 120

// Every character a page or a printout may break a line at, beyond the \r and \n a browser sends
const LINE_BREAKS = /[\n\v\f\r\u0085\u2028\u2029]+/

export function toSingleLine(text) {
  return `${text}`
    .split(LINE_BREAKS)
    .map((line) => line.trim())
    .filter(Boolean)
    .join(' ')
}

// Links aren't counted, wherever they stand, since nobody chooses how long one is. The forms measure a name the same way
// before sending it (src/static/js/itemName.js), so change both together: a name only the server refuses loses what was
// typed.
function countedLength(name) {
  return name.replace(/https?:\/\/\S+/gi, '').trim().length
}

// A name someone typed is refused rather than cut, so they choose what stays
export function checkItemName(name) {
  if (countedLength(name) > ITEM_NAME_MAX_LENGTH) {
    throw new Error(_CC.lang('WISHLIST_NAME_TOO_LONG', ITEM_NAME_MAX_LENGTH))
  }
  return name
}

// Shops put a whole description in a page's title, and nobody typed it, so it's cut rather than refused
export function shortenItemName(title) {
  const name = toSingleLine(title)
  if (name.length <= ITEM_NAME_MAX_LENGTH) return name
  const start = name.slice(0, ITEM_NAME_MAX_LENGTH - 1)
  const lastSpace = start.lastIndexOf(' ')
  // At a word's end, unless that would drop most of the name; never in the middle of an emoji
  const kept =
    lastSpace > ITEM_NAME_MAX_LENGTH / 2 ? start.slice(0, lastSpace) : start
  return `${kept.replace(/[\uD800-\uDBFF]$/, '').trimEnd()}…`
}

// An edit form sends every field back, and a browser drops the line breaks of a saved text it shows, so a name or link
// nobody touched is recognised without them, and kept as it was saved
export function isUntouched(submitted, saved) {
  const text = (value) => `${value ?? ''}`.replace(/[\r\n]/g, '')
  return text(submitted) === text(saved)
}
