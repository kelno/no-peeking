import { Wishlist } from './Wishlist.js'

export class WishlistManager {
  // Lists being read, by username
  #loading = new Map()

  constructor(usersDb) {
    this.wishlistsCache = new Map()
    this.#follow(usersDb)
  }

  // A user document saved another way than through its cached Wishlist (the profile's sizes, a password, an
  // invite or reset link, the admin's pages) made that Wishlist's next save conflict, so the next reservation or gift
  // failed with "too quickly". The cache follows the database's changes and drops a list whose document changed
  // elsewhere, and the next request reads it fresh. A request still holding the dropped Wishlist saves as before.
  #follow(usersDb) {
    usersDb
      .changes({ since: 'now', live: true })
      .on('change', (change) => {
        const cached = this.wishlistsCache.get(change.id)
        if (!cached) return
        if (change.deleted || cached.doc?._rev !== change.changes[0]?.rev) {
          this.wishlistsCache.delete(change.id)
        }
      })
      // Without the feed, a list saved elsewhere stays cached, and its next save conflicts
      .on('error', (error) => console.log('List cache feed stopped:', error))
  }

  // Requests that miss the cache at once share one read, since two copies of a list made the second one's
  // save fail with "too quickly"
  async get(username) {
    const cached = this.wishlistsCache.get(username)
    if (cached) return cached

    let loading = this.#loading.get(username)
    if (!loading) {
      const cache = this.wishlistsCache
      const loads = this.#loading
      loading = Wishlist.new(username)
        .then((wishlist) => {
          cache.set(username, wishlist)
          return wishlist
        })
        .finally(() => loads.delete(username))
      loads.set(username, loading)
    }
    return loading
  }

  async clearCache() {
    this.wishlistsCache = new Map()
    this.#loading = new Map()
  }
}
