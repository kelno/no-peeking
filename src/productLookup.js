import { Worker } from 'node:worker_threads'

// Longer than get-product-name's own 10 seconds, so that its error is the one reported when it can still speak
const TIMEOUT_MS = 15_000
const MEMORY_MB = 128

// What a gift's page says of it, `{ name, price, image }`, any of them missing, or null when it says nothing, as a
// shop's "prove you are human" page. The link may lead to anything, such as a
// film or a manual, which get-product-name reads whole and parses as a page. So it runs in a thread of its own
// (productLookupWorker.js), whose memory running out or whose time running over ends the lookup and not the app, and
// which leaves the app answering everyone else meanwhile.
export function lookUpProduct(url, proxy) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(
      new URL('./productLookupWorker.js', import.meta.url),
      {
        workerData: { url: `${url}`, proxy },
        resourceLimits: { maxOldGenerationSizeMb: MEMORY_MB },
      },
    )
    const stop = setTimeout(() => {
      reject(new Error(`Stopped after ${TIMEOUT_MS} ms`))
      void worker.terminate()
    }, TIMEOUT_MS)
    worker.once('message', ({ product, error }) => {
      if (error) reject(new Error(error))
      else resolve(Object.values(product).some(Boolean) ? product : null)
      // It may still be downloading, after get-product-name's own timeout
      void worker.terminate()
    })
    worker.once('error', reject)
    worker.once('exit', () => {
      clearTimeout(stop)
      reject(new Error('The lookup stopped without an answer'))
    })
  })
}
