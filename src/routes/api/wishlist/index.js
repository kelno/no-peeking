import express from 'express'

export default function () {
  const router = express.Router()

  router.get('/', (_req, res) => {
    res.send({
      route: 'wishlist',
    })
  })

  router.post('/:user/:itemId/move/:direction', async (req, res) => {
    try {
      const wishlist = await _CC.wishlistManager.get(req.params.user)

      // Fork: the same rule as the page's move route, so an admin's arrows work on someone else's list
      if (!wishlist.canBeManagedBy(req.user)) {
        throw new Error(_CC.lang('WISHLIST_MOVE_GUARD'))
      }
      if (req.params.direction === 'top') {
        await wishlist.moveTop(req.params.itemId)
      } else if (req.params.direction === 'up') {
        await wishlist.move(req.params.itemId, -1)
      } else if (req.params.direction === 'down') {
        await wishlist.move(req.params.itemId, 1)
      } else {
        throw new Error(_CC.lang('WISHLIST_MOVE_UNKNOWN_DIRECTION'))
      }
    } catch (error) {
      return res.send({ error: error.message })
    }

    res.send({ error: false })
  })

  return router
}
