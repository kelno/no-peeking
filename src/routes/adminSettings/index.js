import verifyAuth from '../../middlewares/verifyAuth.js'
import express from 'express'
import { nanoid } from 'nanoid'
import { actingAs } from '../../impersonation.js'
import { isMisleadingName } from '../../structures/DisplayNames.js'
import { errorText } from '../../utils/errorText.js'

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

  // Fork: a new username can't be someone else's name, shown or not, or pass for another (structures/DisplayNames.js)
  async function usernameError(name, ownUsername) {
    // PouchDB keeps names starting with "_" for itself, and refused them with its own raw error
    if (name.startsWith('_')) {
      return _CC.lang('ADMIN_SETTINGS_USERS_ADD_ERROR_UNDERSCORE')
    }
    // The username is a part of its list's address, where these would cut it or change it
    if (/[/?#%\\]/.test(name) || name === '.' || name === '..') {
      return _CC.lang('ADMIN_SETTINGS_USERS_ADD_ERROR_CHARACTERS')
    }
    if (isMisleadingName(name)) {
      return _CC.lang('PROFILE_DISPLAY_NAME_MISLEADING')
    }
    const { rows } = await db.allDocs()
    const usernames = rows.map((row) => row.id)
    if (_CC.displayNames.isTaken(name, ownUsername, usernames)) {
      return _CC.lang('PROFILE_DISPLAY_NAME_TAKEN', name)
    }
    return null
  }

  router.get('/', verifyAuth(), (req, res) => {
    if (!req.user.admin) return res.redirect('/')
    db.allDocs({ include_docs: true })
      .then((docs) => {
        res.render('adminSettings', {
          title: _CC.lang('ADMIN_SETTINGS_HEADER'),
          users: docs.rows,
        })
      })
      .catch((err) => {
        throw err
      })
  })

  // Fork: the site's options (structures/Settings.js). An unchecked checkbox sends nothing, so absent means off.
  router.post('/options', verifyAuth(), async (req, res) => {
    if (!req.user.admin) return res.redirect('/')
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

  router.post('/add', verifyAuth(), async (req, res) => {
    if (!req.user.admin) return res.redirect('/')

    const username = String(req.body.newUserUsername ?? '')
      .replace(/\s+/g, ' ')
      .trim()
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

    const nameError = await usernameError(username, null)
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

  router.get('/edit/:userToEdit', verifyAuth(), async (req, res) => {
    if (!req.user.admin) return res.redirect('/')
    const doc = await db.get(req.params.userToEdit)
    delete doc.password
    res.render('admin-user-edit', { user: doc })
  })

  router.post(
    '/edit/refresh-signup-token/:userToEdit',
    verifyAuth(),
    async (req, res) => {
      if (!req.user.admin) return res.redirect('/')
      const doc = await db.get(req.params.userToEdit)
      doc.signupToken = nanoid(SECRET_TOKEN_LENGTH)
      doc.expiry = new Date().getTime() + SECRET_TOKEN_LIFETIME
      await db.put(doc)
      return res.redirect(`/admin-settings/edit/${req.params.userToEdit}`)
    },
  )

  router.post('/edit/resetpw/:userToEdit', verifyAuth(), async (req, res) => {
    if (!req.user.admin) return res.redirect('/')
    const doc = await db.get(req.params.userToEdit)
    doc.pwToken = nanoid(SECRET_TOKEN_LENGTH)
    doc.pwExpiry = new Date().getTime() + SECRET_TOKEN_LIFETIME
    await db.put(doc)
    return res.redirect(`/admin-settings/edit/${req.params.userToEdit}`)
  })

  router.post(
    '/edit/cancelresetpw/:userToEdit',
    verifyAuth(),
    async (req, res) => {
      if (!req.user.admin) return res.redirect('/')
      const doc = await db.get(req.params.userToEdit)
      delete doc.pwToken
      delete doc.pwExpiry
      await db.put(doc)
      return res.redirect(`/admin-settings/edit/${req.params.userToEdit}`)
    },
  )

  router.post('/edit/rename/:userToRename', verifyAuth(), async (req, res) => {
    // Fork: admins only. Upstream let anyone rename themself by a hand-made post, which no page offers, and which
    // changes their login and their list's address; the name others see is the display name (profile).
    if (!req.user.admin) return res.redirect('/')
    const oldName = req.params.userToRename
    // Fork: spaces as the display name has them, so " Papi" isn't a second Papi; the checks below look at the name
    // as it will be saved, since "Papi " answered PouchDB's raw errors
    const newName = String(req.body.newUsername ?? '')
      .replace(/\s+/g, ' ')
      .trim()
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

    const nameError = await usernameError(newName, oldName)
    if (nameError) {
      req.flash('error', nameError)
      return res.redirect(`/admin-settings/edit/${oldName}`)
    }

    const userDoc = await db.get(oldName)
    userDoc._id = newName
    delete userDoc._rev
    try {
      await db.put(userDoc)
      try {
        const usersBulk = []
        const users = (await db.allDocs({ include_docs: true })).rows
        for (const { doc: user } of users) {
          for (const item of user.wishlist) {
            if (item.pledgedBy === oldName) item.pledgedBy = newName
            if (item.addedBy === oldName) item.addedBy = newName
          }
          // Fork: notes about gifts removed from the renamed list follow it (Wishlist.remove)
          for (const note of user.removedReservations ?? []) {
            if (note.list === oldName) note.list = newName
          }
          usersBulk.push(user)
        }

        await db.bulkDocs(usersBulk)
        await db.remove(await db.get(oldName))

        await _CC.wishlistManager.clearCache()

        req.flash('success', _CC.lang('ADMIN_SETTINGS_USERS_EDIT_RENAMED_USER'))
        return res.redirect(`/wishlist/${newName}`)
      } catch (error) {
        console.log(error, error.stack)
        await db.remove(await db.get(newName))
        throw error
      }
    } catch (error) {
      req.flash('error', errorText(error))
      return res.redirect(`/admin-settings/edit/${oldName}`)
    }
  })

  router.post(
    '/edit/impersonate/:userToEdit',
    verifyAuth(),
    async (req, res) => {
      if (!req.user.admin) return res.redirect('/')
      const target = req.params.userToEdit
      try {
        await db.get(target)
      } catch {
        req.flash('error', _CC.lang('WISHLIST_FETCH_FAIL'))
        return res.redirect('/admin-settings')
      }
      if (target === req.user._id) return res.redirect(`/wishlist/${target}`)
      // Fork: the login keeps who the admin really is, so the bar on every page can take them back (impersonation.js)
      req.login(actingAs(req, target), (err) => {
        if (err) {
          req.flash('error', errorText(err))
          return res.redirect(`/admin-settings/edit/${target}`)
        }
        res.redirect(`/wishlist/${target}`)
      })
    },
  )

  router.post(
    '/edit/promote/:userToPromote',
    verifyAuth(),
    async (req, res) => {
      if (!req.user.admin) return res.redirect('/')
      const user = await db.get(req.params.userToPromote)
      if (!user) {
        req.flash(
          'error',
          _CC.lang('ADMIN_SETTINGS_USERS_EDIT_PROMOTE_DEMOTE_NOT_FOUND'),
        )
        return res.redirect(`/admin-settings/edit/${req.params.userToPromote}`)
      }
      if (user.admin) {
        req.flash(
          'error',
          _CC.lang('ADMIN_SETTINGS_USERS_EDIT_PROMOTE_ALREADY_ADMIN'),
        )
        return res.redirect(`/admin-settings/edit/${req.params.userToPromote}`)
      }

      user.admin = true
      await db.put(user)

      req.flash(
        'success',
        _CC.lang('ADMIN_SETTINGS_USERS_EDIT_PROMOTE_SUCCESS', user._id),
      )
      return res.redirect(`/admin-settings/edit/${req.params.userToPromote}`)
    },
  )

  router.post('/edit/demote/:userToDemote', verifyAuth(), async (req, res) => {
    if (!req.user.admin) return res.redirect('/')
    if (req.user._id === req.params.userToDemote) {
      req.flash('error', _CC.lang('ADMIN_SETTINGS_USERS_EDIT_DEMOTE_SELF'))
      return res.redirect(`/admin-settings/edit/${req.params.userToDemote}`)
    }

    const user = await db.get(req.params.userToDemote)

    if (!user) {
      req.flash(
        'error',
        _CC.lang('ADMIN_SETTINGS_USERS_EDIT_PROMOTE_DEMOTE_NOT_FOUND'),
      )
      return res.redirect(`/admin-settings/edit/${req.params.userToDemote}`)
    }
    if (!user.admin) {
      req.flash('error', _CC.lang('ADMIN_SETTINGS_USERS_EDIT_DEMOTE_NOT_ADMIN'))
      return res.redirect(`/admin-settings/edit/${req.params.userToDemote}`)
    }

    user.admin = false
    await db.put(user)

    req.flash(
      'success',
      _CC.lang('ADMIN_SETTINGS_USERS_EDIT_DEMOTE_SUCCESS', user._id),
    )
    return res.redirect(`/admin-settings/edit/${req.params.userToDemote}`)
  })

  router.post('/edit/remove/:userToRemove', verifyAuth(), async (req, res) => {
    let walking = false
    try {
      if (!req.user.admin) return res.redirect('/')

      const userToRemove = await db.get(req.params.userToRemove)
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
        _CC.lang(
          'ADMIN_SETTINGS_USERS_EDIT_DELETE_SUCCESS',
          req.params.userToRemove,
        ),
      )
    } catch (error) {
      // Fork: a walk stopped halfway has already cancelled some of the account's gifts and reservations, so say so,
      // and that running it again finishes it
      req.flash(
        'error',
        walking
          ? _CC.lang(
              'ADMIN_SETTINGS_USERS_EDIT_DELETE_UNFINISHED',
              _CC.displayNames.get(req.params.userToRemove),
              errorText(error),
            )
          : errorText(error),
      )
    }

    res.redirect('/admin-settings')
  })

  router.get('/clear-wishlists', verifyAuth(), async (req, res) => {
    if (!req.user.admin) return res.redirect('/')
    res.render('admin-clear-wishlists')
  })

  router.post('/clear-wishlists', verifyAuth(), async (req, res) => {
    if (!req.user.admin) return res.redirect('/')

    const usersBulk = []
    const { rows: users } = await db.allDocs({ include_docs: true })
    for (const { doc: user } of users) {
      user.wishlist = []
      // Fork: and the season's notes about removed gifts (Wishlist.remove), which would show next season
      delete user.removedReservations
      usersBulk.push(user)
    }
    await db.bulkDocs(usersBulk)

    await _CC.wishlistManager.clearCache()

    req.flash('success', _CC.lang('ADMIN_SETTINGS_CLEARDB_SUCCESS'))
    res.redirect('/admin-settings')
  })

  return router
}
