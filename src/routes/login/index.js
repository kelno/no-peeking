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
    // Fork: on failure, the strategy's own message, in the site's language, and the login page keeps the name typed
    (req, res, next) => {
      passport.authenticate('local', (err, user, info) => {
        if (err) return next(err)
        if (!user) {
          if (info?.message) req.flash('error', info.message)
          const username = String(req.body.username ?? '').slice(0, 100)
          return res.redirect(
            username
              ? `/login?username=${encodeURIComponent(username)}`
              : '/login',
          )
        }
        req.logIn(user, (err) => (err ? next(err) : res.redirect('/')))
      })(req, res, next)
    },
  )
  return router
}
