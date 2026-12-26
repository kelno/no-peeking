// Reads one gift's page and answers with what it says (productLookup.js)
import { createRequire } from 'node:module'

// Asked for once at the start, since a message that finds nobody listening is lost
const question = new Promise((resolve) => process.once('message', resolve))
// The app stopped meanwhile
process.once('disconnect', () => process.exit())

// Shops' pages are a few MB at most
const PAGE_MAX_BYTES = 5 * 1024 * 1024

// get-product-name has no option for how much it downloads, and a process's memory limit leaves downloads out. Its
// node-fetch has one (`size`), so it's given a node-fetch that always sets it, before it loads.
const require = createRequire(
  createRequire(import.meta.url).resolve('get-product-name'),
)
const fetchPath = require.resolve('node-fetch')
const fetch = require(fetchPath)
/** @type {any} */ const fetchModule = require.cache[fetchPath]
fetchModule.exports = Object.assign(
  (url, options) => fetch(url, { ...options, size: PAGE_MAX_BYTES }),
  fetch,
)

const { default: getProductData } = await import('get-product-name')
let answer
try {
  const { url, proxy } = /** @type {any} */ (await question)
  const { name, price, image } = await getProductData(url, proxy)
  answer = { product: { name, price, image } }
} catch (error) {
  answer = { error: `${error}` }
}
process.send?.(answer)
