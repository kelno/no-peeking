const config = {
  dbPrefix: process.env.DB_PREFIX || 'dbs/',
  defaultFailureRedirect: process.env.DEFAULT_FAILURE_REDIRECT || '/login',
  port: Number(process.env.PORT) || 3000,
  host: process.env.HOST || null, // See server.ts
  proxyServer: process.env.PROXY_SERVER || undefined,
  secret: process.env.SECRET || (await import('./secret/index.js')).default,
  sessionMaxAge: Number(process.env.SESSION_MAX_AGE) || 1000 * 60 * 60 * 24 * 7,
  siteTitle: process.env.SITE_TITLE || 'No Peeking wishlists',
  shortTitle: process.env.SHORT_TITLE || 'No Peeking',
  wishlist: (await import('./wishlist/index.js')).default,
  trustProxy:
    process.env.TRUST_PROXY === 'true'
      ? true
      : process.env.TRUST_PROXY || 'loopback',
  pfp: process.env.PFP !== 'false',
  // The first value of the admin's "sizes table" option (structures/Settings.js)
  showSharedInfo: process.env.SHARED_INFO !== 'false',
  language: process.env.LANGUAGE?.toLowerCase() || 'en-us',
  guestPassword: process.env.GUEST_PASSWORD,
  customCSS: process.env.CUSTOM_CSS || null,
  // Off unless asked. It compares the running version with No Peeking's main, and the version stays 1.42.1, the
  // number the project started from, until it numbers its own releases, so for now it would never show anything (D-18).
  updateCheck: process.env.UPDATE_CHECK === 'true',
  oidcIssuer: process.env.OIDC_ISSUER || 'https://accounts.google.com',
  oidcAuthorizationURL:
    process.env.OIDC_AUTHORIZATION_URL ||
    'https://accounts.google.com/o/oauth2/auth',
  oidcTokenURL:
    process.env.OIDC_TOKEN_URL || 'https://oauth2.googleapis.com/token',
  oidcUserInfoURL: process.env.OIDC_USERINFO_URL || null,
  oidcClientId:
    process.env.OIDC_CLIENT_ID || process.env.GOOGLE_CLIENT_ID || null,
  oidcClientSecret:
    process.env.OIDC_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET || null,
  oidcProviderName: process.env.OIDC_PROVIDER_NAME || 'Google',
  oidcEnabled: false,
  pfpUploadMaxSize: process.env.UPLOAD_PFP_MAX_SIZE || 5,
  rootUrl: appendSlash(process.env.ROOT_URL ?? process.env.ROOT_PATH ?? '/'),
  base: '', // automatically set below
  oidcAutoCreateUser: process.env.OIDC_AUTO_CREATE_USER === 'true',
}

if (config.guestPassword) config.wishlist.public = false
if (config.guestPassword === 'ReplaceWithYourGuestPassword') {
  console.error('Error: Guest password should be changed from default.')
  process.exit(1)
}

if (config.oidcClientId != null && config.oidcClientSecret != null) {
  config.oidcEnabled = true
}

// The base path is used in HTML templates rather than the fully qualified path, mostly for legacy reasons. It also has the following advantages:
//  * It saves a tiny amount of bandwidth.
//  * It allows the admin to deploy to multiple subdomains. This isn't really supported, but it's nice if the admin migrates domains on the same path (typically /), and can keep the old one around because users won't migrate immediately.
// This used to be set with ROOT_PATH, but is now calculated based on ROOT_URL, which falls back to the former if unset.
// rootUrl may be a fully-qualified `https://domain/path/`-style value, or may simply be `/`, or a subpath.
try {
  config.base = new URL(config.rootUrl).pathname
} catch {
  config.base = config.rootUrl
}

try {
  // Abusing the URL constructor to prevent the following code from erroring if we have a non-URL.
  new URL(config.dbPrefix)
  console.error(
    'Error: No Peeking does not support external CouchDB instances. DB_PREFIX must be a local path.',
  )
  process.exit(1)
} catch {
  // Is not a valid URL, so we allow it
}

function appendSlash(path: string) {
  if (path.endsWith('/')) return path
  return path + '/'
}

export default config
