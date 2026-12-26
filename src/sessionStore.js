// The sessions' store, in place of session-pouchdb-store, unmaintained, which kept every session in memory,
// merged every save into it, re-applied its own commits late through a changes feed, never deleted a session, and
// failed to destroy one that was never saved, which passport 0.7 does at every login. Each session is one document of
// the sessions database, laid out as that store left them (the session's fields, with its id as `_id`), so the
// sessions it stored still log in.
//
// passport gives a session a new id at each login and logout and destroys the old one. A request that started before
// and ends after would save the old session again, bringing back a login that ended, so a session id destroyed by
// this process is never served or written again, and a save that was already under way removes what it wrote.
import session from 'express-session'

const DAY = 24 * 60 * 60 * 1000
// A save that only pushes the expiry back (express-session's touch) is written when it moves by at least this much
const TOUCH_STEP = DAY
const SAVE_TRIES = 3

// For a call without a callback: an error is logged rather than left unhandled
const logError = (error, _data) => {
  if (error) console.log('Session store:', `${error}`)
}

export class SessionStore extends session.Store {
  #db
  #destroyed = new Set()

  constructor(db) {
    super()
    this.#db = db
    void this.#removeExpired()
    setInterval(() => void this.#removeExpired(), DAY).unref()
  }

  get(sid, callback = logError) {
    if (this.#destroyed.has(sid)) return callback(null, null)
    this.#read(sid).then(
      (doc) => callback(null, doc && !isExpired(doc) ? sessionOf(doc) : null),
      callback,
    )
  }

  set(sid, data, callback = logError) {
    if (this.#destroyed.has(sid)) return callback()
    this.#write(sid, data).then(() => callback(), callback)
  }

  touch(sid, data, callback = logError) {
    if (this.#destroyed.has(sid)) return callback()
    this.#read(sid)
      .then((doc) => {
        const moved = expiryOf(plain(data)) - (doc ? expiryOf(doc) : 0)
        if (doc && moved < TOUCH_STEP) return
        return this.#write(sid, data)
      })
      .then(() => callback(), callback)
  }

  destroy(sid, callback = logError) {
    this.#destroyed.add(sid)
    this.#remove(sid).then(() => callback(), callback)
  }

  // Ends every login of an account name on every browser, its admin's "act as" logins included. A login holds only the
  // name, so one left from an account since renamed or removed would open the next account given that name.
  async endLogins(username) {
    const { rows } = await this.#db.allDocs({ include_docs: true })
    for (const { id, doc } of rows) {
      const user = doc.passport?.user
      if (![user, user?.id, user?.by].includes(username)) continue
      this.#destroyed.add(id)
      await this.#remove(id)
    }
  }

  async #read(sid) {
    try {
      return await this.#db.get(sid)
    } catch (error) {
      if (error.status === 404) return null
      throw error
    }
  }

  // The whole session, over whatever is stored: another request's save of the same session in the meantime gives way
  async #write(sid, data) {
    for (let tries = 1; ; tries++) {
      if (this.#destroyed.has(sid)) return
      const stored = await this.#read(sid)
      try {
        await this.#db.put({
          ...plain(data),
          _id: sid,
          ...(stored ? { _rev: stored._rev } : {}),
        })
        break
      } catch (error) {
        if (error.status !== 409 || tries >= SAVE_TRIES) throw error
      }
    }
    // Destroyed while this save was under way, which the destroy's own removal may have missed
    if (this.#destroyed.has(sid)) await this.#remove(sid)
  }

  async #remove(sid) {
    for (let tries = 1; ; tries++) {
      const stored = await this.#read(sid)
      if (!stored) return
      try {
        await this.#db.remove(stored)
        return
      } catch (error) {
        if (error.status === 404) return
        if (error.status !== 409) throw error
        // Saved meanwhile: remove what that save wrote. A save still conflicting after the last try began before the
        // destroy, and removes what it wrote itself once written (#write), so the session ends removed all the same.
        if (tries >= SAVE_TRIES) return
      }
    }
  }

  async #removeExpired() {
    try {
      const { rows } = await this.#db.allDocs({ include_docs: true })
      const expired = rows.filter((row) => isExpired(row.doc))
      await this.#db.bulkDocs(
        expired.map((row) => ({
          _id: row.id,
          _rev: row.doc._rev,
          _deleted: true,
        })),
      )
    } catch (error) {
      console.log('Expired sessions not removed:', `${error}`)
    }
  }
}

// The session as express-session gives it, as JSON: its cookie becomes plain data
function plain(data) {
  return JSON.parse(JSON.stringify(data))
}

// The session in a stored document, without the document's own fields and the old store's bookkeeping
function sessionOf(doc) {
  const { _id, _rev, $ts, $dirty, ...data } = doc
  return data
}

// The app gives every session's cookie an expiry. A session stored without one counts as expired, rather than lasting
// for good.
function expiryOf(data) {
  const expires = data.cookie?.expires
  return expires ? new Date(expires).getTime() : 0
}

function isExpired(doc) {
  return expiryOf(doc) <= Date.now()
}
