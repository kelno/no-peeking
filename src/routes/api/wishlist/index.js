import express from 'express'

import { Wishlist } from '../../../structures/Wishlist.js'

export default function () {
  const router = express.Router()

  router.get('/', (_req, res) => {
    res.send({
      route: 'wishlist',
    })
  })

  // Drag and drop sends the new order of one group of the list page's rows, as a JSON array in `order`.
  router.post('/:user/order', async (req, res) => {
    try {
      const wishlist = await Wishlist.new(req.params.user)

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
