import {
  setPasswordFromLink,
  usedLinkRedirect,
} from '../../utils/accountLink.js'
import express from 'express'

// Fork: upstream compared `expiry`, a field reset links lack, so they never expired
const fields = {
  token: 'pwToken',
  expiry: 'pwExpiry',
  used: 'usedPwToken',
  usedAt: 'usedPwAt',
}

export default function (db) {
  const router = express.Router()

  router.get('/:code', async (req, res) => {
    const { rows } = await db.allDocs({ include_docs: true })
    const row = rows.find(({ doc }) => doc.pwToken === req.params.code)

    // Fork: a used link leads to the login (utils/accountLink.js)
    const used =
      !row && rows.find(({ doc }) => doc.usedPwToken === req.params.code)
    if (used)
      return usedLinkRedirect(
        req,
        res,
        used.doc,
        _CC.lang('RESET_PASSWORD_ALREADY_USED'),
      )

    res.render('resetpw', { doc: row ? row.doc : undefined })
  })

  // Fork: a double tap, an unknown code and an empty password are handled there
  router.post('/:code', (req, res) =>
    setPasswordFromLink(db, req, res, {
      fields,
      page: '/resetpw',
      success: _CC.lang('RESET_PASSWORD_SUCCESS'),
    }),
  )

  return router
}
