import passport from 'passport'
import express from 'express'

import verifyAuth from '../../middlewares/verifyAuth.js'
import { changeUser } from '../../utils/changeUsers.js'

export default function ({ db }) {
  const router = express.Router()

  // What changes someone's login or account here is a POST, since a gift's picture may have any address, and opening its
  // list would send a GET to it. With the browser still logged in at the provider, that logged the reader in as whoever
  // that was, who may see what's reserved for them. The provider's answers can only be GETs, and carry a state.
  router.post(
    '/',
    passport.authenticate('oidc-login', {
      scope: ['openid', 'profile'],
    }),
  )

  // The provider sends people back with a code or an error. passport starts a login when there's neither, so these two
  // addresses, which must be GETs, would do what the POSTs above are there to prevent.
  router.get(['/redirect', '/link/redirect'], (req, res, next) => {
    if (req.query.code || req.query.error) return next()
    res.redirect('/')
  })

  // Callback route once OIDC has authenticated the user
  router.get(
    '/redirect',
    passport.authenticate('oidc-login', {
      successRedirect: '/',
      failureRedirect: '/login',
      failureMessage: 'Unable to sign-in using OIDC',
      failureFlash: true,
    }),
  )

  router.post(
    '/link',
    verifyAuth(),
    passport.authorize('oidc-link', {
      scope: ['profile'],
    }),
  )

  router.get(
    '/link/redirect',
    verifyAuth(),
    // authorize rather than authenticate, which would log in again as the account just linked: an admin acting as its
    // owner would stop acting and be them for good, and the message saying it's linked went with the old session
    passport.authorize('oidc-link', {
      failureRedirect: '/profile',
      failureFlash: true,
    }),
    (_req, res) => {
      res.redirect('/profile')
    },
  )

  router.post('/unlink', verifyAuth(), async (req, res) => {
    try {
      // req.user, since the session's passport.user may be { id, by } (impersonation.js)
      await changeUser(db, req.user._id, (user) => {
        delete user.oauthConnections.oidc
      })
      req.flash('success', _CC.lang('LOGIN_SSO_UNLINK_SUCCESS'))
    } catch (_err) {
      req.flash('error', _CC.lang('LOGIN_SSO_UNLINK_FAILURE'))
    }
    res.redirect('/profile')
  })

  return router
}
