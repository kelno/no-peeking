import passport from 'passport'
import express from 'express'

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
    (_req, _res, next) => {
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
