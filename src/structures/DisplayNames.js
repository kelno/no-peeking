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
      // Without the feed, names changed from now on wouldn't show until a restart
      .on('error', (error) => console.log('Display names feed stopped:', error))
  }

  #set(doc) {
    if (doc?.displayName) this.names.set(doc._id, doc.displayName)
    else if (doc) this.names.delete(doc._id)
  }

  get(username) {
    return this.names.get(username) ?? username
  }

  // Whether `name` would be mistaken for another account: someone else's username or display name, ignoring case,
  // runs of spaces, the forms Unicode counts as the same letters (full-width, ligatures), accents, and letters drawn
  // like others (lookKey)
  isTaken(name, username, usernames) {
    const wanted = [nameKey(name), lookKey(name)]
    const same = (other) =>
      nameKey(other) === wanted[0] || lookKey(other) === wanted[1]
    return usernames
      .filter((other) => other !== username)
      .some(
        (other) =>
          same(other) || (this.names.has(other) && same(this.names.get(other))),
      )
  }

  // Why `name` can't be a new username, or null: the admin's add and rename, the setup page, an OIDC account. Takes a
  // name already through cleanName.
  async usernameError(name, ownUsername = null) {
    // An identity provider's username can be blank
    if (!name) return _CC.lang('ADMIN_SETTINGS_USERS_ADD_ERROR_USERNAME_EMPTY')
    // PouchDB keeps names starting with "_" for itself, and refused them with its own raw error
    if (name.startsWith('_')) {
      return _CC.lang('ADMIN_SETTINGS_USERS_ADD_ERROR_UNDERSCORE')
    }
    // The username is a part of its list's address, where these would cut it or change it
    if (/[/?#%\\]/.test(name) || name === '.' || name === '..') {
      return _CC.lang('ADMIN_SETTINGS_USERS_ADD_ERROR_CHARACTERS')
    }
    return this.#sharedError(name, ownUsername)
  }

  // Why `name` can't be `username`'s display name, or null. Empty is fine: the username shows again.
  async displayNameError(name, username) {
    if (!name) return null
    if (name.length > DISPLAY_NAME_MAX_LENGTH) {
      return _CC.lang('PROFILE_DISPLAY_NAME_TOO_LONG', DISPLAY_NAME_MAX_LENGTH)
    }
    return this.#sharedError(name, username)
  }

  // What both kinds of names must not be: passing for another one, or someone else's
  async #sharedError(name, ownUsername) {
    if (isMisleadingName(name)) {
      return _CC.lang('PROFILE_DISPLAY_NAME_MISLEADING')
    }
    const { rows } = await this.usersDb.allDocs()
    const usernames = rows.map((row) => row.id)
    if (this.isTaken(name, ownUsername, usernames)) {
      return _CC.lang('PROFILE_DISPLAY_NAME_TAKEN', name)
    }
    return null
  }
}

// A name as typed, made text, with runs of spaces as one and none at its ends, so " Papi" isn't a second Papi
export function cleanName(value) {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function nameKey(name) {
  return name.normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase()
}

// Letters of other scripts drawn like Latin ones, in pairs of strings: each letter of the first reads as the letter
// at the same place in the second
const LOOKALIKE_PAIRS = [
  ['АВЕКМНОРСТХУЅІЈ', 'ABEKMHOPCTXYSIJ'], // Cyrillic capitals
  ['аеорсухѕіјһԁԛԝӏ', 'aeopcyxsijhdqwl'], // Cyrillic small letters
  ['ΑΒΕΖΗΙΚΜΝΟΡΤΥΧ', 'ABEZHIKMNOPTYX'], // Greek capitals
  ['αιονρτυχ', 'aiovptux'], // Greek small letters
  ['ıɑɡǀȷ', 'iaglj'], // Latin letters drawn like others: dotless i, a dental click drawn as an l
]
const LOOKALIKES = new Map(
  LOOKALIKE_PAIRS.flatMap(([from, to]) =>
    [...from].map((letter, i) => [letter, [...to][i]]),
  ),
)

// What a name looks like, to compare it with others: accents and other marks dropped (so an "i" with a combining dot
// above reads as "i"), and letters of other scripts read as the Latin letters they're drawn like (an all-Cyrillic
// "Рарі" reads as "Papi")
export function lookKey(name) {
  const bare = name.normalize('NFKC').normalize('NFD').replace(/\p{M}/gu, '')
  return [...bare]
    .map((letter) => LOOKALIKES.get(letter) ?? letter)
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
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
        .map((script) => `\\p{Script_Extensions=${script}}`)
        .join('|'),
      'u',
    ),
)

// An emoji with its variation selector, skin tone and joined parts, whose invisible characters are fine there, and
// keycaps ("1️⃣")
const EMOJI =
  /\p{Extended_Pictographic}[\uFE0F\u{1F3FB}-\u{1F3FF}]*(\u200D\p{Extended_Pictographic}[\uFE0F\u{1F3FB}-\u{1F3FF}]*)*|[0-9#*]\uFE0F?\u20E3/gu

// Whether a name could pass for another one: invisible, blank or control characters outside an emoji (a zero-width
// space, a Hangul filler, a braille blank), or letters from more than one writing system (a Cyrillic "е" or a
// Cherokee "Ꮇ" among Latin letters)
export function isMisleadingName(name) {
  // Unassigned characters first, since the emoji pattern counts some of them as emoji and drops them
  if (/\p{Cn}/u.test(name)) return true
  const text = name.replace(EMOJI, '')
  // A musical null notehead is drawn blank too
  if (/[\p{C}\p{Default_Ignorable_Code_Point}\u2800\u{1D159}]/u.test(text))
    return true
  const groups = new Set()
  for (const letter of text.match(/\p{L}/gu) ?? []) {
    groups.add(SCRIPT_GROUPS.findIndex((group) => group.test(letter)))
  }
  return groups.size > 1
}

export const DISPLAY_NAME_MAX_LENGTH = 40
