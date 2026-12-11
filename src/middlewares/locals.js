import config from '../config/index.js'
import { impersonatorOf } from '../impersonation.js'

export default function (req, res, next) {
  res.locals.config = config
  res.locals.req = req
  res.locals.lang = _CC.lang
  // Fork: the admin's username while they act as someone, else null (impersonation.js)
  res.locals.impersonator = impersonatorOf(req)
  // Fork: the name to show for an account (structures/DisplayNames.js)
  res.locals.displayName = (username) => _CC.displayNames.get(username)
  next()
}
