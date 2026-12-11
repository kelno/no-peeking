// Fork: Express 4 ignores the promise an async route returns, so a rejection in one went unhandled and node stopped
// the app. Upstream has several such routes, such as the admin's page of a user that doesn't exist. As the package
// express-async-errors does (a dependency can't be added, since the deploy keeps upstream image's node_modules), a
// route's rejection now goes to Express's error handling, which answers with the error's status (500 when it has
// none), and the app keeps running. Error handlers, which take four arguments, are left as Express calls them.
import Layer from 'express/lib/router/layer.js'

const handleRequest = Layer.prototype.handle_request

Layer.prototype.handle_request = function (req, res, next) {
  const fn = this.handle
  if (fn.length > 3) return handleRequest.call(this, req, res, next)
  try {
    const result = fn(req, res, next)
    if (result && typeof result.catch === 'function') result.catch(next)
  } catch (err) {
    next(err)
  }
}
