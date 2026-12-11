import express from 'express'

import { LANGUAGE_COOKIE, isOfferedLanguage } from '../../Language.js'

const YEAR = 365 * 24 * 60 * 60 * 1000

// Fork: the language picker at the bottom of each page (includes/languagePicker.pug). An offered language is kept in
// a cookie for a year; "automatic" removes it, so the browser's languages decide again (Language.ts).
export default function () {
  const router = express.Router()

  router.post('/', (req, res) => {
    const code = String(req.body.language ?? '').toLowerCase()
    const cookie = {
      path: _CC.config.base,
      httpOnly: true,
      sameSite: 'lax',
    }
    if (isOfferedLanguage(code)) {
      res.cookie(LANGUAGE_COOKIE, code, { ...cookie, maxAge: YEAR })
    } else {
      res.clearCookie(LANGUAGE_COOKIE, cookie)
    }
    res.redirect(backTo(req.body.back))
  })

  return router
}

// The page the picker was on, as a path under the site's base (res.redirect adds the base); anything else, the home
// page, so the form can't send a visitor to another site
function backTo(back) {
  const base = _CC.config.base
  if (typeof back !== 'string' || !back.startsWith(base)) return '/'
  const path = '/' + back.slice(base.length)
  if (path.startsWith('//') || path.includes('\\')) return '/'
  return path
}
