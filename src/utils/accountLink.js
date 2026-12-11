import express from 'express'
import { logIn as logInAs } from './logins.js'

import { checkPassword, hashPassword } from './passwords.js'
import { errorText } from './errorText.js'

// Fork: an invite link (confirm-account) and a password-reset link (resetpw) are one router and one page
// (views/accountLink.pug), told apart by these settings. The account document holds the link's code in `token`, until
// `expiry`; once used, the code moves to `used`, and the time to `usedAt`. `strings` names each text's string.
export const INVITE_LINK = {
  page: '/confirm-account',
  fields: {
    token: 'signupToken',
    expiry: 'expiry',
    used: 'usedSignupToken',
    usedAt: 'usedSignupAt',
  },
  strings: {
    headerValid: 'CONFIRM_ACCOUNT_HEADER_VALID',
    headerInvalid: 'CONFIRM_ACCOUNT_HEADER_INVALID',
    label: 'CONFIRM_ACCOUNT_SET_PW_LABEL',
    button: 'CONFIRM_ACCOUNT_SET_PW_BUTTON',
    expired: 'CONFIRM_ACCOUNT_EXPIRED',
    invalid: 'CONFIRM_ACCOUNT_INVALID',
    alreadyUsed: 'CONFIRM_ACCOUNT_ALREADY_USED',
    success: 'CONFIRM_ACCOUNT_SUCCESS',
  },
  // The username, since it's what the person will type to log in
  greeting: (doc) => _CC.lang('CONFIRM_ACCOUNT_SET_PW_TEXT', doc._id),
}

export const RESET_LINK = {
  page: '/resetpw',
  // Upstream compared `expiry`, a field reset links lack, so they never expired
  fields: {
    token: 'pwToken',
    expiry: 'pwExpiry',
    used: 'usedPwToken',
    usedAt: 'usedPwAt',
  },
  strings: {
    headerValid: 'RESET_PASSWORD_HEADER_VALID',
    headerInvalid: 'RESET_PASSWORD_HEADER_INVALID',
    label: 'RESET_PASSWORD_PASSWORD',
    button: 'RESET_PASSWORD_BUTTON',
    expired: 'RESET_PASSWORD_GREETING_EXPIRED',
    invalid: 'RESET_PASSWORD_GREETING_INVALID',
    alreadyUsed: 'RESET_PASSWORD_ALREADY_USED',
    success: 'RESET_PASSWORD_SUCCESS',
  },
  greeting: (doc) =>
    _CC.lang('RESET_PASSWORD_GREETING_VALID', _CC.displayNames.get(doc._id)),
}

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

export function accountLinkRouter(db, link) {
  const router = express.Router()
  const { fields, strings, page } = link
  router.get('/:code', (req, res) => showLink(db, req, res, link))
  router.post('/:code', (req, res) =>
    setPasswordFromLink(db, req, res, {
      fields,
      page,
      success: _CC.lang(strings.success),
    }),
  )
  return router
}

async function showLink(db, req, res, { fields, strings, greeting }) {
  const { rows } = await db.allDocs({ include_docs: true })
  const doc = rows.find((row) => row.doc[fields.token] === req.params.code)?.doc
  if (!doc) {
    const used = rows.find((row) => row.doc[fields.used] === req.params.code)
    if (used) return usedLinkRedirect(req, res, used.doc, strings.alreadyUsed)
  }
  const text = Object.fromEntries(
    Object.entries(strings).map(([key, name]) => [key, _CC.lang(name)]),
  )
  res.render('accountLink', {
    doc,
    expired: doc && !(doc[fields.expiry] > Date.now()),
    greeting: doc && greeting(doc),
    text,
  })
}

// A used link leads to the login, with the name filled in, since a used link is the only address some people keep.
// On a browser where someone is logged in, it goes home; if that's someone else, it says so.
function usedLinkRedirect(req, res, doc, alreadyUsed) {
  if (req.user) {
    if (req.user._id !== doc._id) {
      req.flash(
        'error',
        _CC.lang(
          'ACCOUNT_LINK_OTHER_LOGGED_IN',
          _CC.displayNames.get(doc._id),
          _CC.displayNames.get(req.user._id),
          doc._id,
        ),
      )
    }
    return res.redirect('/')
  }
  req.flash('success', _CC.lang(alreadyUsed))
  req.flash('loginUsername', doc._id)
  return res.redirect('/login')
}

// The POST: sets the password, uses up the code and logs the person in
async function setPasswordFromLink(db, req, res, { fields, page, success }) {
  const code = req.params.code
  // The page says the link is invalid, or a used one leads to the login
  const back = () => res.redirect(`${page}/${code}`)
  const password = String(req.body.password ?? '')
  const logIn = async (id) => {
    try {
      await logInAs(req, { _id: id })
    } catch (err) {
      console.log(err)
      req.flash('error', errorText(err))
      return res.redirect('/')
    }
    req.flash('success', success)
    res.redirect('/')
  }

  const { rows } = await db.allDocs({ include_docs: true })
  let doc = rows.find((row) => row.doc[fields.token] === code)?.doc
  if (!doc) {
    const used = rows.find((row) => row.doc[fields.used] === code)?.doc
    if (used && (await samePassword(password, used, fields)))
      return logIn(used._id)
    return back()
  }
  // The form's field is required; a hand-made post with no password would lock the person out
  if (!password || !(doc[fields.expiry] > Date.now())) return back()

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
