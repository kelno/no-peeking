import Wishlist from './wishlist/index.js'

import express from 'express'

import { otherViewerError } from '../../middlewares/verifyAuth.js'

export default function () {
  const router = express.Router()

  // Answered in JSON, as the page's script reads it (static/js/wishlist.js), rather than sent to the login page
  router.use((req, res, next) => {
    if (!req.isAuthenticated()) {
      return res.status(401).send({ error: _CC.lang('LOGIN_ENDED_NOT_SAVED') })
    }
    const error = otherViewerError(req)
    if (error) return res.status(409).send({ error })
    next()
  })

  router.get('/', (_req, res) => {
    res.send({
      api: true,
    })
  })

  router.use('/wishlist', Wishlist())

  return router
}
