import publicRoute from '../middlewares/publicRoute.js'
import express from 'express'
import path from 'path'
import ensurePfp from '../utils/ensurePfp.js'

import Api from './api/index.js'
import Setup from './setup/index.js'
import Login from './login/index.js'
import Logout from './logout/index.js'
import Impersonate from './impersonate/index.js'
import Language from './language/index.js'
import {
  accountLinkRouter,
  INVITE_LINK,
  RESET_LINK,
} from '../utils/accountLink.js'
import Wishlist from './wishlist/index.js'
import SupportedSites from './supported-sites/index.js'
import Profile from './profile/index.js'
import AdminSettings from './adminSettings/index.js'
import ManifestJson from './manifest.json/index.js'
import OIDC from './oidc/index.js'

export default ({ db, config }) => {
  // A failure is logged, since an unhandled rejection would stop the app
  ;(async () => {
    const { rows } = await db.allDocs({ include_docs: true })
    for (const row of rows) {
      await ensurePfp(db, config, row.id)
    }
  })().catch((error) =>
    console.log('Default profile pictures not assigned:', `${error}`),
  )

  const router = express.Router()

  router.use('/', express.static(path.resolve('./src/static')))

  // Pages show what their visitor may see and nobody else, so the browser must not keep them: on a shared one, the back
  // button showed a list's owner their own list as the person logged in before had seen it, reservations included (D-03)
  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })

  router.get(
    '/',
    async (_req, res, next) => {
      const dbInfo = await db.info()
      if (dbInfo.doc_count === 0) {
        res.redirect('/setup')
      } else {
        next()
      }
    },
    publicRoute(),
    (_req, res) => {
      res.redirect('/wishlist')
    },
  )

  router.use('/api', Api())

  router.use(
    '/setup',
    Setup({ db, ensurePfp: (username) => ensurePfp(db, config, username) }),
  )

  router.use('/login', Login({ config }))
  router.use('/logout', Logout())
  router.use('/impersonate', Impersonate())
  router.use('/language', Language())
  router.use('/resetpw', accountLinkRouter(db, RESET_LINK))
  router.use('/confirm-account', accountLinkRouter(db, INVITE_LINK))

  router.use('/wishlist', Wishlist(db))
  router.use('/supported-sites', SupportedSites())

  router.use(
    '/profile',
    Profile({
      db,
      ensurePfp: (username) => ensurePfp(db, config, username),
    }),
  )

  router.use(
    '/admin-settings',
    AdminSettings({
      db,
      ensurePfp: (username) => ensurePfp(db, config, username),
    }),
  )

  router.use('/manifest.json', ManifestJson({ config }))

  router.use('/auth/oidc', OIDC({ db }))

  return router
}
