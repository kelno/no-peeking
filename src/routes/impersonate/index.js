import express from 'express'

import { impersonatorOf } from '../../impersonation.js'
import { logIn } from '../../utils/logins.js'

// Fork: an admin acting as someone else (admin-settings' impersonate route) goes back to their own account here. The
// login itself holds who they really are, set only by that route, so nobody can claim it (impersonation.js). Back in
// their account, they land on the list of the person they were acting as.
export default function () {
  const router = express.Router()

  router.post('/stop', async (req, res) => {
    const impersonator = impersonatorOf(req)
    if (!impersonator) return res.redirect('/')
    const actedAs = req.user._id
    // The login only holds while the impersonator is an admin (server.ts, deserializeUser), so this one still is
    await logIn(req, { _id: impersonator })
    res.redirect(`/wishlist/${actedAs}`)
  })

  return router
}
