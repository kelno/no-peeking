import passport from 'passport'
import express from 'express'
import { logIn } from '../../utils/logins.js'

export default function ({ config }) {
  const router = express.Router()

  router.get('/', (req, res) => {
    if (req.isAuthenticated()) {
      res.redirect('/')
    } else {
      res.render('login', {
        oidcEnabled: config.oidcEnabled,
        // Fork: the name typed at a failed login, kept in the session rather than in the address (below)
        username: req.flash('loginUsername')[0] ?? '',
      })
    }
  })

  router.post(
    '/',
    // Fork: on failure, the strategy's own message, in the site's language, and the login page keeps the name typed.
    // Passport calls this from the strategy's own callbacks, outside the route, where a throw would stop the app, so
    // one goes to Express instead, the login's included (utils/logins.js).
    (req, res, next) => {
      passport.authenticate(
        'local',
        // Fork: passport-local's own was English "Missing credentials"
        { badRequestMessage: _CC.lang('LOGIN_MISSING_CREDENTIALS') },
        (err, user, info) => {
          try {
            if (err) return next(err)
            if (!user) {
              if (info?.message) req.flash('error', info.message)
              const username = String(req.body.username ?? '').slice(0, 100)
              if (username) req.flash('loginUsername', username)
              return res.redirect('/login')
            }
            logIn(req, user)
              .then(() => res.redirect('/'))
              .catch((err) => next(err))
          } catch (err) {
            next(err)
          }
        },
      )(req, res, next)
    },
  )
  return router
}
