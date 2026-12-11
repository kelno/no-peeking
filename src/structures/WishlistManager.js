import { Wishlist } from './Wishlist.js'

export class WishlistManager {
  constructor(usersDb) {
    this.wishlistsCache = new Map()
    this.#follow(usersDb)
  }

  // Fork: a user document saved another way than through its cached Wishlist (the profile's sizes, a password, an
  // invite or reset link, the admin's pages) made that Wishlist's next save conflict, so the next reservation or gift
  // failed with "too quickly". The cache follows the database's changes and drops a list whose document changed
  // elsewhere, and the next request reads it fresh. A request still holding the dropped Wishlist saves as before.
  #follow(usersDb) {
    usersDb.changes({ since: 'now', live: true }).on('change', (change) => {
      const cached = this.wishlistsCache.get(change.id)
      if (!cached) return
      if (change.deleted || cached.doc?._rev !== change.changes[0]?.rev) {
        this.wishlistsCache.delete(change.id)
      }
    })
  }

  async get(username) {
    const cached = this.wishlistsCache.get(username)
    if (cached) return cached

    const wishlist = await Wishlist.new(username)
    this.wishlistsCache.set(username, wishlist)
    return wishlist
  }

  async clearCache() {
    this.wishlistsCache = new Map()
  }
}
