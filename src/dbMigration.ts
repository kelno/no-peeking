import { CHANGE_KEYS, fingerprint, keptVersion } from './structures/Wishlist.js'

export async function doDbMigrations() {
  await pfpStringToObject()
  await wholeVersionToKeptVersion()
}

// What a reserved gift was before it changed (beforeChange, structures/Wishlist.js) was once stored whole, without what
// differs from it
async function wholeVersionToKeptVersion() {
  for (const { doc: user } of (
    await _CC.usersDb.allDocs({ include_docs: true })
  ).rows) {
    const old = (user.wishlist ?? []).filter(
      (item) => item.beforeChange && !item.beforeChange.whole,
    )
    if (!old.length) continue
    for (const item of old) {
      const kept = keptVersion(item.beforeChange)
      const changed = CHANGE_KEYS.filter(
        (key) => fingerprint(item[key]) !== kept.whole[key],
      )
      item.beforeChange = { ...kept, changed }
    }
    await _CC.usersDb.put(user)
    console.log(`Migrated user ${user._id} gifts' earlier versions`)
  }
}

async function pfpStringToObject() {
  for (const { doc: user } of (
    await _CC.usersDb.allDocs({ include_docs: true })
  ).rows) {
    if (typeof user.pfp === 'string') {
      user.pfp = { url: user.pfp }
      await _CC.usersDb.put(user)
      console.log(`Migrated user ${user._id} pfp string to object`)
    }
  }
}
