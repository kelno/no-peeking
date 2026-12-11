import bcrypt from 'bcrypt-nodejs'

// Fork: bcrypt-nodejs answers through callbacks, where a throw (a failed save after it, a form field sent twice)
// escaped Express and stopped the app. As promises, a route's failure reaches Express, which answers 500
// (asyncRouteErrors.js). Fields are made strings, since a field sent twice arrives as a list.

export function hashPassword(password) {
  return new Promise((resolve, reject) =>
    bcrypt.hash(String(password ?? ''), null, null, (err, hash) =>
      err ? reject(err) : resolve(hash),
    ),
  )
}

export function checkPassword(password, hash) {
  return new Promise((resolve, reject) =>
    bcrypt.compare(String(password ?? ''), hash, (err, correct) =>
      err ? reject(err) : resolve(correct),
    ),
  )
}
