import express from 'express'

export default function () {
  const router = express.Router()

  router.get('/', (_req, res) => {
    res.send({
      route: 'wishlist',
    })
  })

  // Fork: drag and drop sends the new order of one group of the list page's rows, as a JSON array in `order`.
  // It replaces upstream's up and down arrows, the only users of its move route.
  router.post('/:user/order', async (req, res) => {
    try {
      const wishlist = await _CC.wishlistManager.get(req.params.user)

      if (!wishlist.canBeManagedBy(req.user)) {
        throw new Error(_CC.lang('WISHLIST_MOVE_GUARD'))
      }
      let ids
      try {
        ids = JSON.parse(req.body.order)
      } catch {
        throw new Error(_CC.lang('WISHLIST_MOVE_INVALID'))
      }
      await wishlist.reorder(ids, req.user)
    } catch (error) {
      return res.send({ error: error.message })
    }

    res.send({ error: false })
  })

  return router
}
