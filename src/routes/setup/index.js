import { hashPassword } from '../../utils/passwords.js'
import express from 'express'

export default function ({ db, ensurePfp }) {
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
      const username = `${req.body.adminUsername ?? ''}`.trim()
      // Fork: through a promise, and the save awaited, since a throw in bcrypt's callback stopped the app
      await db.put({
        _id: username,
        password: await hashPassword(req.body.adminPassword),
        admin: true,
        wishlist: [],
        oauthConnections: {},
      })
      await ensurePfp(username)
    }

    res.redirect('/')
  })

  return router
}
