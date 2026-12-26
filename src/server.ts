import { Strategy as LocalStrategy } from 'passport-local'
import OpenIDConnectStrategy from 'passport-openidconnect'
import session from 'express-session'
import flash from './middlewares/flash.js'
import passport from 'passport'
import express from 'express'
import path from 'path'
import fs from 'fs/promises'
import CookieParser from 'cookie-parser'
import { customAlphabet } from 'nanoid'

import config from './config/index.js'
import PouchDB from './PouchDB.js'
import logger from './logger.js'
import { doDbMigrations } from './dbMigration.js'
import { pickDefaultPfp } from './utils/ensurePfp.js'
import { changeUser } from './utils/changeUsers.js'
import { checkPassword } from './utils/passwords.js'
import { sessionMaxAgeMs } from './structures/Settings.js'
import { SessionStore } from './sessionStore.js'
import { cleanName, nameKey } from './structures/DisplayNames.js'
import { IMPERSONATED_BY } from './impersonation.js'

// from https://github.com/ai/nanoid/blob/main/url-alphabet/index.js
const nanoidWithoutUnderscores = customAlphabet(
  'useandom-26T198340PX75pxJACKVERYMINDBUSHWOLFGQZbfghjklqvwyzrict',
)

_CC.uploadDir = path.join(config.dbPrefix, 'uploads')
await fs.mkdir(_CC.uploadDir, { recursive: true })

await doDbMigrations()

const app = express()
app.set('base', config.base)
app.set('trust proxy', config.trustProxy)

// The visitor's language first, so that everything after it runs in that language (Language.ts), and cookies
// just before it, since a language the visitor chose is kept in one
app.use(CookieParser())
app.use((await import('./Language.js')).languageMiddleware)

// https://github.com/Wingysam/Christmas-Community/issues/17#issuecomment-1824863081
app.use((req, res, next) => {
  if (
    !req.session?.passport ||
    Object.keys(req.session?.passport)?.length === 0
  ) {
    res.clearCookie('christmas_community.connect.sid', { path: '/wishlist' })
  }
  next()
})

// Under the site's path, where CC.getUrlForPfp points; at the domain's root, a site under /noel/ never found them
app.use(`${config.base}uploads`, express.static(_CC.uploadDir))

const db = _CC.usersDb

// A name typed with other capitals ("mamie" for "Mamie") finds its account, since phones capitalise by
// themselves (D-08). New accounts can't differ from another only by case (structures/DisplayNames.js); if older
// ones do, their exact name is needed.
// Longer than any username, since nameKey takes time in the square of some texts' length, the app answers nobody
// meanwhile, and anyone on the internet can try a name
const TYPED_NAME_MAX_LENGTH = 200
async function findAccount(username: string) {
  try {
    return await db.get(username)
  } catch (err: any) {
    if (err.message !== 'missing') throw err
    if (username.length > TYPED_NAME_MAX_LENGTH) throw err
    const wanted = nameKey(username)
    const { rows } = await db.allDocs()
    const matches = rows.filter((row) => nameKey(row.id) === wanted)
    if (matches.length !== 1) throw err
    return await db.get(matches[0].id)
  }
}

passport.use(
  'local',
  new LocalStrategy((username, password, done) => {
    // As text, since a field sent twice arrives as a list, on which trim() threw and answered an error page
    username = String(username).trim()
    password = String(password)
    findAccount(username)
      .then((doc: any) => {
        // An account whose invite wasn't used yet has no password, and bcrypt failed on it without a word
        if (!doc.password) {
          return done(null, false, {
            message: _CC.lang('LOGIN_NO_PASSWORD_YET'),
          })
        }
        return checkPassword(password, doc.password).then((correct) =>
          correct
            ? done(null, doc)
            : done(null, false, {
                message: _CC.lang('LOGIN_INCORRECT_PASSWORD'),
              }),
        )
      })
      .catch((err) => {
        if (err.message === 'missing')
          return done(null, false, {
            message: _CC.lang('LOGIN_INCORRECT_USERNAME'),
          })
        return done(err)
      })
  }),
)

