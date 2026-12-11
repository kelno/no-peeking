import fs from 'fs/promises'
import PouchDB from 'pouchdb'
import config from './config/index.js'
import PouchFind from 'pouchdb-find'
PouchDB.plugin(PouchFind)

// Fork: the databases' folder, made before any database opens, since leveldown doesn't make it on Linux, and _CC reads
// the names and the site's options as it sets itself up, before the server starts. An empty data folder mounted over
// the image's, as the owner's deploy mounts it, has none.
await fs.mkdir(config.dbPrefix, { recursive: true })

export default PouchDB.defaults({
  prefix: config.dbPrefix,
})
