// Fork: an admin acting as someone (routes/impersonate). Who the admin really is rides in the login itself: the
// session's passport `user` is `{ id, by }` instead of the username (index.ts, serializeUser), so any other login on
// the browser replaces it, logging out removes it, and it holds only while `by` is still an admin (deserializeUser).

export function impersonatorOf(req) {
  if (!req.user) return null
  return req.session?.passport?.user?.by ?? null
}

// The user to log in as `target`, keeping who the admin really is: acting as another admin and then as someone else
// still goes back to the first admin, and acting as the first admin is just their own login again
export function actingAs(req, target) {
  const by = impersonatorOf(req) ?? req.user._id
  return target === by ? { _id: by } : { _id: target, impersonatedBy: by }
}
