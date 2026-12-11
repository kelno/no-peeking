// Fork: the manager reads UPDATE_GPD itself, so it loads .env as the app does (env.ts)
import './env.js'
import { exec as execCallback, spawn } from 'node:child_process'
import { promisify } from 'node:util'

const exec = promisify(execCallback)

const PACKAGENAME = 'get-product-name'

async function isOutdated() {
  const command = `npm outdated ${PACKAGENAME} --json || true`
  const npm = await exec(command)
  const data = JSON.parse(npm.stdout)
  return data[PACKAGENAME]?.current !== data[PACKAGENAME]?.wanted
}

async function updateGPD() {
  // https://blog.cloud66.com/using-node-with-docker/
  const command = `mv ./node_modules ./node_modules.tmp && mv ./node_modules.tmp ./node_modules && npm update ${PACKAGENAME}`
  await exec(command)
}

let cc = null
// Fork: an app that stops within its first seconds won't start by retrying (a locked database, a bad setting), so the
// manager stops too, and systemd or Docker see the failure, rather than restarting it in a tight loop forever
const QUICK_EXIT_MS = 10 * 1000
// The children the manager stopped itself, to update
const stoppedByManager = new WeakSet()

function spawnCC() {
  const started = Date.now()
  const child = spawn('node', ['built/index.js'], { env: process.env })
  cc = child
  cc.on('exit', (code) => {
    // The manager's own restart after an update isn't a failed start, however soon it comes
    if (!stoppedByManager.has(child) && Date.now() - started < QUICK_EXIT_MS) {
      console.error(`Christmas Community stopped while starting (code ${code})`)
      process.exit(code || 1)
    }
    spawnCC()
  })
  cc.stdout.pipe(process.stdout)
  cc.stderr.pipe(process.stderr)
}

// Fork: off unless asked, since it installs and runs a new version of a dependency by itself
if (process.env.UPDATE_GPD === 'true') {
  async function update() {
    if (await isOutdated()) {
      try {
        await updateGPD()
      } catch {
        // Failing to update is fine, probably means NPM down or something
      }
      if (cc) {
        stoppedByManager.add(cc)
        cc.kill('sigint')
      }
      cc.once('exit', () => {
        console.log(`Updated ${PACKAGENAME}`)
      })
    }
  }
  void update()
  setInterval(
    () => {
      void update()
    },
    1000 * 60 * 60,
  ) // 1 hour
}

spawnCC()
