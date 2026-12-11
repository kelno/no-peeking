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

  // Whether `name` would be mistaken for another account: someone else's username or display name, ignoring case and
  // the forms Unicode counts as the same letters (full-width, ligatures)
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
  return name.normalize('NFKC').toLowerCase()
}

const LOOK_ALIKE_SCRIPTS = [
  /\p{Script=Latin}/u,
  /\p{Script=Greek}/u,
  /\p{Script=Cyrillic}/u,
]

// Whether a name could pass for another one: invisible or control characters (a zero-width space), or letters from
// more than one of the alphabets whose letters look alike (a Cyrillic "е" among Latin letters)
export function isMisleadingName(name) {
  if (/\p{C}/u.test(name)) return true
  return LOOK_ALIKE_SCRIPTS.filter((script) => script.test(name)).length > 1
}

export const DISPLAY_NAME_MAX_LENGTH = 40
