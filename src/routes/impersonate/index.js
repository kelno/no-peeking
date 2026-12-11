import express from 'express'

import { endImpersonation, impersonatorOf } from '../../impersonation.js'

// Fork: an admin acting as someone else (admin-settings' impersonate route) goes back to their own account here. The
// session keeps who they really are, set only by that route, so nobody can claim it (impersonation.js). Back in their
// account, they land on the list of the person they were acting as.
export default function (db) {
  const router = express.Router()

  router.post('/stop', async (req, res) => {
    const impersonator = impersonatorOf(req)
    if (!impersonator) return res.redirect('/')
    const actedAs = req.user._id
    endImpersonation(req)

    let doc
    try {
      doc = await db.get(impersonator)
    } catch {
      // The account was removed meanwhile
    }
    if (!doc?.admin) {
      req.logout()
      return res.redirect('/')
    }
    req.login({ _id: impersonator }, (err) => {
      if (err) {
        req.flash('error', err.message)
        return res.redirect('/')
      }
      res.redirect(`/wishlist/${actedAs}`)
    })
  })

  return router
}