if (config.oidcEnabled) {
  passport.use(
    'oidc-login',
    new OpenIDConnectStrategy(
      {
        issuer: config.oidcIssuer,
        authorizationURL: config.oidcAuthorizationURL,
        tokenURL: config.oidcTokenURL,
        userInfoURL: config.oidcUserInfoURL,
        clientID: config.oidcClientId,
        clientSecret: config.oidcClientSecret,
        callbackURL: config.rootUrl + 'auth/oidc/redirect',
      },
      async (_issuer, profile, done) => {
        const oidcId = `${profile.id}`.trim() // Some providers send a number
        try {
          // Try to get the user from the database
          const docs = await db.find({
            selector: { 'oauthConnections.oidc': { $eq: oidcId } },
          })
          if (docs.docs.length === 1) {
            return done(null, docs.docs[0])
          } else if (config.oidcAutoCreateUser) {
            // Auto-create user if enabled
            const username = cleanName(
              profile.username ||
                profile.displayName ||
                profile.emails?.[0]?.value ||
                oidcId,
            )
            // The same rules as accounts the admin makes, and the identity provider's display name only when
            // it would pass on the profile, since it shows everywhere (structures/DisplayNames.js)
            const nameError = await _CC.displayNames.usernameError(username)
            if (nameError) return done(null, false, { message: nameError })
            const displayName = cleanName(profile.displayName)
            const newUser = {
              _id: username,
              username,
              ...(displayName &&
              !(await _CC.displayNames.displayNameError(displayName, username))
                ? { displayName }
                : {}),
              emails: profile.emails || [],
              oauthConnections: { oidc: oidcId },
              createdAt: new Date().toISOString(),
              wishlist: [],
              pfp: await pickDefaultPfp(db, config),
              // Add any other required fields here
            }
            try {
              await _CC.sessionStore.endLogins(username)
              await db.put(newUser)
              const createdUser = await db.get(username)
              return done(null, createdUser)
            } catch (err) {
              return done(err)
            }
          } else {
            // Handle other errors, including missing user
            return done(null, false, {
              message: _CC.lang('LOGIN_SSO_UNKNOWN_USER'),
            })
          }
        } catch (err) {
          // Handle other errors, including missing user
          if (err.message === 'missing') {
            return done(null, false, {
              message: _CC.lang('LOGIN_SSO_UNKNOWN_USER'),
            })
          }
          return done(err)
        }
      },
    ),
  )

  passport.use(
    'oidc-link',
    new OpenIDConnectStrategy(
      {
        issuer: config.oidcIssuer,
        authorizationURL: config.oidcAuthorizationURL,
        tokenURL: config.oidcTokenURL,
        userInfoURL: config.oidcUserInfoURL,
        clientID: config.oidcClientId,
        clientSecret: config.oidcClientSecret,
        callbackURL: config.rootUrl + 'auth/oidc/link/redirect',
        passReqToCallback: true,
      },
      async (req, _issuer, profile, done) => {
        const oidcId = `${profile.id}`.trim() // Some providers send a number

        // Whatever fails goes to `done`, since passport waits for nothing else and the app would stop
        try {
          const docs = await db.find({
            selector: { 'oauthConnections.oidc': { $eq: oidcId } },
          })
          if (docs.docs.length === 1) {
            req.flash(
              'error',
              _CC.lang('LOGIN_SSO_LINK_FAILURE_ACCOUNT_EXISTS'),
            )
            return done(null)
          }
          await changeUser(db, req.user._id, (user) => {
            user.oauthConnections ??= {}
            user.oauthConnections.oidc = oidcId
          })
          req.flash('success', _CC.lang('LOGIN_SSO_LINK_SUCCESS'))
          return done(null, req.user)
        } catch (err) {
          req.flash('error', _CC.lang('LOGIN_SSO_LINK_FAILURE'))
          return done(err)
        }
      },
    ),
  )
}

// An admin acting as someone is logged in as them with who they really are, `{ id, by }` (impersonation.js)
passport.serializeUser((user, callback) =>
  callback(
    null,
    user[IMPERSONATED_BY]
      ? { id: user._id, by: user[IMPERSONATED_BY] }
      : user._id,
  ),
)

passport.deserializeUser((stored, callback) => {
  const acting = typeof stored === 'object' && stored !== null
  void Promise.all([
    db.get(acting ? stored.id : stored),
    acting ? db.get(stored.by) : null,
  ])
    // Acting as someone lasts only while the real account is still an admin
    .then(([dbUser, by]) => (!acting || by.admin ? dbUser : null))
    .catch(() => null)
    .then((dbUser) => callback(null, dbUser))
})

