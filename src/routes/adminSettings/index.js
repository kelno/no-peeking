import verifyAuth from '../../middlewares/verifyAuth.js'
import express from 'express'
import { nanoid } from 'nanoid'
import { actingAs } from '../../impersonation.js'
import { cleanName } from '../../structures/DisplayNames.js'
import { errorText } from '../../utils/errorText.js'
import { changeEveryUser, TRIES } from '../../utils/changeEveryUser.js'
import { logIn } from '../../utils/logins.js'

const SECRET_TOKEN_LENGTH = 32
const SECRET_TOKEN_LIFETIME =
  // One week, approximately. Doesn't need to be perfect.
  1000 * // milliseconds
  60 * // seconds
  60 * // minutes
  24 * // hours
  7 // days

export default function ({ db, ensurePfp }) {
  const router = express.Router()

  // Fork: every page here is the admin's, checked once for all of them (upstream checked it in each route)
  router.use(verifyAuth(), (req, res, next) => {
    if (!req.user.admin) return res.redirect('/')
    next()
  })

  // Fork: the account a route names, read once. A name that matches no account goes back to the admin page with a
  // message, where upstream answered a 404 page for some routes and PouchDB's raw error for others.
  router.param('username', async (req, res, next, username) => {
    try {
      req.managedAccount = await db.get(username)
      next()
    } catch (error) {
      if (error.status !== 404) return next(error)
      req.flash('error', _CC.lang('ADMIN_SETTINGS_USERS_MISSING', username))
      res.redirect('/admin-settings')
    }
  })

  router.get('/', async (_req, res) => {
    // Fork: awaited, so that a failed read reaches Express's error handling (upstream rethrew it unhandled)
    const docs = await db.allDocs({ include_docs: true })
    res.render('adminSettings', {
      title: _CC.lang('ADMIN_SETTINGS_HEADER'),
      users: docs.rows,
    })
  })

  // Fork: the site's options (structures/Settings.js). An unchecked checkbox sends nothing, so absent means off.
  router.post('/options', async (req, res) => {
    try {
      const text = (value) =>
        String(value ?? '')
          .replace(/\r\n/g, '\n')
          .trim()
          .slice(0, 2000)
      const days = Number(req.body.sessionMaxAgeDays)
      if (!Number.isInteger(days) || days < 1 || days > 365) {
        throw new Error(_CC.lang('ADMIN_SETTINGS_OPTIONS_DAYS_INVALID'))
      }
      await _CC.settings.update({
        showSharedInfo: req.body.showSharedInfo === 'on',
        markdownNotes: req.body.markdownNotes === 'on',
        homeMessage: text(req.body.homeMessage),
        loginMessage: text(req.body.loginMessage),
        sessionMaxAgeDays: days,
      })
      req.flash('success', _CC.lang('ADMIN_SETTINGS_OPTIONS_SAVED'))
    } catch (error) {
      req.flash('error', errorText(error))
    }
    res.redirect('/admin-settings')
  })

  router.post('/add', async (req, res) => {
    const username = cleanName(req.body.newUserUsername)
    if (!username) {
      return db
        .allDocs({ include_docs: true })
        .then((docs) => {
          res.render('adminSettings', {
            add_user_error: _CC.lang(
              'ADMIN_SETTINGS_USERS_ADD_ERROR_USERNAME_EMPTY',
            ),
            title: _CC.lang('ADMIN_SETTINGS_HEADER'),
            users: docs.rows,
          })
        })
        .catch((err) => {
          throw err
        })
    }

    // Fork: a new username can't be someone else's name, shown or not, or pass for another (structures/DisplayNames.js)
    const nameError = await _CC.displayNames.usernameError(username)
    if (nameError) {
      req.flash('error', nameError)
      return res.redirect('/admin-settings')
    }

    await db.put({
      _id: username,
      admin: false,
      wishlist: [],

      signupToken: nanoid(SECRET_TOKEN_LENGTH),
      expiry: new Date().getTime() + SECRET_TOKEN_LIFETIME,
    })

    await ensurePfp(username)
    res.redirect(`/admin-settings/edit/${username}`)
  })

  router.get('/edit/:username', async (req, res) => {
    const doc = req.managedAccount
    delete doc.password
    res.render('admin-user-edit', { user: doc })
  })

  router.post('/edit/refresh-signup-token/:username', async (req, res) => {
    const doc = req.managedAccount
    doc.signupToken = nanoid(SECRET_TOKEN_LENGTH)
    doc.expiry = new Date().getTime() + SECRET_TOKEN_LIFETIME
    await db.put(doc)
    return res.redirect(`/admin-settings/edit/${req.params.username}`)
  })

  router.post('/edit/resetpw/:username', async (req, res) => {
    const doc = req.managedAccount
    doc.pwToken = nanoid(SECRET_TOKEN_LENGTH)
    doc.pwExpiry = new Date().getTime() + SECRET_TOKEN_LIFETIME
    await db.put(doc)
    return res.redirect(`/admin-settings/edit/${req.params.username}`)
  })

  router.post('/edit/cancelresetpw/:username', async (req, res) => {
    const doc = req.managedAccount
    delete doc.pwToken
    delete doc.pwExpiry
    await db.put(doc)
    return res.redirect(`/admin-settings/edit/${req.params.username}`)
  })

  router.post('/edit/rename/:username', async (req, res) => {
    // Fork: admins only, as every route here. Upstream let anyone rename themself by a hand-made post, which no page offers, and which
    // changes their login and their list's address; the name others see is the display name (profile).
    const oldName = req.params.username
    // Fork: the checks below look at the name as it will be saved, since "Papi " answered PouchDB's raw errors
    const newName = cleanName(req.body.newUsername)
    if (!newName) {
      req.flash(
        'error',
        _CC.lang('ADMIN_SETTINGS_USERS_EDIT_NO_USERNAME_PROVIDED'),
      )
      return res.redirect(`/admin-settings/edit/${oldName}`)
    }
    if (newName === oldName) {
      req.flash('error', _CC.lang('ADMIN_SETTINGS_USERS_EDIT_SAME_NAME'))
      return res.redirect(`/admin-settings/edit/${oldName}`)
    }

    const nameError = await _CC.displayNames.usernameError(newName, oldName)
    if (nameError) {
      req.flash('error', nameError)
      return res.redirect(`/admin-settings/edit/${oldName}`)
    }

    try {
      const { _rev, ...copy } = req.managedAccount
      await db.put({ ...copy, _id: newName })
      try {
        await changeEveryUser(db, renameReferences(oldName, newName))
        await moveAccount(oldName, newName)
      } catch (error) {
        // Fork: undone, since the references already changed would otherwise name an account nobody has, and the old
        // account is still there
        try {
          await changeEveryUser(db, renameReferences(newName, oldName))
          await db.remove(await db.get(newName))
        } catch (undoError) {
          // Both accounts are left, and the references may name either, depending on where the undo stopped
          console.log('Rename stopped partway, not undone:', error, undoError)
          req.flash(
            'error',
            _CC.lang(
              'ADMIN_SETTINGS_USERS_EDIT_RENAME_UNFINISHED',
              oldName,
              newName,
              errorText(undoError),
            ),
          )
          return res.redirect('/admin-settings')
        }
        console.log('Rename undone:', error)
        throw error
      }
      await _CC.wishlistManager.clearCache()

      req.flash('success', _CC.lang('ADMIN_SETTINGS_USERS_EDIT_RENAMED_USER'))
      return res.redirect(`/wishlist/${newName}`)
    } catch (error) {
      req.flash('error', errorText(error))
      return res.redirect(`/admin-settings/edit/${oldName}`)
    }
  })

  router.post('/edit/impersonate/:username', async (req, res) => {
    const target = req.params.username
    if (target === req.user._id) return res.redirect(`/wishlist/${target}`)
    // Fork: the login keeps who the admin really is, so the bar on every page can take them back (impersonation.js)
    try {
      await logIn(req, actingAs(req, target))
    } catch (err) {
      req.flash('error', errorText(err))
      return res.redirect(`/admin-settings/edit/${target}`)
    }
    res.redirect(`/wishlist/${target}`)
  })

  router.post('/edit/promote/:username', async (req, res) => {
    const user = req.managedAccount
    if (user.admin) {
      req.flash(
        'error',
        _CC.lang('ADMIN_SETTINGS_USERS_EDIT_PROMOTE_ALREADY_ADMIN'),
      )
      return res.redirect(`/admin-settings/edit/${req.params.username}`)
    }

    user.admin = true
    await db.put(user)

    req.flash(
      'success',
      _CC.lang(
        'ADMIN_SETTINGS_USERS_EDIT_PROMOTE_SUCCESS',
        _CC.displayNames.get(user._id),
      ),
    )
    return res.redirect(`/admin-settings/edit/${req.params.username}`)
  })

  router.post('/edit/demote/:username', async (req, res) => {
    if (req.user._id === req.params.username) {
      req.flash('error', _CC.lang('ADMIN_SETTINGS_USERS_EDIT_DEMOTE_SELF'))
      return res.redirect(`/admin-settings/edit/${req.params.username}`)
    }

    const user = req.managedAccount
    if (!user.admin) {
      req.flash('error', _CC.lang('ADMIN_SETTINGS_USERS_EDIT_DEMOTE_NOT_ADMIN'))
      return res.redirect(`/admin-settings/edit/${req.params.username}`)
    }

    user.admin = false
    await db.put(user)

    req.flash(
      'success',
      _CC.lang(
        'ADMIN_SETTINGS_USERS_EDIT_DEMOTE_SUCCESS',
        _CC.displayNames.get(user._id),
      ),
    )
    return res.redirect(`/admin-settings/edit/${req.params.username}`)
  })

  router.post('/edit/remove/:username', async (req, res) => {
    // Read now, since the names follow the database and drop the account once it's removed
    const shownName = _CC.displayNames.get(req.params.username)
    let walking = false
    try {
      const userToRemove = req.managedAccount
      if (userToRemove.admin) {
        req.flash(
          'error',
          _CC.lang('ADMIN_SETTINGS_USERS_EDIT_DELETE_FAIL_ADMIN'),
        )
        return res.redirect('/admin-settings')
      }
      const { rows } = await db.allDocs()
      walking = true
      for (const row of rows) {
        if (row.id === userToRemove._id) continue
        const wishlist = await _CC.wishlistManager.get(row.id)
        // Fork: fresh, since a direct save of that account (sizes, password, a link) since the cached copy made the
        // save below conflict and stop the walk halfway
        await wishlist.fetch()
        // Fork: over a copy, since remove() splices the list, which skipped the item after each removed one
        for (const item of [...wishlist.items]) {
          if (item.addedBy === userToRemove._id) {
            const { telling } = await wishlist.remove(item.id, userToRemove._id)
            await telling
            // The reserver's note may have saved this same document, when it's theirs
            await wishlist.fetch()
          } else if (item.pledgedBy === userToRemove._id) {
            await wishlist.unpledge(item.id)
          }
        }
        // Fork: notes about gifts removed from the removed account's list could never be shown or dismissed
        const notes = wishlist.doc.removedReservations
        if (notes?.some((note) => note.list === userToRemove._id)) {
          wishlist.doc.removedReservations = notes.filter(
            (note) => note.list !== userToRemove._id,
          )
          await wishlist.save()
        }
      }
      // Fork: the account goes last, so that a walk stopped by an error can be run again
      await db.remove(await db.get(userToRemove._id))

      req.flash(
        'success',
        _CC.lang('ADMIN_SETTINGS_USERS_EDIT_DELETE_SUCCESS', shownName),
      )
    } catch (error) {
      // Fork: a walk stopped halfway has already cancelled some of the account's gifts and reservations, so say so,
      // and that running it again finishes it
      req.flash(
        'error',
        walking
          ? _CC.lang(
              'ADMIN_SETTINGS_USERS_EDIT_DELETE_UNFINISHED',
              shownName,
              errorText(error),
            )
          : errorText(error),
      )
    }

    res.redirect('/admin-settings')
  })

  router.get('/clear-wishlists', async (_req, res) => {
    res.render('admin-clear-wishlists')
  })

  router.post('/clear-wishlists', async (req, res) => {
    await changeEveryUser(db, (user) => {
      user.wishlist = []
      // Fork: and the season's notes about removed gifts (Wishlist.remove), which would show next season
      delete user.removedReservations
    })

    await _CC.wishlistManager.clearCache()

    req.flash('success', _CC.lang('ADMIN_SETTINGS_CLEARDB_SUCCESS'))
    res.redirect('/admin-settings')
  })

  // Fork: the old account's latest content goes under the new name, then the old document is removed by the revision
  // just copied, so a wish or reservation saved to it during the rename is copied again rather than lost
  async function moveAccount(oldName, newName) {
    for (let tries = 1; ; tries++) {
      const old = await db.get(oldName)
      const { _id, _rev, ...content } = structuredClone(old)
      renameReferences(oldName, newName)(content)
      const { _rev: newRev } = await db.get(newName)
      await db.put({ ...content, _id: newName, _rev: newRev })
      try {
        await db.remove(old)
        return
      } catch (error) {
        if (error.status !== 409 || tries >= TRIES) throw error
      }
    }
  }

  return router
}

// Every reference to an account's name in a user document: who reserved and who added each item, and the notes about
// gifts removed from that account's list (Wishlist.remove)
function renameReferences(from, to) {
  return (user) => {
    for (const item of user.wishlist ?? []) {
      if (item.pledgedBy === from) item.pledgedBy = to
      if (item.addedBy === from) item.addedBy = to
    }
    for (const note of user.removedReservations ?? []) {
      if (note.list === from) note.list = to
    }
  }
}
