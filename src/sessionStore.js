// Fork: session-pouchdb-store keeps each session in memory and merges every save into it, one level deep. A request
// saves the session as it loaded it, so one that ended after a login or logout of the same session (a slow "fill from
// the link", say) put back the login from before: a logout came undone. Each login and logout now bumps the session's
// `authGen` (markAuthChange), and a save or touch that carries an older one changes everything but the login and
// its messages, which were meant for whoever was logged in before.
// The store's changes feed is off for the same reason: it re-applied the app's own commits, late, over newer changes,
// and the app is the only one writing to its sessions database. The store also replaced the live session's cookie
// with a plain copy, so express-session then wrote a new login's cookie without its options (no expiry, no HttpOnly):
// it now gets a shallow copy of the session.
import PouchSession from 'session-pouchdb-store'

const LOGIN_FIELDS = ['passport', 'authGen', 'flash']

export class SessionStore extends PouchSession {
  constructor(pouchDB, options) {
    super(pouchDB, options)
  }

  _subscribe() {}

  set(sid, session, callback) {
    this.#withoutStaleLogin(sid, session, callback, (copy) =>
      super.set(sid, copy, callback),
    )
  }

  touch(sid, session, callback) {
    this.#withoutStaleLogin(sid, session, callback, (copy) =>
      super.touch(sid, copy, callback),
    )
  }

  #withoutStaleLogin(sid, session, callback, write) {
    super.get(sid, (err, stored) => {
      if (err) return callback?.(err)
      const copy = { ...session }
      if ((copy.authGen ?? 0) < (stored?.authGen ?? 0)) {
        for (const field of LOGIN_FIELDS) delete copy[field]
      }
      write(copy)
    })
  }
}

// A login or logout of this session: older saves no longer carry the login (above), and messages queued for whoever
// was logged in aren't shown to whoever is next on this browser. Set to null, not deleted, since the store merges.
export function markAuthChange(req) {
  req.session.authGen = (req.session.authGen ?? 0) + 1
  if (req.session.flash) req.session.flash = null
}
