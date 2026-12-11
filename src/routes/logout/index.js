import verifyAuth from '../../middlewares/verifyAuth.js'
import express from 'express'
import { logOut } from '../../utils/logins.js'

export default function () {
  const router = express.Router()

  router.get('/', verifyAuth(), (_req, res) => res.render('logout'))
  router.post('/', async (req, res) => {
    // Fork: passport saves the session before replacing it, which would store one for a visitor never logged in
    if (!req.user) return res.redirect('/')
    await logOut(req)
    res.redirect('/')
  })

  return router
}
