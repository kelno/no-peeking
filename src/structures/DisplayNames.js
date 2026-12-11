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

  // Whether `name` would be mistaken for another account: someone else's username or display name, ignoring case
  isTaken(name, username, usernames) {
    const wanted = name.toLowerCase()
    const others = usernames.filter((other) => other !== username)
    return others.some(
      (other) =>
        other.toLowerCase() === wanted ||
        this.names.get(other)?.toLowerCase() === wanted,
    )
  }
}

export const DISPLAY_NAME_MAX_LENGTH = 40
