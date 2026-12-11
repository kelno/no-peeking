import createDOMPurify from 'dompurify'
import express from 'express'
import { JSDOM } from 'jsdom'
import { marked } from 'marked'

import publicRoute from '../../middlewares/publicRoute.js'
import verifyAuth from '../../middlewares/verifyAuth.js'
import { isActingOnOwnList } from '../../impersonation.js'
import { errorText } from '../../utils/errorText.js'

const window = new JSDOM('').window
const DOMPurify = createDOMPurify(window)

const totals = (wishlist) => {
  let unpledged = 0
  let pledged = 0
  wishlist.forEach((wishItem) => {
    if (wishItem.pledgedBy) pledged += 1
    else unpledged += 1
  })
  return { unpledged, pledged }
}

export default function (db) {
  const router = express.Router()

  const wishlistManager = _CC.wishlistManager

  router.get('/', publicRoute(), async (_req, res) => {
    const docs = await db.allDocs({ include_docs: true })
    if (_CC.config.wishlist.singleList) {
      for (const row of docs.rows) {
        if (row.doc.admin) return res.redirect(`/wishlist/${row.doc._id}`)
      }
    }
    // Fork: in alphabetical order of the names shown, in the page's language, ignoring capitals and accents
    // (upstream: the database's order of usernames, where capitals come before lowercase)
    const collator = new Intl.Collator(res.locals.language, {
      sensitivity: 'base',
      numeric: true,
    })
    const name = (row) => _CC.displayNames.get(row.id)
    const users = docs.rows.toSorted(
      (a, b) =>
        collator.compare(name(a), name(b)) || collator.compare(a.id, b.id),
    )
    res.render('wishlists', {
      title: _CC.lang('WISHLISTS_TITLE'),
      users,
      totals,
    })
  })

  async function redirectIfSingleUserMode(req, res, next) {
    // Fork: upstream let a missing list's rejection go unhandled, which stopped the app
    let dbUser
    try {
      dbUser = await db.get(req.params.user)
    } catch {
      req.flash('error', _CC.lang('WISHLIST_FETCH_FAIL'))
      return res.redirect('/wishlist')
    }
    if (_CC.config.wishlist.singleList) {
      if (!dbUser.admin) {
        const docs = await db.allDocs({ include_docs: true })
        for (const row of docs.rows) {
          if (row.doc.admin) return res.redirect(`/wishlist/${row.doc._id}`)
        }
      }
    }
    next()
  }

  router.get(
    '/:user',
    publicRoute(),
    redirectIfSingleUserMode,
    async (req, res) => {
      try {
        const wishlist = await wishlistManager.get(req.params.user)
        await wishlist.fetch()
        // Fork: an admin acting as someone sees their own real list as its owner would (routes/impersonate)
        const ownListWhileActing = isActingOnOwnList(req, wishlist.username)
        const items = await wishlist.itemsVisibleToUser(
          ownListWhileActing ? wishlist.username : req.user._id,
        )

        const compiledNotes = {}
        if (_CC.settings.get('markdownNotes')) {
          for (const item of items) {
            // Fork: older gifts may have no note, since add() stores an empty one only since the fork
            compiledNotes[item.id] = DOMPurify.sanitize(
              marked.parse(item.note ?? '', { async: false }),
            )
          }
        }

        res.render('wishlist', {
          title: _CC.lang(
            'WISHLIST_TITLE',
            _CC.displayNames.get(wishlist.username),
          ),
          name: _CC.displayNames.get(wishlist.username),
          items,
          compiledNotes,
          canManage: wishlist.canBeManagedBy(req.user),
          ownListWhileActing,
          // Fork: the sizes table only when the admin's option is on
          sharedInfo: _CC.settings.get('showSharedInfo')
            ? (wishlist.doc?.info ?? {})
            : {},
        })
      } catch (error) {
        req.flash('error', errorText(error))
        return res.redirect('/wishlist')
      }
    },
  )

  // Fork: while an admin acts as someone, the admin's own list shows as its owner sees it, with no add form and no
  // reserve buttons (routes/impersonate). Every other route under it refuses meanwhile: a tab left open from before
  // could still add or reserve in the other person's name, and the item routes would tell, by their answers, what
  // others suggested or reserved there. Refusing them all, rather than a list of them, keeps a new route covered.
  const refuseOwnListWhileActing = (req, res, next) => {
    if (!isActingOnOwnList(req, req.params.user)) return next()
    req.flash('error', _CC.lang('WISHLIST_OWN_LIST_WHILE_ACTING'))
    res.redirect(`/wishlist/${req.params.user}`)
  }
  router.post('/:user', refuseOwnListWhileActing)
  router.all('/:user/*rest', refuseOwnListWhileActing)

  router.post('/:user', verifyAuth(), async (req, res) => {
    try {
      const wishlist = await wishlistManager.get(req.params.user)

      const { nonFatalErrors } = await wishlist.add({
        itemUrlOrName: req.body.itemUrlOrName,
        suggest: req.body.suggest,
        note: req.body.note,
        addedBy: req.user._id,
      })

      for (const error of nonFatalErrors) {
        req.flash('error', error)
      }

      req.flash(
        'success',
        req.user._id === req.params.user
          ? _CC.lang('WISHLIST_ADDED_ITEM_TO_OWN_WISHLIST')
          : _CC.lang(
              // Fork: a suggestion was announced as reserved
              req.body.suggest
                ? 'WISHLIST_SUGGESTED_ITEM_FOR_USER'
                : 'WISHLIST_PLEDGED_ITEM_FOR_USER',
              _CC.displayNames.get(req.params.user),
            ),
      )
    } catch (error) {
      req.flash('error', errorText(error))
    }

    res.redirect(`/wishlist/${req.params.user}`)
  })

  router.post('/:user/pledge/:itemId', verifyAuth(), async (req, res) => {
    try {
      // Fork: no button leads here on one's own list, but a hand-made request would tell its owner whether the item is reserved
      if (req.user._id === req.params.user) {
        throw new Error(_CC.lang('WISHLIST_PLEDGE_OWN_GUARD'))
      }

      const wishlist = await wishlistManager.get(req.params.user)
      const item = await wishlist.get(req.params.itemId, req.user)

      if (item.pledgedBy !== undefined) {
        throw new Error(_CC.lang('WISHLIST_PLEDGE_DUPLICATE'))
      }

      await wishlist.pledge(item.id, req.user._id)
      // Fork: say it's reserved; otherwise only the card's colour tells
      req.flash(
        'success',
        _CC.lang('WISHLIST_PLEDGE_DONE', item.name || item.url || ''),
      )
    } catch (error) {
      req.flash('error', errorText(error))
    }

    res.redirect(`/wishlist/${req.params.user}`)
  })

  router.post('/:user/unpledge/:itemId', verifyAuth(), async (req, res) => {
    try {
      const wishlist = await wishlistManager.get(req.params.user)
      const item = await wishlist.get(req.params.itemId, req.user)

      const pledgedByUser = item.pledgedBy === req.user._id
      if (!pledgedByUser) {
        throw new Error(_CC.lang('WISHLIST_UNPLEDGE_GUARD'))
      }

      await wishlist.unpledge(item.id)

      req.flash('success', _CC.lang('WISHLIST_UNPLEDGE_SUCCESS'))
    } catch (error) {
      req.flash('error', errorText(error))
    }

    res.redirect(`/wishlist/${req.params.user}`)
  })

  // Fork: the reserver has seen that the gift changed since they reserved it
  router.post('/:user/seen/:itemId', verifyAuth(), async (req, res) => {
    try {
      const wishlist = await wishlistManager.get(req.params.user)
      await wishlist.markChangeSeen(
        (await wishlist.get(req.params.itemId, req.user)).id,
        req.user._id,
      )
    } catch (error) {
      req.flash('error', errorText(error))
    }
    res.redirect(`/wishlist/${req.params.user}`)
  })

  // Fork: the reserver has seen that a gift they reserved on this list was removed (Wishlist.remove)
  router.post('/:user/removed-seen/:itemId', verifyAuth(), async (req, res) => {
    try {
      const own = await wishlistManager.get(req.user._id)
      await own.markRemovalSeen(req.params.user, req.params.itemId)
    } catch (error) {
      req.flash('error', errorText(error))
    }
    res.redirect(`/wishlist/${req.params.user}`)
  })

  router.post('/:user/remove/:itemId', verifyAuth(), async (req, res) => {
    try {
      const wishlist = await wishlistManager.get(req.params.user)
      const item = await wishlist.get(req.params.itemId, req.user)

      if (!wishlist.canChange(item, req.user)) {
        throw new Error(_CC.lang('WISHLIST_REMOVE_GUARD'))
      }

      // remove() resolves once the gift is saved, without waiting for the reserver's note (Wishlist.remove), so the
      // answer takes as long whether the gift was reserved or not
      await wishlist.remove(item.id, req.user._id)

      req.flash('success', _CC.lang('WISHLIST_REMOVE_SUCCESS'))
    } catch (error) {
      req.flash('error', errorText(error))
    }

    res.redirect(`/wishlist/${req.params.user}`)
  })

  router.post(
    '/:user/move/:direction/:itemId',
    verifyAuth(),
    async (req, res) => {
      try {
        const wishlist = await wishlistManager.get(req.params.user)

        if (!wishlist.canBeManagedBy(req.user)) {
          throw new Error(_CC.lang('WISHLIST_MOVE_GUARD'))
        }
        await wishlist.get(req.params.itemId, req.user)

        // Fork: one place up or down, from the cards' buttons; upstream's top and bottom went with its table
        if (req.params.direction === 'up') {
          await wishlist.move(req.params.itemId, -1)
        } else if (req.params.direction === 'down') {
          await wishlist.move(req.params.itemId, 1)
        } else {
          throw new Error(_CC.lang('WISHLIST_MOVE_UNKNOWN_DIRECTION'))
        }

        req.flash('success', _CC.lang('WISHLIST_MOVE_SUCCESS'))
      } catch (error) {
        req.flash('error', errorText(error))
      }

      // Fork: back at the moved card, for the move buttons (wishlist.pug)
      res.redirect(`/wishlist/${req.params.user}#${req.params.itemId}`)
    },
  )

  router.get('/:user/note/:id', verifyAuth(), async (req, res) => {
    try {
      const wishlist = await wishlistManager.get(req.params.user)
      const item = await wishlist.get(req.params.id, req.user)
      // Fork: the edit page only for those who may save it, as its routes below
      if (!wishlist.canChange(item, req.user)) {
        throw new Error(_CC.lang('NOTE_GUARD'))
      }
      res.render('note', {
        item,
        title: _CC.lang('NOTE_TITLE', item.name || item.url || ''),
      })
    } catch (error) {
      req.flash('error', errorText(error))
      res.redirect(`/wishlist/${req.params.user}`)
    }
  })

  router.post('/:user/note/:id', verifyAuth(), async (req, res) => {
    try {
      const wishlist = await wishlistManager.get(req.params.user)
      const item = await wishlist.get(req.params.id, req.user)

      if (!wishlist.canChange(item, req.user)) {
        throw new Error(_CC.lang('NOTE_GUARD'))
      }

      await wishlist.setItemData(req.params.id, req.body, req.user._id)

      req.flash('success', _CC.lang('NOTE_SUCCESS'))
      res.redirect(`/wishlist/${req.params.user}`)
    } catch (error) {
      req.flash('error', errorText(error))
      res.redirect(`/wishlist/${req.params.user}/note/${req.params.id}`)
    }
  })

  router.post('/:user/refresh/:id', verifyAuth(), async (req, res) => {
    try {
      const wishlist = await wishlistManager.get(req.params.user)
      const item = await wishlist.get(req.params.id, req.user)

      if (!wishlist.canChange(item, req.user)) {
        throw new Error(_CC.lang('WISHLIST_REFRESH_GUARD'))
      }

      await wishlist.refreshItemData(item.id, req.user._id)

      req.flash('success', _CC.lang('WISHLIST_REFRESH_SUCCESS'))
    } catch (error) {
      req.flash('error', errorText(error))
    }

    res.redirect(`/wishlist/${req.params.user}/note/${req.params.id}`)
  })

  return router
}
