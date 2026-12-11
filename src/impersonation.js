// Fork: an admin acting as someone (routes/impersonate). The session holds `impersonation`, who the admin is (`by`)
// and who they act as (`as`); it counts only while the logged-in account is `as`, so a later login on the same
// browser, of anyone, never inherits the way back to the admin's account. It is cleared by setting it to null,
// since session-pouchdb-store merges each save into the session it keeps, so a deleted field would come back.

export function impersonatorOf(req) {
  const impersonation = req.session?.impersonation
  if (!impersonation || !req.user || impersonation.as !== req.user._id) {
    return null
  }
  return impersonation.by
}

export function startImpersonation(req, target) {
  req.session.impersonation = {
    by: impersonatorOf(req) ?? req.user._id,
    as: target,
  }
}

export function endImpersonation(req) {
  // Only when set, so that a visitor's session isn't touched for nothing (saveUninitialized is off)
  if (req.session?.impersonation) req.session.impersonation = null
}
