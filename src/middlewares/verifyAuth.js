const ROUGHLY_ONE_YEAR_IN_MILLISECONDS = 1000 * 60 * 60 * 24 * 30 * 12
// The name the project started with (D-10)
const COOKIE_NAME = 'christmas_community.guestpassword'

export default function (options) {
  return (req, res, next) => {
    options = options || {}
    let authed
    try {
      authed = req.isAuthenticated()
    } catch {
      return res.send('auth fail')
    }
    if (authed) return next()
    if (
      _CC.config.guestPassword &&
      (req.query.pw === _CC.config.guestPassword ||
        req.cookies[COOKIE_NAME] === _CC.config.guestPassword)
    ) {
      req.user = {
        _id: '_CCUNKNOWN',
      }
      res.cookie(COOKIE_NAME, _CC.config.guestPassword, {
        maxAge: ROUGHLY_ONE_YEAR_IN_MILLISECONDS,
      })
      return next()
    }
    // A form sent once the login ended (a page left open, a logout in another tab) would otherwise just show the login,
    // as if the gift or reservation had gone through
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      req.flash('error', _CC.lang('LOGIN_ENDED_NOT_SAVED'))
    }
    res.redirect(options.failureRedirect || _CC.config.defaultFailureRedirect)
  }
}