// https://stackoverflow.com/a/54426950
app.use((_req, res, next) => {
  const redirector = res.redirect
  res.redirect = function (url) {
    const base = this.req.app.set('base')
    if (base && url.startsWith('/')) url = base + url.substr(1)
    redirector.call(this, url)
  }
  next()
})

// A description has no length limit (D-04), but Express refuses a form over 100 kB by default, about 16,000 accented
// letters as a browser sends them, with a bare error page. The limit left is only there for the app's memory, since
// forms are read before the login is checked.
app.use(express.urlencoded({ limit: '2mb' }))
// Express 5 leaves req.body undefined for a post without a body, and the routes read its fields
app.use((req, _res, next) => {
  req.body ??= {}
  next()
})
// express-session gives each new session a copy of this object, so changing it changes how long logins made
// afterwards last; the admin's option changes it (structures/Settings.js)
const sessionCookie = {
  maxAge: sessionMaxAgeMs(_CC.settings),
  // No form of the app carries a token, so the browser must not send the login with another site's posts (D-10)
  sameSite: 'lax' as const,
}
_CC.settings.onChange(() => {
  sessionCookie.maxAge = sessionMaxAgeMs(_CC.settings)
})
// The app's own store, which also ends a login for good at logout (sessionStore.js)
// Compacted, so that a session's earlier and removed revisions leave the disk, not only the store's view
const sessionStore = new SessionStore(
  new PouchDB('sessions', { auto_compaction: true }),
)
_CC.sessionStore = sessionStore
// Logins made before the store kept the cookie's options (before 2026-12-11) got a session cookie without a path,
// which the browser files under the site's path ("/noel" for "/noel/"). Being more specific than the real one at "/",
// it is sent first and read instead, so once its session has ended, by a logout or its expiry, every new login is
// hidden behind it. A request carrying the session cookie more than once has those stale ones cleared, and uses the
// last one, since browsers send cookies with longer paths first, so the one at "/" comes last.
app.use((req, res, next) => {
  const cookies = req.headers.cookie?.split(/;\s*/) ?? []
  const isSession = (cookie: string) =>
    cookie.startsWith('christmas_community.connect.sid=')
  if (cookies.filter(isSession).length > 1) {
    const last = cookies.findLast(isSession)
    req.headers.cookie = cookies
      .filter((cookie) => !isSession(cookie) || cookie === last)
      .join('; ')
    for (const path of new Set([config.base, config.base.replace(/\/$/, '')])) {
      if (path && path !== '/') {
        res.clearCookie('christmas_community.connect.sid', { path })
      }
    }
  }
  next()
})
app.use(
  session({
    secret: config.secret,
    resave: false,
    // No stored session for visitors who never log in, which the store never deletes
    saveUninitialized: false,
    store: sessionStore,
    cookie: sessionCookie,
    // The name the project started with, so logins made before it was renamed still hold (D-10)
    name: 'christmas_community.connect.sid',
    genid: () => nanoidWithoutUnderscores(),
  }),
)
app.use((req, res, next) => {
  const basepath = req.path.substring(0, req.path.lastIndexOf('/'))

  // Clear cookies for paths that are not the base path. See #17
  // A cookie's path can't hold a ";", which an address can (a username with one), and Express throws when given one
  if (basepath.length > config.base.length && !/[^ -:=-~]/.test(req.path)) {
    res.clearCookie('christmas_community.connect.sid', { path: req.path })
    res.clearCookie('christmas_community.connect.sid', { path: basepath })
  }
  next()
})
app.use(flash)
app.use(passport.initialize())
app.use(passport.session())

app.use((await import('./middlewares/locals.js')).default)

app.use((req, _res, next) => {
  logger.log('express', `${req.ip} - ${req.method} ${req.originalUrl}`)
  next()
})

app.set('view engine', 'pug')
app.set('views', path.resolve('./src/views'))
app.use(
  config.base,
  (await import('./routes/index.js')).default({ db, config }),
)

// HOST picks the interface to listen on; without it, every interface
const listening = () =>
  logger.success('express', `Express server started on port ${config.port}!`)
if (config.host) app.listen(config.port, config.host, listening)
else app.listen(config.port, listening)
