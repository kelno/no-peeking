import { Worker } from 'node:worker_threads'

// Longer than get-product-name's own 10 seconds, so that its error is the one reported when it can still speak
const TIMEOUT_MS = 15_000
const MEMORY_MB = 128

let lookupBefore = Promise.resolve()

// What a gift's page says of it, `{ name, price, image }`, any of them missing, or null when it says nothing, as a
// shop's "prove you are human" page. The link may lead to anything, such as a film or a manual, which get-product-name
// reads whole and parses as a page. So it runs in a thread of its own (productLookupWorker.js), whose memory running
// out or whose time running over ends the lookup and not the app, and which leaves the app answering everyone else
// meanwhile. One thread at a time, since MEMORY_MB counts only a part of what one takes (a page of nothing but small
// tags took about 330 MB), and a small machine hasn't got that several times. The time spent waiting for one's turn
// counts too, so that every answer comes before the form can be sent again (ANSWER_MS in static/js/forms.js).
export function lookUpProduct(url, proxy) {
  const deadline = Date.now() + TIMEOUT_MS
  const lookup = lookupBefore.then(() => {
    const timeLeft = deadline - Date.now()
    if (timeLeft <= 0) throw new Error('No turn in time, behind other lookups')
    return lookUpInThread(url, proxy, timeLeft)
  })
  lookupBefore = lookup.then(
    () => {},
    () => {},
  )
  return lookup
}

// Answers once the thread is gone, and its memory with it
function lookUpInThread(url, proxy, timeLeft) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(
      new URL('./productLookupWorker.js', import.meta.url),
      {
        workerData: { url: `${url}`, proxy },
        resourceLimits: { maxOldGenerationSizeMb: MEMORY_MB },
      },
    )
    let product = null
    /** @type {unknown} */ let error = new Error(
      'The lookup stopped without an answer',
    )
    const stop = setTimeout(() => {
      error = new Error('Stopped, out of time')
      void worker.terminate()
    }, timeLeft)
    worker.once('message', (answer) => {
      error = answer.error ? new Error(answer.error) : null
      product = answer.product
      // It may still be downloading, after get-product-name's own timeout
      void worker.terminate()
    })
    worker.once('error', (failure) => (error = failure))
    worker.once('exit', () => {
      clearTimeout(stop)
      if (error) reject(error)
      else resolve(Object.values(product).some(Boolean) ? product : null)
    })
  })
}
