import { hashPassword } from '../../utils/passwords.js'
import express from 'express'
import { cleanName } from '../../structures/DisplayNames.js'

export default function ({ db, pickDefaultPfp }) {
  const router = express.Router()

  router.get('/', async (_req, res) => {
    const dbInfo = await db.info()
    if (dbInfo.doc_count === 0) {
      res.render('setup', { title: _CC.lang('SETUP_HEADER') })
    } else {
      res.redirect('/')
    }
  })

  router.post('/', async (req, res) => {
    const dbInfo = await db.info()
    if (dbInfo.doc_count === 0) {
      const username = cleanName(req.body.adminUsername)
      // The form's fields are required; a hand-made post without them made an admin nobody could log in as
      const password = `${req.body.adminPassword ?? ''}`
      if (!username || !password) return res.redirect('/setup')
      // The same rules as the admin's later accounts (structures/DisplayNames.js)
      const nameError = await _CC.displayNames.usernameError(username)
      if (nameError) {
        req.flash('error', nameError)
        return res.redirect('/setup')
      }
      // Through a promise, and the save awaited, since a throw in bcrypt's callback stopped the app
      await db.put({
        _id: username,
        password: await hashPassword(password),
        admin: true,
        wishlist: [],
        pfp: await pickDefaultPfp(),
        oauthConnections: {},
      })
    }

    res.redirect('/')
  })

  return router
}
