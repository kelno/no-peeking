import { createHash } from 'node:crypto'

import u64 from 'u64'

import { lookUpProduct } from '../productLookup.js'
import { changeUser } from '../utils/changeUsers.js'
import {
  checkItemName,
  isUntouched,
  shortenItemName,
  toSingleLine,
} from '../utils/itemName.js'

// A person's list as it was when read. Every change is made on the list as it is by then (#change), so two people using
// a list at once both get what they did.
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
      this.#hold(await _CC.usersDb.get(this.username))
    } catch {
      throw new Error(_CC.lang('WISHLIST_FETCH_FAIL'))
    }
  }

  #hold(doc) {
    this.doc = doc
    this.items = doc.wishlist
  }

  // `change` works on this.items and this.doc, as they are now, and may throw to refuse. It may run more than once
  // (changeUser), so it does all its checks itself.
  async #change(change) {
    try {
      await changeUser(_CC.usersDb, this.username, (doc) => {
        this.#hold(doc)
        return change()
      })
    } catch (error) {
      const told = { 404: 'WISHLIST_FETCH_FAIL', 409: 'WISHLIST_CONFLICT' }
      if (!told[error.status]) throw error
      throw new Error(_CC.lang(told[error.status]), { cause: error })
    }
  }

  // `viewer` is who asks, a user document. The list's owner must not learn that others added items to it, so
  // for them those items don't exist, whichever route asks. Without `viewer`, every item is found: routes pass
  // req.user, and the methods below call it without one once the route has checked.
  get(id, viewer) {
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
  itemsVisibleToUser(username) {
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
    // split, since matching /\S+$/ takes time in the square of a long link's length when more words follow it
    const lastWord = itemUrlOrName.split(/\s+/).at(-1)
    const url = parseURL(lastWord)
    const typedName = url
      ? itemUrlOrName.slice(0, -lastWord.length).trim()
      : itemUrlOrName

    let productData
    try {
      if (url) productData = await lookUpProduct(url, _CC.config.proxyServer)
      // With a name typed, there is less to miss
      if (url && !productData && !typedName) {
        nonFatalErrors.push(_CC.lang('WISHLIST_LOOKUP_FAILED'))
      }
    } catch (err) {
      // The lookup's own error ("Res not ok. Status: 404") means nothing to the person adding the gift
      console.log('Product lookup failed:', JSON.stringify(url?.href), `${err}`)
      nonFatalErrors.push(_CC.lang('WISHLIST_LOOKUP_FAILED'))
    }

    item.name = typedName || shortenItemName(productData?.name ?? '')
    item.price = productData?.price
    item.image = productData?.image
    item.addedBy = addedBy
    item.pledgedBy = addedBy === this.username || suggest ? undefined : addedBy
    item.note = note

    if (url) item.url = url.href

    await this.#change(() => {
      item.id = this.#newId()
      this.items.push(item)
    })
    await this.#keepOnlyFromAccount(addedBy, () => {
      this.items = this.doc.wishlist = this.items.filter(
        ({ id }) => id !== item.id,
      )
    })

    return { nonFatalErrors }
  }

  // `username` has just left their name on this list. An account removed or renamed meanwhile (a lookup takes seconds)
  // would leave a gift or reservation nobody could cancel, so it's undone. Looked at once it's saved, since the admin's
  // routes change the lists once more after the account is gone: whichever comes last sees the other.
  async #keepOnlyFromAccount(username, undo) {
    if (username === '_CCUNKNOWN' || (await isAccount(username))) return
    await this.#change(undo)
    throw new Error(_CC.lang('LOGIN_ENDED_NOT_SAVED'))
  }

  // The time it's added, or the next one free when several gifts are added at once
  #newId() {
    for (let time = Date.now(); ; time++) {
      const id = u64.encode(`${time}`)
      if (!this.items.some((item) => item.id === id)) return id
    }
  }

  // `remover` is the username of who removes it, so its reserver is told when it's someone else (#tellReserverOfRemoval).
  // That isn't awaited, so the owner's removal answers as fast whether the gift was reserved or not.
  async remove(id, remover) {
    let item = this.get(id)
    await this.#change(() => {
      item = this.get(id)
      this.items.splice(this.items.indexOf(item), 1)
    })
    void this.#tellReserverOfRemoval(item, remover)
  }

  // Takes an account being removed off this list: what they added, what they reserved, and the notes about gifts
  // removed from their own list, which could never be shown or dismissed. In one change, since they may be cancelling
  // or adding something at the same moment.
  async removeTracesOf(username) {
    let removed = []
    await this.#change(() => {
      const isTheirs = (item) => item.addedBy === username
      removed = this.items.filter(isTheirs)
      const kept = this.items.filter((item) => !isTheirs(item))
      const reserved = kept.filter((item) => item.pledgedBy === username)
      const notes = this.doc.removedReservations ?? []
      const keptNotes = notes.filter((note) => note.list !== username)
      if (
        !removed.length &&
        !reserved.length &&
        keptNotes.length === notes.length
      ) {
        return false
      }
      for (const item of reserved) freeItem(item)
      this.items = this.doc.wishlist = kept
      if (notes.length) this.doc.removedReservations = keptNotes
    })
    for (const item of removed) {
      await this.#tellReserverOfRemoval(item, username)
    }
  }

  // A reserved gift removed by someone else would just vanish for its reserver, who might still buy it. They're
  // told on that list (wishlist.pug) until they say they've seen it (D-07). The note is kept in the reserver's own
  // document, so nothing about it reaches the list's owner.
  async #tellReserverOfRemoval(item, remover) {
    // Not reserved, reserved by a guest, or by whoever removes it: nobody to tell
    if ([undefined, null, '_CCUNKNOWN', remover].includes(item.pledgedBy))
      return
    // The gift as the reserver last saw it: the version kept for them if it changed since (#keepVersionForReserver)
    const seen = item.beforeChange ?? item
    const note = {
      id: item.id,
      list: this.username,
      name: seen.name || `${seen.url ?? ''}`,
    }
    try {
      await changeUser(_CC.usersDb, item.pledgedBy, (reserver) => {
        reserver.removedReservations ??= []
        reserver.removedReservations.push(note)
      })
    } catch (error) {
      // A reserver whose account is gone: nobody to tell
      console.log('Could not tell the reserver of a removed gift:', `${error}`)
    }
  }

  // On the reserver's own list object: they've seen that a gift they reserved on `list` was removed
  async markRemovalSeen(list, id) {
    await this.#change(() => {
      const notes = this.doc.removedReservations ?? []
      const kept = notes.filter((note) => note.list !== list || note.id !== id)
      if (kept.length === notes.length) return false
      this.doc.removedReservations = kept
    })
  }

  async pledge(id, user) {
    await this.#change(() => {
      const item = this.get(id)
      if (item.pledgedBy !== undefined) {
        throw new Error(_CC.lang('WISHLIST_PLEDGE_DUPLICATE'))
      }
      item.pledgedBy = user
      delete item.beforeChange
    })
    await this.#keepOnlyFromAccount(user, () => {
      const item = this.items.find((item) => item.id === id)
      // Someone else's by now, when the admin's route freed it first
      if (item?.pledgedBy !== user) return false
      freeItem(item)
    })
  }

  // `user` is whose reservation it is
  async unpledge(id, user) {
    await this.#change(() => {
      const item = this.get(id)
      if (item.pledgedBy !== user) {
        throw new Error(_CC.lang('WISHLIST_UNPLEDGE_GUARD'))
      }
      freeItem(item)
    })
  }

  // When someone other than its reserver changes what a reserved gift is (its name, link or note), the item
  // keeps the version the reserver saw, so the list warns them (wishlist.pug) until they say they've seen it. The
  // list's owner can't be stopped from editing, since refusing would tell them the item is reserved. `editor` is the
  // username of who changes it.
  #keepVersionForReserver(item, before, editor) {
    // Worked out whether the gift is reserved or not, so that the owner's edit takes as long (D-03)
    const version = keptVersion(before)
    const kept = item.beforeChange ?? version
    const changed = CHANGE_KEYS.filter(
      (key) => fingerprint(item[key]) !== kept.whole[key],
    )
    if (!item.pledgedBy || item.pledgedBy === editor) return
    if (changed.length) item.beforeChange = { ...kept, changed }
    else delete item.beforeChange
  }

  async markChangeSeen(id, user) {
    await this.#change(() => {
      const item = this.get(id)
      if (item.pledgedBy !== user) {
        throw new Error(_CC.lang('WISHLIST_CHANGE_SEEN_GUARD'))
      }
      delete item.beforeChange
    })
  }

  // One place up (-1) or down (1)
  async move(id, step) {
    await this.#change(() => {
      const item = this.get(id)
      const index = this.items.indexOf(item)
      // Skip the items of the other group, since itemsVisibleToUser shows the owner's own items first and
      // the others after them, so that a move is one place in the order the page shows
      let target = index + step
      while (
        this.items[target] &&
        this.isOwners(this.items[target]) !== this.isOwners(item)
      ) {
        target += step
      }
      if (!this.items[target]) {
        throw new Error(_CC.lang('WISHLIST_MOVE_INVALID'))
      }
      this.items.splice(index, 1)
      this.items.splice(target, 0, item)
    })
  }

  // Drag and drop. `ids` are the items one group of the page shows (see move), in their new order. They take
  // the places those items already held in the list, so the items the page doesn't show keep theirs.
  async reorder(ids, viewer) {
    if (!Array.isArray(ids) || new Set(ids).size !== ids.length) {
      throw new Error(_CC.lang('WISHLIST_MOVE_INVALID'))
    }
    await this.#change(() => {
      const moved = ids.map((id) => this.get(id, viewer))
      if (new Set(moved.map((item) => this.isOwners(item))).size > 1) {
        throw new Error(_CC.lang('WISHLIST_MOVE_INVALID'))
      }
      const places = moved
        .map((item) => this.items.indexOf(item))
        .toSorted((a, b) => a - b)
      places.forEach((place, i) => {
        this.items[place] = moved[i]
      })
    })
  }

  async setItemData(id, data, editor) {
    // As strings, since a field sent twice arrives as a list, which broke the list page for everyone
    const sent = {}
    for (const key of ['name', 'note', 'url', 'price', 'image']) {
      if (!Object.prototype.hasOwnProperty.call(data, key)) {
        throw new Error(_CC.lang('NOTE_MISSING_PROP', key))
      }
      sent[key] = data[key] == null ? data[key] : `${data[key]}`
    }

    await this.#change(() => {
      const item = this.get(id)
      const before = whatItIs(item)
      // A name saved before the limit stays as it is, so the item's other fields can still be edited
      const name = isUntouched(sent.name, item.name)
        ? item.name
        : checkItemName(toSingleLine(sent.name ?? ''))
      // The link is the card's heading when there's no name
      const url = isUntouched(sent.url, item.url)
        ? item.url
        : toSingleLine(sent.url ?? '')
      if (!name && !url) throw new Error(_CC.lang('WISHLIST_URL_REQUIRED'))
      Object.assign(item, { ...sent, name, url })
      this.#keepVersionForReserver(item, before, editor)
    })
  }

  async refreshItemData(id, editor) {
    const { url } = this.get(id)
    if (!url) {
      throw new Error(_CC.lang('WISHLIST_REFRESH_NO_URL'))
    }

    let productData
    try {
      productData = await lookUpProduct(url, _CC.config.proxyServer)
    } catch (err) {
      console.log('Product lookup failed:', JSON.stringify(`${url}`), `${err}`)
      throw new Error(_CC.lang('WISHLIST_REFRESH_FAILED'), { cause: err })
    }
    if (!productData) throw new Error(_CC.lang('WISHLIST_REFRESH_NO_DATA'))

    await this.#change(() => {
      const item = this.get(id)
      // The lookup takes seconds, and a link changed meanwhile wins over it
      if (item.url !== url) {
        throw new Error(_CC.lang('WISHLIST_REFRESH_LINK_CHANGED'))
      }
      const before = whatItIs(item)
      if (productData.name) item.name = shortenItemName(productData.name)
      for (const key of ['price', 'image']) {
        if (productData[key]) item[key] = productData[key]
      }
      this.#keepVersionForReserver(item, before, editor)
    })
  }
}

