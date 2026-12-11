// Fork: settings the admin changes on the admin settings page. They live in a database of their own, since a
// document in the users database would count as a person (home page, admin list, setup's empty check).

const DOC_ID = 'settings'

export const DEFAULT_SETTINGS = {
  // The sizes panel at the top of each list, and its fields on the profile page
  showSharedInfo: true,
}

export class Settings {
  constructor(db) {
    this.db = db
  }

  async get() {
    try {
      const doc = await this.db.get(DOC_ID)
      return { ...DEFAULT_SETTINGS, ...doc }
    } catch (error) {
      if (error.status === 404) return { ...DEFAULT_SETTINGS }
      throw error
    }
  }

  // Only keys of DEFAULT_SETTINGS are stored
  async set(changes) {
    let doc
    try {
      doc = await this.db.get(DOC_ID)
    } catch (error) {
      if (error.status !== 404) throw error
      doc = { _id: DOC_ID }
    }
    for (const key of Object.keys(DEFAULT_SETTINGS)) {
      if (Object.prototype.hasOwnProperty.call(changes, key))
        doc[key] = changes[key]
    }
    await this.db.put(doc)
  }
}
