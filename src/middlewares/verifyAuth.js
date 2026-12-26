const ROUGHLY_ONE_YEAR_IN_MILLISECONDS = 1000 * 60 * 60 * 24 * 30 * 12
// The name the project started with (D-10)
const COOKIE_NAME = 'christmas_community.guestpassword'

// What to say to someone sending something from a page that was opened as another account, before "Act as" or another
// login on the same browser, or null. It would otherwise be done in the name of whoever is logged in now. The page says
// whose it is in `viewer` (static/js/forms.js), which a page without scripts doesn't.
export function otherViewerError(req) {
  const viewer = req.body.viewer
  if (viewer === undefined || viewer === req.user._id) return null
  // Someone whose login ended, on a browser that may also visit as a guest
  if (req.user._id === '_CCUNKNOWN') return _CC.lang('LOGIN_ENDED_NOT_SAVED')
  return _CC.lang('LOGIN_CHANGED_NOT_SAVED', _CC.displayNames.get(req.user._id))
}

// verifyAuth() asks this for every form but one holding a file, whose fields are read only after it
export function refuseOtherViewer(req, res, next) {
  const error = otherViewerError(req)
  if (!error) return next()
  req.flash('error', error)
  res.redirect('/')
}

export default function (options) {
  return (req, res, next) => {
    options = options || {}
    let authed
    try {
      authed = req.isAuthenticated()
    } catch {
      return res.send('auth fail')
    }
    if (authed) return refuseOtherViewer(req, res, next)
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
      return refuseOtherViewer(req, res, next)
    }
    // A form sent once the login ended (a page left open, a logout in another tab) would otherwise just show the login,
    // as if the gift or reservation had gone through. Not for someone who opened the page without a login, on a site
    // whose lists are public.
    if (
      !['GET', 'HEAD'].includes(req.method) &&
      req.body.viewer !== '_CCUNKNOWN'
    ) {
      req.flash('error', _CC.lang('LOGIN_ENDED_NOT_SAVED'))
    }
    res.redirect(options.failureRedirect || _CC.config.defaultFailureRedirect)
  }
}
