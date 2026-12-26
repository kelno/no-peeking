// Reads one gift's page and answers with what it says (productLookup.js)
import { createRequire } from 'node:module'
import { parentPort, workerData } from 'node:worker_threads'

// Shops' pages are a few MB at most
const PAGE_MAX_BYTES = 5 * 1024 * 1024

// get-product-name has no option for how much it downloads, and a thread's memory limit leaves downloads out. Its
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
  const { name, price, image } = await getProductData(
    workerData.url,
    workerData.proxy,
  )
  answer = { product: { name, price, image } }
} catch (error) {
  answer = { error: `${error}` }
}
parentPort?.postMessage(answer)
