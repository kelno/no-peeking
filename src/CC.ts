import _ from 'lodash'
import fs from 'fs/promises'
import moment from '../node_modules/moment/min/moment-with-locales.js'
import GetProductData from 'get-product-name'

const CC = {
  _,
  moment,
  GetProductData,
} as any

;(global as any)._CC = CC

CC.packageJson = JSON.parse(await fs.readFile('package.json', 'utf-8'))

CC.config = (await import('./config/index.js')).default
const Language = await import('./Language.js')
CC.lang = Language.default
CC.localMoment = Language.localMoment

const PouchDB = (await import('./PouchDB.js')).default
CC.usersDb = new PouchDB('users')

// Fork: the name shown for each account (structures/DisplayNames.js)
const { DisplayNames } = await import('./structures/DisplayNames.js')
CC.displayNames = new DisplayNames(CC.usersDb)
await CC.displayNames.load()

// Fork: the site's options, first from the environment, then from the admin page (structures/Settings.js)
const { Settings, initialValuesFromConfig } =
  await import('./structures/Settings.js')
CC.settings = new Settings(
  new PouchDB('settings'),
  initialValuesFromConfig(CC.config),
)
await CC.settings.load()

const { WishlistManager } = await import('./structures/WishlistManager.js')
CC.wishlistManager = new WishlistManager(CC.usersDb)

CC.updateNotice = (await import('./UpdateNotice.js')).default

CC.getUrlForPfp = (pfp) => {
  if (pfp?.url) return pfp.url
  if (pfp?.file) return `${CC.config.base}uploads/${pfp.file}`
  if (pfp?.default) return `${CC.config.base}img/default-pfps/${pfp.default}`
  console.error('Invalid pfp', pfp)
  throw new Error('Invalid pfp')
}

export default CC
