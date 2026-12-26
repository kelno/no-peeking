import passport from 'passport'
import express from 'express'

import verifyAuth from '../../middlewares/verifyAuth.js'
import { changeUser } from '../../utils/changeUsers.js'

export default function ({ db }) {
  const router = express.Router()

  router.get(
    '/',
    passport.authenticate('oidc-login', {
      scope: ['openid', 'profile'],
    }),
  )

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

  router.get(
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

  // A POST, since a gift's picture may have any address, and opening its list would send a GET to it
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
