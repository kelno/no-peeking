// Starts the compiled app on a throwaway data folder, and visits it as browsers would, so tests see what people see:
// the pages, the answers to hand-made requests, and what was stored.
import { spawn } from 'node:child_process'
import fs from 'node:fs/promises'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'

import PouchDB from 'pouchdb'

const START_TIMEOUT_MS = 20_000
// A path, as the app may run under one (D-18), so a link that forgets it fails here too
const BASE = '/gifts/'
export const PASSWORD = 'test-password'

async function freePort() {
  const server = net.createServer()
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  await new Promise((resolve) => server.close(resolve))
  return port
}

export async function startApp({ env = {} } = {}) {
  const data = await fs.mkdtemp(path.join(os.tmpdir(), 'no-peeking-test-'))
  const port = await freePort()
  const url = `http://127.0.0.1:${port}${BASE}`
  let child, exited
  let log = ''
  async function run() {
    let started = false
    child = spawn(process.execPath, ['built/index.js'], {
      env: {
        PATH: process.env.PATH,
        NODE_ENV: 'production',
        HOST: '127.0.0.1',
        PORT: String(port),
        ROOT_URL: url,
        DB_PREFIX: `${data}/dbs/`,
        SECRET: 'test-secret',
        LANGUAGE: 'en-us',
        ...env,
      },
    })
    child.stdout.on('data', (chunk) => {
      log += chunk
      started ||= `${chunk}`.includes('Express server started')
    })
    child.stderr.on('data', (chunk) => (log += chunk))
    exited = new Promise((resolve) => child.once('exit', resolve))

    const since = Date.now()
    while (!started) {
      if (!app.isRunning() || Date.now() - since > START_TIMEOUT_MS) {
        await app.stop()
        throw new Error(`The app did not start:\n${log}`)
      }
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
  }

  const app = {
    url,
    data,
    log: () => log,
    isRunning: () => child.exitCode === null && child.signalCode === null,
    browser: () => new Browser(url),
    // The most memory the app itself has held so far, in MB, as Linux counts it
    async peakMemory() {
      const status = await fs.readFile(`/proc/${child.pid}/status`, 'utf8')
      return Number(status.match(/VmHWM:\s+(\d+)/)[1]) / 1024
    },
    // Someone new, through the invite link the admin makes, logged in on a browser of their own
    async addPerson(admin, name) {
      await admin.post('admin-settings/add', { newUserUsername: name })
      const page = await admin.get(`admin-settings/edit/${name}`)
      const link = page.text.match(/confirm-account\/([\w-]+)/)[1]
      const browser = new Browser(url)
      await browser.post(`confirm-account/${link}`, { password: PASSWORD })
      return browser
    },
    // Restarts the app with an account changed in the database, as an earlier version would have left it
    async changeStored(username, change) {
      child.kill()
      await exited
      const users = new PouchDB(`${data}/dbs/users`)
      const account = await users.get(username)
      change(account)
      await users.put(account)
      await users.close()
      await run()
    },
    async stop() {
      child.kill()
      await exited
      await fs.rm(data, { recursive: true, force: true })
    },
  }

  await run()
  return app
}

// The app with an admin, Alice, and the others, each logged in on a browser of their own, by their name
export async function startFamily(names = ['Bob', 'Carol'], options = {}) {
  const app = await startApp(options)
  try {
    const admin = app.browser()
    await admin.post('setup', {
      adminUsername: 'Alice',
      adminPassword: PASSWORD,
    })
    await admin.logIn('Alice')
    const people = { Alice: admin }
    for (const name of names) people[name] = await app.addPerson(admin, name)
    return { app, ...people }
  } catch (error) {
    await app.stop()
    throw error
  }
}

// One person's browser: keeps its cookies, follows redirects as after a form, and reads what the pages say
export class Browser {
  #url
  #cookies = new Map()

  constructor(url) {
    this.#url = url
  }

  cookies() {
    return [...this.#cookies].map(([name, value]) => `${name}=${value}`)
  }

  // One request, without following a redirect
  async send(address, options = {}) {
    const response = await fetch(new URL(address, this.#url), {
      redirect: 'manual',
      ...options,
      headers: {
        'accept-language': 'en',
        ...(this.#cookies.size ? { cookie: this.cookies().join('; ') } : {}),
        ...options.headers,
      },
    })
    for (const line of response.headers.getSetCookie()) {
      const [pair, ...attributes] = line.split(/;\s*/)
      const [name, value] = [
        pair.slice(0, pair.indexOf('=')),
        pair.slice(pair.indexOf('=') + 1),
      ]
      // The app also clears cookies filed under deeper paths, which this browser never has
      const at = attributes.find((attribute) => /^path=/i.test(attribute))
      if (at && !['/', new URL(this.#url).pathname].includes(at.slice(5)))
        continue
      if (value) this.#cookies.set(name, value)
      else this.#cookies.delete(name)
    }
    return response
  }

  async #follow(response, address) {
    let at = new URL(address, this.#url)
    for (let hops = 0; response.headers.has('location'); hops++) {
      if (hops > 5) throw new Error(`Too many redirects, at ${at}`)
      at = new URL(response.headers.get('location'), at)
      await response.arrayBuffer()
      response = await this.send(at)
    }
    return page(response, await response.text(), at)
  }

  async get(address) {
    return this.#follow(await this.send(address), address)
  }

  // Fields as an object, or as a list of pairs when one is sent twice
  async post(address, fields = {}) {
    const response = await this.send(address, {
      method: 'POST',
      body: new URLSearchParams(fields),
    })
    return this.#follow(response, address)
  }

  async upload(address, form) {
    return this.#follow(
      await this.send(address, { method: 'POST', body: form }),
      address,
    )
  }

  logIn(username, password = PASSWORD) {
    return this.post('login', { username, password })
  }

  // The gifts a list's page shows this person
  async gifts(username) {
    return (await this.get(`wishlist/${username}`)).gifts
  }
}

function page(response, text, address) {
  return {
    status: response.status,
    path: address.pathname,
    text,
    // What the page tells the person, good news and bad
    successes: messages(text, 'status'),
    errors: messages(text, 'alert'),
    gifts: gifts(text),
  }
}

const decode = (html) =>
  html
    .replace(/<[^>]*>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim()

function messages(html, role) {
  const box = new RegExp(
    `<div class="[^"]*flash-message[^"]*" role="${role}">([\\s\\S]*?)</div>`,
    'g',
  )
  return [...html.matchAll(box)].map((match) => decode(match[1]))
}

function gifts(html) {
  return html
    .split('<li class="wish-card')
    .slice(1)
    .map((card) => ({
      id: card.match(/id="([^"]*)"/)[1],
      name: decode(card.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)[1]),
      reservedBy: card.includes('Reserved by you')
        ? 'you'
        : (card.match(/Reserved by ([^<]*)/)?.[1] ?? null),
      html: card.split('<form class="box"')[0],
    }))
}
