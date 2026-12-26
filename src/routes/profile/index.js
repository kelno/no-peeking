import verifyAuth, { refuseOtherViewer } from '../../middlewares/verifyAuth.js'
import fileUpload from 'express-fileupload'
import { checkPassword, hashPassword } from '../../utils/passwords.js'
import express from 'express'
import path from 'path'
import fs from 'fs/promises'
import { randomUUID } from 'crypto'

import {
  DISPLAY_NAME_MAX_LENGTH,
  cleanName,
} from '../../structures/DisplayNames.js'
import { changeUser } from '../../utils/changeUsers.js'
import { errorText } from '../../utils/errorText.js'

const PFP_MAX_BYTES = _CC.config.pfpUploadMaxSize * 1024 * 1024

export default function ({ db, ensurePfp }) {
  const router = express.Router()

  router.get('/', verifyAuth(), async (req, res) => {
    await ensurePfp(req.user._id)
    res.render('profile', {
      title: _CC.lang('PROFILE_TITLE', _CC.displayNames.get(req.user._id)),
      // The sizes fields only when the admin's option is on
      showSharedInfo: _CC.settings.get('showSharedInfo'),
      DISPLAY_NAME_MAX_LENGTH,
    })
  })

  // One's display name; empty shows the username again
  router.post('/display-name', verifyAuth(), async (req, res) => {
    try {
      const name = cleanName(req.body.displayName)
      const nameError = await _CC.displayNames.displayNameError(
        name,
        req.user._id,
      )
      if (nameError) throw new Error(nameError)
      await changeUser(db, req.user._id, (user) => {
        if (name && name !== user._id) user.displayName = name
        else delete user.displayName
      })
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
    // As text of a sensible length, since a field sent twice arrives as a list and would be saved as one; and
    // not written to the app's log, which would then hold everyone's sizes
    const sizes = Object.fromEntries(
      Object.entries(req.body)
        .filter(([key]) => INFO_KEYS.includes(key))
        .map(([key, size]) => [
          key,
          String(size ?? '').slice(0, INFO_MAX_LENGTH),
        ]),
    )
    await changeUser(db, req.user._id, (user) => {
      user.info = { ...user.info, ...sizes }
    })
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
    // Through promises, since a throw in bcrypt's callbacks (a field sent twice, a conflicting save) stopped the app
    if (!(await checkPassword(req.body.oldPassword, req.user.password))) {
      req.flash('error', _CC.lang('PROFILE_PASSWORD_OLD_MISMATCH'))
      return res.redirect('/profile/password')
    }
    const hash = await hashPassword(req.body.newPassword)
    await changeUser(db, req.user._id, (user) => {
      user.password = hash
    })
    req.flash('success', _CC.lang('PROFILE_PASSWORD_SUCCESS'))
    res.redirect('/profile/password')
  })

  router.post(
    '/upload-pfp',
    // Refused when profile pictures are off (PFP=false), so a hand-made post can't upload one either
    (_req, res, next) => (_CC.config.pfp ? next() : res.redirect('/profile')),
    // Before the upload is read, since it's kept in memory and anyone on the internet can send one
    verifyAuth(),
    // One byte more than allowed is enough to tell a picture that's too big (below), and the rest isn't kept. The form's
    // only other field is `viewer`, a username (static/js/forms.js)
    fileUpload({
      limits: {
        files: 1,
        fileSize: PFP_MAX_BYTES + 1,
        fields: 1,
        fieldSize: 1000,
      },
    }),
    refuseOtherViewer,
    async (req, res) => {
      // Check that a file was uploaded
      if (!req.files?.profilePicture) {
        req.flash('error', _CC.lang('PROFILE_PFP_UPLOAD_NO_FILE'))
        return res.redirect('/profile')
      }

      const profilePicture = req.files.profilePicture
      // The whole extension and type, not just any containing "png" or "jpg" ("b.jpghtml"), since uploads are served
      // to anyone, without a login
      const allowedExtensions = /^\.(png|jpe?g)$/
      const allowedTypes = /^image\/(png|jpeg)$/
      const extName = path.extname(profilePicture.name).toLowerCase()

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

      if (profilePicture.size > PFP_MAX_BYTES) {
        req.flash('error', _CC.lang('PROFILE_PFP_UPLOAD_FILE_SIZE'))
        return res.redirect('/profile')
      }

      const pictureFile = (name) => path.join(_CC.uploadDir, name)
      const fileName = `${randomUUID()}${extName}`
      // The file nothing names any more afterwards: the picture before, or the new one when it couldn't be saved
      let unused = fileName
      try {
        await profilePicture.mv(pictureFile(fileName))
        await changeUser(db, req.user._id, (user) => {
          unused = user.pfp?.file
          user.pfp = { file: fileName }
        })
        req.flash('success', _CC.lang('PROFILE_PFP_UPLOAD_SUCCESS'))
      } catch (err) {
        unused = fileName
        console.error(err)
        req.flash('error', _CC.lang('PROFILE_PFP_UPLOAD_ERROR'))
      }
      if (unused) {
        await fs
          .rm(pictureFile(unused), { force: true })
          .catch((error) => console.log('Picture not removed:', `${error}`))
      }

      res.redirect('/profile')
    },
  )

  return router
}
