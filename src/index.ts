import './env.js'
import './CC.js'
import './asyncRouteErrors.js'

import { Strategy as LocalStrategy } from 'passport-local'
import OpenIDConnectStrategy from 'passport-openidconnect'
import session from 'express-session'
import bcrypt from 'bcrypt-nodejs'
import flash from 'connect-flash'
import passport from 'passport'
import express from 'express'
import path from 'path'
import mkdirp from 'mkdirp'
import BodyParser from 'body-parser'
import CookieParser from 'cookie-parser'
import ExpressPouchDB from 'express-pouchdb'
import { customAlphabet } from 'nanoid'

import config from './config/index.js'
import PouchDB from './PouchDB.js'
import logger from './logger.js'
import { doDbMigrations } from './dbMigration.js'
import ensurePfp from './utils/ensurePfp.js'
import { SESSION_DAY } from './structures/Settings.js'
import { SessionStore, markAuthChange } from './sessionStore.js'
import { cleanName, nameKey } from './structures/DisplayNames.js'
import { IMPERSONATED_BY } from './impersonation.js'

// from https://github.com/ai/nanoid/blob/main/url-alphabet/index.js
const nanoidWithoutUnderscores = customAlphabet(
  'useandom-26T198340PX75pxJACKVERYMINDBUSHWOLFGQZbfghjklqvwyzrict',
)

await mkdirp(config.dbPrefix)
_CC.uploadDir = path.join(config.dbPrefix, 'uploads')
await mkdirp(_CC.uploadDir)

await doDbMigrations()

const app = express()
app.set('base', config.base)
app.set('trust proxy', config.trustProxy)

// Fork: first, so that everything after it runs in the visitor's language (Language.ts)
// Fork: cookies first, since the language middleware reads the visitor's chosen language from one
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

// Fork: under the site's path, where CC.getUrlForPfp points; at the domain's root, a site under /noel/ never found them
app.use(`${config.base}uploads`, express.static(_CC.uploadDir))

const db = _CC.usersDb

// Fork: a name typed with other capitals ("mamie" for "Mamie") finds its account, since phones capitalise by
// themselves. New accounts can't differ from another only by case (structures/DisplayNames.js); if older ones do,
// their exact name is needed. The owner: "Oui, oui, oui. Je me demandais si c'était comme ça et clairement oui."
async function findAccount(username: string) {
  try {
    return await db.get(username)
  } catch (err: any) {
    if (err.message !== 'missing') throw err
    const { rows } = await db.allDocs()
    const matches = rows.filter((row) => nameKey(row.id) === nameKey(username))
    if (matches.length !== 1) throw err
    return await db.get(matches[0].id)
  }
}

