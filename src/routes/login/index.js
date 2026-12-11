import passport from 'passport'
import express from 'express'

import { endImpersonation } from '../../impersonation.js'

export default function ({ config }) {
  const router = express.Router()

  router.get('/', (req, res) => {
    if (req.isAuthenticated()) {
      res.redirect('/')
    } else {
      res.render('login', { oidcEnabled: config.oidcEnabled })
    }
  })

  router.post(
    '/',
    (req, _res, next) => {
      // Fork: a login on this browser ends any acting as someone (impersonation.js)
      endImpersonation(req)
      next()
    },
    passport.authenticate('local', {
      successRedirect: '/',
      failureRedirect: '/login',
      // Fork: the strategy's own message, in the site's language
      failureFlash: true,
    }),
  )
  return router
}
