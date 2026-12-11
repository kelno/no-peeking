// Fork: the site's options, changed on the admin settings page. Each option takes its first value from the
// environment the first time the app runs with it, and is stored from then on: a later change to the environment
// doesn't change it, only the admin page does. They live in a database of their own, since a document in the users
// database would count as a person (home page, admin list, setup's empty check), and are kept in memory too, so pages
// read them without waiting: the app runs as one process, and every change goes through update.

const DOC_ID = 'settings'
const DAY = 24 * 60 * 60 * 1000

// The options and their first values, from the environment (config/index.ts)
export function initialValuesFromConfig(config) {
  return {
    // Admins edit, delete and reorder the items of every list (ADMIN_CAN_EDIT_ALL_WISHLISTS)
    adminCanEditAllWishlists: config.adminCanEditAllWishlists,
    // The sizes panel at the top of each list, and its fields on the profile page (SHARED_INFO)
    showSharedInfo: config.showSharedInfo,
    // Markdown in item notes (MARKDOWN)
    markdownNotes: config.wishlist.note.markdown,
    // Plain-text messages above the lists and on the login page. They replace upstream's CUSTOM_HTML_WISHLISTS and
    // CUSTOM_HTML_LOGIN, which were HTML, so they start empty.
    homeMessage: '',
    loginMessage: '',
    // How long a login lasts, in days (SESSION_MAX_AGE, in milliseconds). Applies to logins after a change.
    sessionMaxAgeDays: Math.max(1, Math.round(config.sessionMaxAge / DAY)),
  }
}

export const SESSION_DAY = DAY

const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key)

export class Settings {
  constructor(db, initialValues) {
    this.db = db
    this.initialValues = initialValues
    this.values = { ...initialValues }
    this.rev = undefined
    this.listeners = []
  }

  // Reads the stored values, and stores the first value of any option not stored yet
  async load() {
    let stored = {}
    try {
      const doc = await this.db.get(DOC_ID)
      this.rev = doc._rev
      stored = doc.values ?? {}
    } catch (error) {
      if (error.status !== 404) throw error
    }
    const values = {}
    let missing = false
    for (const key of Object.keys(this.initialValues)) {
      if (has(stored, key)) {
        values[key] = stored[key]
      } else {
        values[key] = this.initialValues[key]
        missing = true
      }
    }
    if (missing) await this.save(values)
    else this.values = values
  }

  get(key) {
    return this.values[key]
  }

  onChange(listener) {
    this.listeners.push(listener)
  }

  async update(changes) {
    const values = { ...this.values }
    for (const key of Object.keys(this.initialValues)) {
      if (has(changes, key)) values[key] = changes[key]
    }
    await this.save(values)
  }

  async save(values) {
    const doc = { _id: DOC_ID, values }
    if (this.rev) doc._rev = this.rev
    const { rev } = await this.db.put(doc)
    this.rev = rev
    this.values = values
    for (const listener of this.listeners) listener()
  }
}