passport.use(
  'local',
  new LocalStrategy((username, password, done) => {
    // Fork: as text, since a field sent twice arrives as a list, on which trim() threw and answered an error page
    username = String(username).trim()
    password = String(password)
    findAccount(username)
      .then((doc: any) => {
        // Fork: an account whose invite wasn't used yet has no password, and bcrypt failed on it without a word
        if (!doc.password) {
          return done(null, false, {
            message: _CC.lang('LOGIN_NO_PASSWORD_YET'),
          })
        }
        bcrypt.compare(password, doc.password, (err, correct) => {
          if (err) return done(err)
          if (!correct)
            return done(null, false, {
              message: _CC.lang('LOGIN_INCORRECT_PASSWORD'),
            })
          if (correct) return done(null, doc)
        })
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
        const oidcId = profile.id.trim() // Get OIDC id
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
            // Fork: the same rules as accounts the admin makes, and the identity provider's display name only when
            // it would pass on the profile, since the fork shows it everywhere (structures/DisplayNames.js)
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
              // Add any other required fields here
            }
            try {
              await db.put(newUser)
              await ensurePfp(db, config, username)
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
        const oidcId = profile.id.trim() // Get OIDC id

        const docs = await db.find({
          selector: { 'oauthConnections.oidc': { $eq: oidcId } },
        })
        if (docs.docs.length === 1) {
          req.flash('error', _CC.lang('LOGIN_SSO_LINK_FAILURE_ACCOUNT_EXISTS'))
          return done(null)
        } else {
          try {
            const doc = await db.get(req.user._id)
            doc.oauthConnections ??= {}
            doc.oauthConnections.oidc = oidcId
            await db.put(doc)
            req.flash('success', _CC.lang('LOGIN_SSO_LINK_SUCCESS'))
            return done(null, doc)
          } catch (err) {
            req.flash('error', _CC.lang('LOGIN_SSO_LINK_FAILURE'))
            return done(err)
          }
        }
      },
    ),
  )
}

// Fork: an admin acting as someone is logged in as them with who they really are, `{ id, by }` (impersonation.js)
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
  Promise.all([
    db.get(acting ? stored.id : stored),
    acting ? db.get(stored.by) : null,
  ])
    // Fork: acting as someone lasts only while the real account is still an admin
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

// Fork: the qs parser that express and body-parser bundle here can be hung by a crafted query (CVE-2022-24999), and no
// form or link of the app uses nested fields
app.set('query parser', 'simple')
app.use(BodyParser.urlencoded({ extended: false }))
// Fork: express-session gives each new session a copy of this object, so changing it changes how long logins made
// afterwards last; the admin's option changes it (structures/Settings.js)
const sessionCookie = {
  maxAge: _CC.settings.get('sessionMaxAgeDays') * SESSION_DAY,
  // Fork: no form of the app carries a token, so the browser must not send the login with another site's posts
  sameSite: 'lax' as const,
}
_CC.settings.onChange(() => {
  sessionCookie.maxAge = _CC.settings.get('sessionMaxAgeDays') * SESSION_DAY
})
// Fork: the store keeps a request that ends late from undoing a login or logout, or the cookie's options (sessionStore.js)
const sessionStore = new SessionStore(new PouchDB('sessions'))
app.use(
  session({
    secret: config.secret,
    resave: false,
    // Fork: no stored session for visitors who never log in, which the store never deletes
    saveUninitialized: false,
    store: sessionStore,
    cookie: sessionCookie,
    name: 'christmas_community.connect.sid',
    genid: () => nanoidWithoutUnderscores(),
  }),
)
app.use((req, res, next) => {
  const basepath = req.path.substring(0, req.path.lastIndexOf('/'))

  // Clear cookies for paths that are not the base path. See #17
  if (basepath.length > config.base.length) {
    res.clearCookie('christmas_community.connect.sid', { path: req.path })
    res.clearCookie('christmas_community.connect.sid', { path: basepath })
  }
  next()
})
app.use(flash())
// Fork: reading the messages when there are none no longer writes an empty set into the session, which every page
// does, and which stored a session for every visitor
app.use((req, _res, next) => {
  const readOrQueue = req.flash
  req.flash = function (...args) {
    if (args.length < 2 && !this.session.flash) return args.length ? [] : {}
    return readOrQueue.apply(this, args)
  }
  next()
})
app.use(passport.initialize())
app.use(passport.session())
// Fork: each login and logout is marked in the session (sessionStore.js); passport's authenticate calls req.logIn too
app.use((req, _res, next) => {
  const { logIn, logOut } = req
  req.login = req.logIn = function (...args) {
    markAuthChange(this)
    return logIn.apply(this, args)
  }
  req.logout = req.logOut = function (...args) {
    // Only with a login, so that a visitor's post to /logout stores no session (saveUninitialized is off)
    if (this.session?.passport?.user) markAuthChange(this)
    return logOut.apply(this, args)
  }
  next()
})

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

// Fork: HOST picks the interface to listen on; without it, every interface, as upstream
const listening = () =>
  logger.success('express', `Express server started on port ${config.port}!`)
if (config.host) app.listen(config.port, config.host, listening)
else app.listen(config.port, listening)
;(() => {
  if (!config.dbExposePort) return
  const dbExposeApp = express()
  dbExposeApp.use(
    '/',
    ExpressPouchDB(PouchDB, {
      inMemoryConfig: true,
      logPath: config.dbLogFile,
    }),
  )
  dbExposeApp.listen(config.dbExposePort, () => {
    logger.success(
      'db expose',
      `DB has been exposed on port ${config.dbExposePort}`,
    )
  })
})()
