import verifyAuth from '../../middlewares/verifyAuth.js'
import express from 'express'

import { endImpersonation } from '../../impersonation.js'

export default function () {
  const router = express.Router()

  router.get('/', verifyAuth(), (_req, res) => res.render('logout'))
  router.post('/', (req, res) => {
    req.logout()
    // Fork: logging out while acting as someone ends both (impersonation.js)
    endImpersonation(req)
    res.redirect('/')
  })

  return router
}
