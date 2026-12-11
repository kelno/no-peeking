import { checkPassword, hashPassword } from '../../utils/passwords.js'
import express from 'express'

export default function (db) {
  const router = express.Router()

  router.get('/:code', async (req, res) => {
    const { rows } = await db.allDocs({ include_docs: true })
    const row = rows.find(({ doc }) => doc.signupToken === req.params.code)

    // Fork: a link already used is the only address some people keep, so it leads to the login, with their name
    // filled in, rather than to a page saying the account may have been deleted
    const used =
      !row && rows.find(({ doc }) => doc.usedSignupToken === req.params.code)
    if (used) {
      if (req.user) return res.redirect('/')
      req.flash('success', _CC.lang('CONFIRM_ACCOUNT_ALREADY_USED'))
      req.flash('loginUsername', used.doc._id)
      return res.redirect('/login')
    }

    res.render('confirm-account', { doc: row ? row.doc : undefined })
  })

  router.post('/:code', async (req, res) => {
    const row = (await db.allDocs({ include_docs: true })).rows.find(
      ({ doc }) => doc.signupToken === req.params.code,
    )
    // Fork: an unknown code used to crash the whole app. The page itself says the link is invalid.
    if (!row) return res.redirect(`/confirm-account/${req.params.code}`)
    const { doc } = row

    if (doc.expiry < new Date().getTime())
      return res.redirect(`/confirm-account/${req.params.code}`)

    doc.password = await hashPassword(req.body.password)
    doc.usedSignupToken = doc.signupToken // Fork: see the page above
    delete doc.signupToken
    delete doc.expiry

    try {
      await db.put(doc)
    } catch {
      // Fork: the same link posted twice at once (a double tap) loses to the first post. Upstream's failed save went
      // unhandled inside bcrypt's callback and stopped the app. If the first post saved this same password, this one
      // logs in too, since the browser shows the answer to the last tap.
      const saved = await db.get(doc._id)
      if (!(await checkPassword(req.body.password, saved.password))) {
        return res.redirect(`/confirm-account/${req.params.code}`)
      }
    }

    req.login({ _id: doc._id }, (err) => {
      if (err) {
        console.log(err)
        req.flash('error', err.message)
        return res.redirect('/')
      }
      req.flash('success', _CC.lang('CONFIRM_ACCOUNT_SUCCESS'))
      res.redirect('/')
    })
  })

  return router
}
