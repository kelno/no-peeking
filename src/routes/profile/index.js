import verifyAuth from '../../middlewares/verifyAuth.js'
import fileUpload from 'express-fileupload'
import { checkPassword, hashPassword } from '../../utils/passwords.js'
import express from 'express'
import path from 'path'
import fs from 'fs'

import {
  DISPLAY_NAME_MAX_LENGTH,
  isMisleadingName,
} from '../../structures/DisplayNames.js'
import { errorText } from '../../utils/errorText.js'

export default function ({ db, ensurePfp }) {
  const router = express.Router()

  router.get('/', verifyAuth(), async (req, res) => {
    await ensurePfp(req.user._id)
    res.render('profile', {
      title: _CC.lang('PROFILE_TITLE', _CC.displayNames.get(req.user._id)),
      // Fork: the sizes fields only when the admin's option is on
      showSharedInfo: _CC.settings.get('showSharedInfo'),
      DISPLAY_NAME_MAX_LENGTH,
    })
  })

  // Fork: one's display name; empty shows the username again
  router.post('/display-name', verifyAuth(), async (req, res) => {
    try {
      const name = String(req.body.displayName ?? '')
        .replace(/\s+/g, ' ')
        .trim()
      if (name.length > DISPLAY_NAME_MAX_LENGTH) {
        throw new Error(
          _CC.lang('PROFILE_DISPLAY_NAME_TOO_LONG', DISPLAY_NAME_MAX_LENGTH),
        )
      }
      if (isMisleadingName(name)) {
        throw new Error(_CC.lang('PROFILE_DISPLAY_NAME_MISLEADING'))
      }
      const { rows } = await db.allDocs()
      const usernames = rows.map((row) => row.id)
      if (name && _CC.displayNames.isTaken(name, req.user._id, usernames)) {
        throw new Error(_CC.lang('PROFILE_DISPLAY_NAME_TAKEN', name))
      }
      // Through the list's cached document, so the list's next save doesn't conflict
      const wishlist = await _CC.wishlistManager.get(req.user._id)
      await wishlist.fetch()
      if (name && name !== req.user._id) wishlist.doc.displayName = name
      else delete wishlist.doc.displayName
      await wishlist.save()
      req.flash('success', _CC.lang('PROFILE_DISPLAY_NAME_SUCCESS'))
    } catch (error) {
      req.flash('error', errorText(error))
    }
    res.redirect('/profile')
  })

  const INFO_KEYS = [
    'shoeSize',
    'ringSize',
    'dressSize',
    'sweaterSize',
    'shirtSize',
    'pantsSize',
    'coatSize',
    'hatSize',
    'phoneModel',
  ]
  const INFO_MAX_LENGTH = 100
  router.post('/info', verifyAuth(), async (req, res) => {
    if (!req.user.info) {
      req.user.info = {}
    }
    // Fork: as text of a sensible length, since a field sent twice arrived as a list and was saved as one; and not
    // written to the log, as upstream did with everyone's sizes
    for (const [k, v] of Object.entries(req.body)) {
      if (!INFO_KEYS.includes(k)) continue
      req.user.info[k] = String(v ?? '').slice(0, INFO_MAX_LENGTH)
    }
    await db.put(req.user)
    req.flash('success', _CC.lang('PROFILE_UPDATE_INFO_SUCCESS'))
    res.redirect('/profile')
  })

  router.get('/password', verifyAuth(), async (req, res) => {
    await ensurePfp(req.user._id)
    res.render('profile-password', {
      title: _CC.lang(
        'PROFILE_PASSWORD_TITLE',
        _CC.displayNames.get(req.user._id),
      ),
    })
  })

  router.post('/password', verifyAuth(), async (req, res) => {
    if (!req.body.oldPassword) {
      req.flash('error', _CC.lang('PROFILE_PASSWORD_REQUIRED_OLD'))
      return res.redirect('/profile/password')
    }
    if (!req.body.newPassword) {
      req.flash('error', _CC.lang('PROFILE_PASSWORD_REQUIRED_NEW'))
      return res.redirect('/profile/password')
    }
    // Fork: through promises, since a throw in bcrypt's callbacks (a field sent twice, a conflicting save) stopped the app
    if (!(await checkPassword(req.body.oldPassword, req.user.password))) {
      req.flash('error', _CC.lang('PROFILE_PASSWORD_OLD_MISMATCH'))
      return res.redirect('/profile/password')
    }
    const hash = await hashPassword(req.body.newPassword)
    const doc = await db.get(req.user._id)
    doc.password = hash
    await db.put(doc)
    req.flash('success', _CC.lang('PROFILE_PASSWORD_SUCCESS'))
    res.redirect('/profile/password')
  })

  router.post(
    '/upload-pfp',
    // Fork: not when profile pictures are off (PFP=false), which only hid the form
    (_req, res, next) => (_CC.config.pfp ? next() : res.redirect('/profile')),
    fileUpload(),
    verifyAuth(),
    async (req, res) => {
      // Check that a file was uploaded
      if (!req.files?.profilePicture) {
        req.flash('error', _CC.lang('PROFILE_PFP_UPLOAD_NO_FILE'))
        return res.redirect('/profile')
      }

      const profilePicture = req.files.profilePicture
      // Fork: the whole extension and type, where upstream took any containing "png" or "jpg" ("b.jpghtml")
      const allowedExtensions = /^\.(png|jpe?g)$/
      const allowedTypes = /^image\/(png|jpeg)$/
      const extName = path.extname(profilePicture.name).toLowerCase()
      const oldPfp = req.user.pfp

      // Validate file type
      if (
        !allowedExtensions.test(
          path.extname(profilePicture.name).toLowerCase(),
        ) ||
        !allowedTypes.test(profilePicture.mimetype)
      ) {
        req.flash('error', _CC.lang('PROFILE_PFP_UPLOAD_FILE_TYPE'))
        return res.redirect('/profile')
      }

      // Validate file size (e.g., n MB limit)
      const maxSize = _CC.config.pfpUploadMaxSize * 1024 * 1024 // n MB
      if (profilePicture.size > maxSize) {
        req.flash('error', _CC.lang('PROFILE_PFP_UPLOAD_FILE_SIZE'))
        return res.redirect('/profile')
      }

      // Generate unique filename and save file
      const fileName = `${Date.now()}${extName}`
      const uploadPath = path.join(_CC.uploadDir, fileName)
      try {
        await profilePicture.mv(uploadPath)
        // Update the user object
        req.user.pfp = { file: fileName }
        await db.put(req.user)
        req.flash('success', _CC.lang('PROFILE_PFP_UPLOAD_SUCCESS'))
      } catch (err) {
        console.error(err)
        req.flash('error', _CC.lang('PROFILE_PFP_UPLOAD_ERROR'))
      }

      if (oldPfp?.file) {
        try {
          // Delete old profile picture if it exists
          await fs.promises.unlink(path.join(_CC.uploadDir, oldPfp.file))
        } catch {
          // Probably didn't exist
        }
      }

      res.redirect('/profile')
    },
  )

  return router
}
