import {
  setPasswordFromLink,
  usedLinkRedirect,
} from '../../utils/accountLink.js'
import express from 'express'

const fields = {
  token: 'signupToken',
  expiry: 'expiry',
  used: 'usedSignupToken',
  usedAt: 'usedSignupAt',
}

export default function (db) {
  const router = express.Router()

  router.get('/:code', async (req, res) => {
    const { rows } = await db.allDocs({ include_docs: true })
    const row = rows.find(({ doc }) => doc.signupToken === req.params.code)

    // Fork: a used link leads to the login (utils/accountLink.js)
    const used =
      !row && rows.find(({ doc }) => doc.usedSignupToken === req.params.code)
    if (used)
      return usedLinkRedirect(
        req,
        res,
        used.doc,
        _CC.lang('CONFIRM_ACCOUNT_ALREADY_USED'),
      )

    res.render('confirm-account', { doc: row ? row.doc : undefined })
  })

  // Fork: a double tap, an unknown code and an empty password are handled there
  router.post('/:code', (req, res) =>
    setPasswordFromLink(db, req, res, {
      fields,
      page: '/confirm-account',
      success: _CC.lang('CONFIRM_ACCOUNT_SUCCESS'),
    }),
  )

  return router
}
