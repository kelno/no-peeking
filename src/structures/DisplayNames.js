// Fork: the name shown for each account. A person may choose a display name on their profile; without one, their
// username shows. The username stays their login and the address of their list. The names are kept in memory, from
// the users database and its changes, so pages show them without waiting.
export class DisplayNames {
  constructor(usersDb) {
    this.usersDb = usersDb
    this.names = new Map()
  }

  async load() {
    const { rows } = await this.usersDb.allDocs({ include_docs: true })
    for (const row of rows) this.#set(row.doc)
    this.usersDb
      .changes({ since: 'now', live: true, include_docs: true })
      .on('change', (change) => {
        if (change.deleted) this.names.delete(change.id)
        else this.#set(change.doc)
      })
  }

  #set(doc) {
    if (doc?.displayName) this.names.set(doc._id, doc.displayName)
    else if (doc) this.names.delete(doc._id)
  }

  get(username) {
    return this.names.get(username) ?? username
  }

  // Whether `name` would be mistaken for another account: someone else's username or display name, ignoring case,
  // runs of spaces, and the forms Unicode counts as the same letters (full-width, ligatures)
  isTaken(name, username, usernames) {
    const wanted = nameKey(name)
    const others = usernames.filter((other) => other !== username)
    return others.some(
      (other) =>
        nameKey(other) === wanted ||
        (this.names.has(other) && nameKey(this.names.get(other)) === wanted),
    )
  }
}

export function nameKey(name) {
  return name.normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase()
}

// One name, one writing system: Japanese mixes three, which count as one here. Letters of any other script count as
// one more group of their own.
const SCRIPT_GROUPS = [
  'Latin',
  'Greek',
  'Cyrillic',
  'Armenian',
  'Georgian',
  'Cherokee',
  'Hebrew',
  'Arabic',
  'Hangul',
  'Han|Hiragana|Katakana',
  'Thai',
  'Devanagari',
].map(
  (group) =>
    new RegExp(
      group
        .split('|')
        .map((script) => `\\p{Script=${script}}`)
        .join('|'),
      'u',
    ),
)

// An emoji with its variation selector, skin tone and joined parts, whose invisible characters are fine there
const EMOJI =
  /\p{Extended_Pictographic}[\uFE0F\u{1F3FB}-\u{1F3FF}]*(\u200D\p{Extended_Pictographic}[\uFE0F\u{1F3FB}-\u{1F3FF}]*)*/gu

// Whether a name could pass for another one: invisible, blank or control characters outside an emoji (a zero-width
// space, a Hangul filler, a braille blank), or letters from more than one writing system (a Cyrillic "е" or a
// Cherokee "Ꮇ" among Latin letters)
export function isMisleadingName(name) {
  const text = name.replace(EMOJI, '')
  if (/[\p{C}\p{Default_Ignorable_Code_Point}\u2800]/u.test(text)) return true
  const groups = new Set()
  for (const letter of text.match(/\p{L}/gu) ?? []) {
    groups.add(SCRIPT_GROUPS.findIndex((group) => group.test(letter)))
  }
  return groups.size > 1
}

export const DISPLAY_NAME_MAX_LENGTH = 40
