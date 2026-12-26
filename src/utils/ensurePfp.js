import fs from 'fs/promises'
import { randomInt } from 'crypto'

import { changeUser } from './changeUsers.js'

/**
 * A default profile picture for an account, one nobody has when there's one left. A new account is saved with it, since
 * the home page can't show an account without a picture.
 * @param {object} db - The user database (PouchDB instance)
 * @param {object} config - The app config
 * @returns {Promise<{ default: string } | undefined>} Nothing when profile pictures are off
 */
export async function pickDefaultPfp(db, config) {
  if (!config.pfp) return undefined
  const { rows } = await db.allDocs({ include_docs: true })
  const unfilteredPool = await fs.readdir('src/static/img/default-pfps')
  const filteredPool = unfilteredPool.filter(
    (file) => !rows.find((row) => row.doc.pfp?.default === file),
  )
  const pool = filteredPool.length ? filteredPool : unfilteredPool
  if (!pool.length) return undefined
  return { default: pool[randomInt(pool.length)] }
}

/**
 * Gives a default picture to an account made while profile pictures were off (PFP=false).
 * @param {object} db - The user database (PouchDB instance)
 * @param {object} config - The app config
 * @param {string} username - The username to ensure pfp for
 * @returns {Promise<void>}
 */
export default async function ensurePfp(db, config, username) {
  if (!config.pfp || (await db.get(username)).pfp) return
  const pfp = await pickDefaultPfp(db, config)
  if (!pfp) return
  await changeUser(db, username, (user) => {
    user.pfp ||= pfp
  })
}