// What the gift is, as opposed to its price or picture
export const CHANGE_KEYS = ['name', 'url', 'note']

function whatItIs(item) {
  return Object.fromEntries(CHANGE_KEYS.map((key) => [key, item[key]]))
}

// What the reserver is shown of a gift as it was. Cut, since it's kept in the list owner's own document, whose size they
// could feel in how long their pages take, and so learn that the gift is reserved (D-03). `whole` tells what of the gift
// differs from it, beyond what's cut, which `changed` then lists for the page (wishlist.pug).
const KEPT_LENGTH = 1000

export function keptVersion(item) {
  const cut = (text) =>
    text?.length > KEPT_LENGTH ? `${text.slice(0, KEPT_LENGTH)}…` : text
  const each = (make) =>
    Object.fromEntries(CHANGE_KEYS.map((key) => [key, make(item[key])]))
  return { ...each(cut), whole: each(fingerprint) }
}

export function fingerprint(text) {
  return (
    createHash('sha256')
      // As text whatever was stored, since the migration at start reads every account
      .update(`${text || ''}`)
      .digest('hex')
  )
}

// Takes a reservation off a gift
function freeItem(item) {
  item.pledgedBy = undefined
  delete item.beforeChange
}

async function isAccount(username) {
  try {
    await _CC.usersDb.get(username)
    return true
  } catch (error) {
    if (error.status === 404) return false
    throw error
  }
}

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
