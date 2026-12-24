import getProductData from 'get-product-name'
import u64 from 'u64'

import {
  checkItemName,
  isUntouched,
  shortenItemName,
  toSingleLine,
} from '../utils/itemName.js'

export class Wishlist {
  static async new(username) {
    const instance = new this({ username })
    await instance.fetch()
    return instance
  }

  constructor(opts) {
    this.username = opts.username
  }

  async fetch() {
    try {
      this.doc = await _CC.usersDb.get(this.username)
    } catch {
      throw new Error(_CC.lang('WISHLIST_FETCH_FAIL'))
    }
    this.items = this.doc.wishlist
  }

  async save() {
    // The new revision goes on the document saved. Opening the list reads it again and replaces this.doc, and
    // a read that started before this save gave the old content this save's revision, so the next save wrote it back
    // over this one: a reservation was told it worked, then undone.
    const doc = this.doc
    try {
      const { rev } = await _CC.usersDb.put(doc)
      doc._rev = rev
    } catch {
      await this.fetch()
      throw new Error(_CC.lang('WISHLIST_CONFLICT'))
    }
  }

  // `viewer` is who asks, a user document. The list's owner must not learn that others added items to it, so
  // for them those items don't exist, whichever route asks. Without `viewer`, every item is found: routes pass
  // req.user, and the methods below call it without one once the route has checked.
  async get(id, viewer) {
    const item = this.items.find((item) => item.id === id)
    if (!item || !this.isVisibleTo(item, viewer)) {
      throw new Error(_CC.lang('WISHLIST_ITEM_MISSING'))
    }
    return item
  }

  isVisibleTo(item, viewer) {
    return viewer?._id !== this.username || item.addedBy === this.username
  }

  // Who may edit, delete and reorder this list's items, beyond those who added them: its owner. An admin
  // manages someone's list by acting as them (routes/impersonate, D-06).
  canBeManagedBy(user) {
    return user._id === this.username
  }

  // Who may edit, refresh or delete one item: the list's owner, or whoever added it
  canChange(item, user) {
    return this.canBeManagedBy(user) || item.addedBy === user._id
  }

  // Whether the list's owner added the item, rather than someone else suggesting or adding it for them
  isOwners(item) {
    return item.addedBy === this.username
  }

  // The owner sees only their own items (D-03); others see the owner's first, then the rest
  async itemsVisibleToUser(username) {
    const owners = this.items.filter((item) => this.isOwners(item))
    if (this.username === username) return owners
    return [...owners, ...this.items.filter((item) => !this.isOwners(item))]
  }

  async add({ itemUrlOrName, suggest, note, addedBy }) {
    // A field sent twice arrives as a list, and a missing note was kept as nothing, which both broke the page
    // that showed it
    itemUrlOrName = checkItemName(toSingleLine(itemUrlOrName ?? ''))
    note = note == null ? '' : `${note}`
    if (!itemUrlOrName) {
      throw new Error(_CC.lang('WISHLIST_URL_REQUIRED'))
    }

    const item = {}

    const nonFatalErrors = []

    // Words typed before the link name the gift, rather than being dropped for the shop page's title
    const words = itemUrlOrName.split(' ')
    const url = parseURL(words.at(-1))
    if (url) words.pop()
    const typedName = words.join(' ').trim()

    let productData
    try {
      if (url) productData = await getProductData(url, _CC.config.proxyServer)
    } catch (err) {
      // The lookup's own error ("Res not ok. Status: 404") means nothing to the person adding the gift
      console.log('Product lookup failed:', JSON.stringify(url?.href), `${err}`)
      nonFatalErrors.push(_CC.lang('WISHLIST_LOOKUP_FAILED'))
    }

    item.id = u64.encode(new Date().getTime().toString())
    item.name = typedName || shortenItemName(productData?.name ?? '')
    item.price = productData?.price
    item.image = productData?.image
    item.addedBy = addedBy
    item.pledgedBy = addedBy === this.username || suggest ? undefined : addedBy
    item.note = note

    if (url) item.url = url

    this.items.push(item)
    await this.save()

    return { nonFatalErrors }
  }

