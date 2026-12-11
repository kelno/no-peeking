// Fork: passport's req.logIn and req.logout as promises. passport 0.7 calls their callbacks once the session store has
// written, outside the route, where a throw would stop the app; awaited in a route, a failure goes to Express's error
// handling instead.
export function logIn(req, user) {
  return new Promise((resolve, reject) =>
    req.logIn(user, (error) => (error ? reject(error) : resolve(undefined))),
  )
}

export function logOut(req) {
  return new Promise((resolve, reject) =>
    req.logout((error) => (error ? reject(error) : resolve(undefined))),
  )
}
