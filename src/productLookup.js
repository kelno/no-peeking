import { fork } from 'node:child_process'
import { fileURLToPath } from 'node:url'

// Longer than get-product-name's own 10 seconds, so that its error is the one reported when it can still speak
const TIMEOUT_MS = 15_000
const MEMORY_MB = 128

let lookupBefore = Promise.resolve()

// What a gift's page says of it, `{ name, price, image }`, any of them missing, or null when it says nothing, as a
// shop's "prove you are human" page. The link may lead to anything, such as a film or a manual, which get-product-name
// reads whole and parses as a page. So it runs in a process of its own (productLookupProcess.js), whose memory running
// out or whose time running over ends the lookup and not the app, and which leaves the app answering everyone else
// meanwhile. A thread wouldn't do: one running out of memory sometimes took the app with it, and NODE_OPTIONS' limit on
// the app's memory replaced its own. One at a time, since a small machine has room for one. The time spent waiting for
// one's turn counts too, so that every answer comes before the form can be sent again (ANSWER_MS in static/js/forms.js).
export function lookUpProduct(url, proxy) {
  const deadline = Date.now() + TIMEOUT_MS
  const lookup = lookupBefore.then(() => {
    const timeLeft = deadline - Date.now()
    if (timeLeft <= 0) throw new Error('No turn in time, behind other lookups')
    return lookUpInProcess(url, proxy, timeLeft)
  })
  lookupBefore = lookup.then(
    () => {},
    () => {},
  )
  return lookup
}

// Answers once the process is gone, and its memory with it
function lookUpInProcess(url, proxy, timeLeft) {
  return new Promise((resolve, reject) => {
    const lookup = fork(
      fileURLToPath(new URL('./productLookupProcess.js', import.meta.url)),
      {
        execArgv: [`--max-old-space-size=${MEMORY_MB}`],
        // Without the app's own memory limit, among others
        env: { ...process.env, NODE_OPTIONS: '' },
      },
    )
    let product = null
    /** @type {unknown} */ let error = null
    let answered = false
    const stop = setTimeout(() => {
      error = new Error('Stopped, out of time')
      lookup.kill('SIGKILL')
    }, timeLeft)
    lookup.once('message', (/** @type {any} */ answer) => {
      answered = true
      if (answer.error) error = new Error(answer.error)
      product = answer.product
      // It may still be downloading, after get-product-name's own timeout
      lookup.kill('SIGKILL')
    })
    const end = () => {
      clearTimeout(stop)
      if (error) reject(error)
      else if (!answered) reject(new Error('Stopped without an answer'))
      else resolve(Object.values(product).some(Boolean) ? product : null)
    }
    lookup.once('exit', end)
    // Not started, or not reached
    lookup.on('error', (failure) => {
      error ??= failure
      if (!lookup.pid) end()
    })
    lookup.send({ url: `${url}`, proxy })
  })
}
