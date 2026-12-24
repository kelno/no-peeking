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

// A name someone typed is refused rather than cut, so they choose what stays
export function checkItemName(name) {
  if (name.length > ITEM_NAME_MAX_LENGTH) {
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

// An edit form sends every field back, and a browser drops the line breaks of a saved name it shows, so a name
// nobody touched is recognised without them
export function isSameItemName(a, b) {
  const text = (name) => `${name ?? ''}`.replace(/[\r\n]/g, '')
  return text(a) === text(b)
}