  // `remover` is the username of who removes it, so its reserver is told when it's someone else (#tellReserverOfRemoval). That isn't
  // awaited here, so the owner's removal answers as fast whether the gift was reserved or not; `telling` is for
  // callers that must wait for it, such as removing an account.
  async remove(id, remover) {
    const index = this.items.findIndex((item) => item.id === id)
    if (index === -1) throw new Error(_CC.lang('WISHLIST_ITEM_MISSING'))
    const [item] = this.items.splice(index, 1)
    await this.save()
    const telling =
      item.pledgedBy && item.pledgedBy !== remover
        ? this.#tellReserverOfRemoval(item)
        : Promise.resolve()
    return { telling }
  }

  // A reserved gift removed by someone else would just vanish for its reserver, who might still buy it. They're
  // told on that list (wishlist.pug) until they say they've seen it. The note is kept in the reserver's own document,
  // so nothing about it reaches the list's owner. Owner's choice: "Pour les deletions, oui, ce serait bien de prévenir."
  async #tellReserverOfRemoval(item) {
    // A guest's reservation: nobody to tell
    if (item.pledgedBy === '_CCUNKNOWN') return
    // The gift as the reserver last saw it: the version kept for them if it changed since (#keepVersionForReserver)
    const seen = item.beforeChange ?? item
    const note = {
      id: item.id,
      list: this.username,
      name: seen.name || `${seen.url ?? ''}`,
    }
    // A few tries, since the reserver's own document may be saved at the same moment
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const reserver = await _CC.wishlistManager.get(item.pledgedBy)
        await reserver.fetch()
        reserver.doc.removedReservations ??= []
        reserver.doc.removedReservations.push(note)
        await reserver.save()
        return
      } catch (error) {
        // A reserver whose account is gone: nobody to tell
        if (attempt === 3) {
          console.log(
            'Could not tell the reserver of a removed gift:',
            `${error}`,
          )
        }
      }
    }
  }

  // On the reserver's own list object: they've seen that a gift they reserved on `list` was removed
  async markRemovalSeen(list, id) {
    await this.fetch()
    const notes = this.doc.removedReservations ?? []
    const kept = notes.filter((note) => note.list !== list || note.id !== id)
    if (kept.length === notes.length) return
    this.doc.removedReservations = kept
    await this.save()
  }

  async pledge(id, user) {
    const item = await this.get(id)
    item.pledgedBy = user
    delete item.beforeChange
    await this.save()
  }

  async unpledge(id) {
    const item = await this.get(id)
    item.pledgedBy = undefined
    delete item.beforeChange
    await this.save()
  }

  // When someone other than its reserver changes what a reserved gift is (its name, link or note), the item
  // keeps the version the reserver saw, so the list warns them (wishlist.pug) until they say they've seen it. The
  // list's owner can't be stopped from editing, since refusing would tell them the item is reserved. `editor` is the
  // username of who changes it.
  #keepVersionForReserver(item, before, editor) {
    if (!item.pledgedBy || item.pledgedBy === editor) return
    const same = (a, b) =>
      CHANGE_KEYS.every((key) => (a[key] || '') === (b[key] || ''))
    if (!item.beforeChange && !same(before, item)) {
      item.beforeChange = before
    } else if (item.beforeChange && same(item.beforeChange, item)) {
      delete item.beforeChange
    }
  }

  async markChangeSeen(id, user) {
    const item = await this.get(id)
    if (item.pledgedBy !== user) {
      throw new Error(_CC.lang('WISHLIST_CHANGE_SEEN_GUARD'))
    }
    delete item.beforeChange
    await this.save()
  }

  async move(id, places) {
    if (places === 0) throw new Error('places should never be 0')

    const index = this.items.findIndex((item) => item.id === id)
    if (index === -1) throw new Error(_CC.lang('WISHLIST_ITEM_MISSING'))

    // Skip the items of the other group, since itemsVisibleToUser shows the owner's own items first and
    // the others after them, so that a move is one place in the order the page shows
    const movedIsOwners = this.isOwners(this.items[index])
    while (
      this.items[index + places] &&
      this.isOwners(this.items[index + places]) !== movedIsOwners
    ) {
      if (places < 0) {
        places--
      } else {
        places++
      }
    }
    if (
      index < 0 ||
      index >= this.items.length ||
      index + places < 0 ||
      index + places >= this.items.length
    ) {
      throw new Error(_CC.lang('WISHLIST_MOVE_INVALID'))
    }

    const item = this.items.splice(index, 1)[0]
    this.items.splice(index + places, 0, item)
    await this.save()
  }

  // Drag and drop. `ids` are the items one group of the page shows (see move), in their new order. They take
  // the places those items already held in the list, so the items the page doesn't show keep theirs.
  async reorder(ids, viewer) {
    if (!Array.isArray(ids) || new Set(ids).size !== ids.length) {
      throw new Error(_CC.lang('WISHLIST_MOVE_INVALID'))
    }
    const places = ids.map((id) => {
      const index = this.items.findIndex((item) => item.id === id)
      if (index === -1 || !this.isVisibleTo(this.items[index], viewer)) {
        throw new Error(_CC.lang('WISHLIST_ITEM_MISSING'))
      }
      return index
    })
    if (
      new Set(places.map((index) => this.isOwners(this.items[index]))).size > 1
    ) {
      throw new Error(_CC.lang('WISHLIST_MOVE_INVALID'))
    }
    const moved = ids.map((id) => this.items.find((item) => item.id === id))
    places.sort((a, b) => a - b)
    places.forEach((index, i) => {
      this.items[index] = moved[i]
    })
    await this.save()
  }

  async setItemData(id, data, editor) {
    const item = await this.get(id)
    const before = Object.fromEntries(
      CHANGE_KEYS.map((key) => [key, item[key]]),
    )

    // Applied only once all of it is accepted, since the item is the cached one that pages show
    const changes = {}
    for (const key of ['name', 'note', 'url', 'price', 'image']) {
      if (!Object.prototype.hasOwnProperty.call(data, key)) {
        throw new Error(_CC.lang('NOTE_MISSING_PROP', key))
      }
      // As strings, since a field sent twice arrives as a list, which broke the list page for everyone
      changes[key] = data[key] == null ? data[key] : `${data[key]}`
    }
    // A name saved before the limit stays as it is, so the item's other fields can still be edited
    changes.name = isUntouched(changes.name, item.name)
      ? item.name
      : checkItemName(toSingleLine(changes.name ?? ''))
    // The link is the card's heading when there's no name
    changes.url = isUntouched(changes.url, item.url)
      ? item.url
      : toSingleLine(changes.url ?? '')
    Object.assign(item, changes)
    this.#keepVersionForReserver(item, before, editor)

    await this.save()
  }

  async refreshItemData(id, editor) {
    const { url } = await this.get(id)
    if (!url) {
      throw new Error(_CC.lang('WISHLIST_REFRESH_NO_URL'))
    }

    let productData
    try {
      productData = await getProductData(url, _CC.config.proxyServer)
    } catch (err) {
      console.log('Product lookup failed:', JSON.stringify(`${url}`), `${err}`)
      throw new Error(_CC.lang('WISHLIST_REFRESH_FAILED'), { cause: err })
    }
    if (!productData) throw new Error(_CC.lang('WISHLIST_REFRESH_NO_DATA'))

    // The item as the list is now, since the lookup takes seconds and someone opening the list meanwhile
    // replaces the cached document, so changes to the item read before it were saved nowhere. A link changed
    // meanwhile wins over this lookup.
    const item = await this.get(id)
    if (item.url !== url) {
      throw new Error(_CC.lang('WISHLIST_REFRESH_LINK_CHANGED'))
    }
    const before = Object.fromEntries(
      CHANGE_KEYS.map((key) => [key, item[key]]),
    )
    if (productData.name) item.name = shortenItemName(productData.name)
    for (const key of ['price', 'image']) {
      if (productData[key]) item[key] = productData[key]
    }
    this.#keepVersionForReserver(item, before, editor)

    await this.save()
  }
}

// What the gift is, as opposed to its price or picture
const CHANGE_KEYS = ['name', 'url', 'note']

// Only a web address counts as the gift's link. Anything else that parses as a URL ("mailto:…", "note:"),
// stored as the link with no name, showed as a card with an empty heading, since the list links only web addresses.
function parseURL(string) {
  try {
    const url = new URL(string)
    if (url.protocol === 'http:' || url.protocol === 'https:') return url
  } catch {
    // Not a valid URL
  }
}
