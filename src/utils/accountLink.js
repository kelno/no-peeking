import { checkPassword, hashPassword } from './passwords.js'
import { errorText } from './errorText.js'

// Fork: what an invite link (confirm-account) and a password-reset link (resetpw) share. The account document holds
// the link's code in `token`, until `expiry`; once used, the code moves to `used`, and the time to `usedAt`.

// A double tap sends two posts. The second one usually arrives once the first one's save is done, so it finds the
// code already used; when it carries the same password, it logs in too, since the browser shows the answer to the
// last tap. Only for a short while, so a used link doesn't become a second place to try passwords.
const DOUBLE_POST_MS = 2 * 60 * 1000

const SAVE_TRIES = 5

async function samePassword(password, doc, fields) {
  if (!password || typeof doc.password !== 'string' || !doc.password)
    return false
  if (!(Date.now() - (doc[fields.usedAt] ?? 0) < DOUBLE_POST_MS)) return false
  try {
    return await checkPassword(password, doc.password)
  } catch {
    return false
  }
}

// A GET of a used link leads to the login, with the name filled in, since a used link is the only address some
// people keep. On a browser where someone is logged in, it goes home; if that's someone else, it says so.
export function usedLinkRedirect(req, res, doc, alreadyUsedMessage) {
  if (req.user) {
    if (req.user._id !== doc._id) {
      req.flash(
        'error',
        _CC.lang(
          'ACCOUNT_LINK_OTHER_LOGGED_IN',
          _CC.displayNames.get(doc._id),
          _CC.displayNames.get(req.user._id),
        ),
      )
    }
    return res.redirect('/')
  }
  req.flash('success', alreadyUsedMessage)
  req.flash('loginUsername', doc._id)
  return res.redirect('/login')
}

// The POST: sets the password, uses up the code and logs the person in. `fields` names the document's fields:
// { token, expiry, used, usedAt }.
export async function setPasswordFromLink(
  db,
  req,
  res,
  { fields, page, success },
) {
  const code = req.params.code
  const back = () => res.redirect(`${page}/${code}`)
  const password = String(req.body.password ?? '')
  const logIn = (id) =>
    req.login({ _id: id }, (err) => {
      if (err) {
        console.log(err)
        req.flash('error', errorText(err))
        return res.redirect('/')
      }
      req.flash('success', success)
      res.redirect('/')
    })

  const { rows } = await db.allDocs({ include_docs: true })
  let doc = rows.find((row) => row.doc[fields.token] === code)?.doc
  if (!doc) {
    const used = rows.find((row) => row.doc[fields.used] === code)?.doc
    if (used && (await samePassword(password, used, fields)))
      return logIn(used._id)
    // An unknown code used to crash the whole app; the page says the link is invalid, or a used one leads to the login
    return back()
  }
  // The form's field is required; a hand-made post with no password would lock the person out
  if (!password || doc[fields.expiry] < Date.now()) return back()

  const hash = await hashPassword(password)
  for (let tries = 1; ; tries++) {
    doc.password = hash
    doc[fields.used] = code
    doc[fields.usedAt] = Date.now()
    delete doc[fields.token]
    delete doc[fields.expiry]
    try {
      await db.put(doc)
      return logIn(doc._id)
    } catch (error) {
      // The account document also holds the person's list, so someone saving it meanwhile makes this save fail
      // too; then save again on the fresh document. If the code is gone, another post used it first.
      if (error.status !== 409 || tries >= SAVE_TRIES) throw error
      doc = await db.get(doc._id)
      if (doc[fields.token] === code) continue
      if (
        doc[fields.used] === code &&
        (await samePassword(password, doc, fields))
      )
        return logIn(doc._id)
      return back()
    }
  }
}
