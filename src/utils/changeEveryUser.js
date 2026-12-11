// Fork: applies `change` to every user document and saves them together. PouchDB's bulkDocs answers a conflict for
// each document someone saved meanwhile instead of failing, so upstream's rename and clear-every-list said they had
// worked while missing those documents (a reservation made during a rename kept the old name, and nobody could cancel
// it). The documents that conflicted are read again and changed again, so `change` must give the same result when
// applied twice.
export const TRIES = 3

export async function changeEveryUser(db, change) {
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
