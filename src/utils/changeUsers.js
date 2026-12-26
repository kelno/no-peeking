// A user document holds a person's account and their list, so several people save it: its owner, whoever reserves or
// suggests a gift, the admin. PouchDB refuses a save made on an older revision, so every change goes through here: it's
// made on the document as it is now, and made again on the fresh one when someone saved it meanwhile. `change` must
// therefore look at the document it's given, and give the same result when applied twice.
export const TRIES = 10

let moving = Promise.resolve()

// Does `move` while no other change to an account starts, for what can't be one save, such as giving an account another
// name. A change already under way when it starts can still be saved, over what `move` has read but not written. `move`
// must not call the functions below, which would wait for it.
export function whileChangesWait(move) {
  const moved = moving.then(move)
  moving = moved.catch(() => {})
  return moved
}

// Applies `change` to one user document and saves it. A `change` that returns false leaves the document as it was.
// Answers whether it was saved.
export async function changeUser(db, username, change) {
  for (let tries = 1; ; tries++) {
    await moving
    const doc = await db.get(username)
    if (change(doc) === false) return false
    try {
      await db.put(doc)
      return true
    } catch (error) {
      if (error.status !== 409 || tries >= TRIES) throw error
    }
  }
}

// Applies `change` to every user document and saves them together. PouchDB's bulkDocs answers a conflict for
// each document someone saved meanwhile instead of failing, so a rename or clearing every list would say it
// worked while missing those documents (a reservation made during a rename would keep the old name, and nobody could
// cancel it).
export async function changeEveryUser(db, change) {
  await moving
  const { rows } = await db.allDocs({ include_docs: true })
  let docs = rows.map((row) => row.doc)
  for (let tries = 1; ; tries++) {
    docs.forEach(change)
    const failed = (await db.bulkDocs(docs)).filter((result) => result.error)
    if (failed.length === 0) return
    if (tries >= TRIES || failed.some((result) => result.status !== 409)) {
      throw new Error(failed[0].message ?? failed[0].error)
    }
    // A document removed meanwhile needs no change
    docs = (
      await Promise.all(
        failed.map((result) =>
          db.get(result.id).catch((error) => {
            if (error.status === 404) return null
            throw error
          }),
        ),
      )
    ).filter(Boolean)
    if (docs.length === 0) return
  }
}
