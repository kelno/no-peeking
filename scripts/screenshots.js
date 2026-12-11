// Retakes the docs' screenshots: starts a throwaway copy of the app (built/) on port 3020 with a demo family,
// photographs it, stops it, and deletes its data. The docs use home, own-list, someone-elses-list,
// changed-since-reserved, admin-new-user and acting-as; the others are spares.
// Needs playwright-core (npm install --no-save playwright-core) and a Chromium, at CHROMIUM if Playwright has none.
// Usage: node scripts/screenshots.js <outdir>
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import path from 'node:path'
import fs from 'node:fs'

const exe = process.env.CHROMIUM
const APP = process.env.APP || path.resolve(import.meta.dirname, '..') // a built checkout, this one by default
// Next to the repo, deleted after the run. Relative in DB_PREFIX, since the app reads a drive letter as a URL.
const DATA = path.join(APP, '..', 'cc-docs-demo')
const OUT = process.argv[2]
const PORT = 3020
const B = `http://localhost:${PORT}/family/` // under a path: at the root, the home page shows the site name highlighted
const W = {
  viewport: { width: 1000, height: 700 },
  locale: 'en',
  extraHTTPHeaders: { 'Accept-Language': 'en' },
}

fs.rmSync(DATA, { recursive: true, force: true })
fs.mkdirSync(DATA, { recursive: true })
fs.mkdirSync(OUT, { recursive: true })

const server = spawn('node', ['built/index.js'], {
  cwd: APP,
  env: {
    ...process.env,
    PORT: String(PORT),
    DB_PREFIX: '../cc-docs-demo/dbs/',
    SECRET_DIRNAME: DATA,
    SITE_TITLE: 'Family Wishlists',
    SHORT_TITLE: 'Wishlists',
    LANGUAGE: 'en-us',
    UPDATE_CHECK: 'false',
    ROOT_URL: 'https://wishlist.example.org/family/', // what the invitation link shows; the browser still uses B
  },
  stdio: [
    'ignore',
    fs.openSync(path.join(OUT, 'server.log'), 'w'),
    'pipe',
  ],
})
server.stderr.on('data', (d) => process.stderr.write(d))

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
async function up() {
  for (let i = 0; i < 60; i++) {
    try {
      await fetch(B)
      return
    } catch {
      await wait(500)
    }
  }
  throw new Error('server did not start')
}
async function login(browser, user, pw = 'demo-pass', opts = W) {
  const ctx = await browser.newContext(opts)
  const page = await ctx.newPage()
  page.on('dialog', (d) => d.accept())
  await page.goto(B + 'login')
  await page.fill('#loginUsername', user)
  await page.fill('#loginPassword', pw)
  await page.click('input[type=submit]')
  await page.waitForLoadState('networkidle')
  return page
}
const go = async (page, p) => {
  await page.goto(B + p)
  await page.waitForLoadState('networkidle')
}
async function add(page, list, name, note, suggest) {
  await go(page, 'wishlist/' + list)
  await page.fill('#addItemUrlOrName', name)
  if (note) await page.fill('#addItemNote', note)
  if (suggest) await page.click('#addWishlistItem button[name=suggest]')
  else await page.click('#addWishlistItem button[type=submit] >> nth=0')
  await page.waitForLoadState('networkidle')
}
async function shot(page, name, opts = {}) {
  // The pointer starts at the top-left corner, over the site's name, which then shows as hovered
  await page.mouse.move(2, page.viewportSize().height - 2)
  await page.screenshot({
    path: path.join(OUT, name + '.png'),
    fullPage: opts.full ?? false,
    clip: opts.clip,
  })
  console.log('shot', name)
}

;(async () => {
  await up()
  const browser = await chromium.launch(exe ? { executablePath: exe } : {})
  // First run: the setup page
  const s = await (await browser.newContext(W)).newPage()
  await go(s, '')
  console.log('first visit lands on', s.url())
  await shot(s, 'setup')
  await s.fill('input[name=adminUsername]', 'Sam')
  await s.fill('input[name=adminPassword]', 'demo-pass')
  await s.click('input[type=submit]')
  await s.waitForLoadState('networkidle')
  console.log('after setup', s.url())

  const admin = await login(browser, 'Sam')
  const people = ['Grandma', 'Grandpa', 'Emma', 'Leo']
  for (const name of people) {
    await go(admin, 'admin-settings')
    await admin.fill('#newUserUsername', name)
    await admin.click('input[value="Add User"]')
    await admin.waitForLoadState('networkidle')
    if (name === 'Leo') await shot(admin, 'admin-new-user')
    if (name === 'Grandpa') continue // left unconfirmed, as someone who hasn't opened their link yet
    const link = await admin
      .locator('a[href*="confirm-account"]')
      .first()
      .getAttribute('href')
    const g = await (await browser.newContext(W)).newPage()
    await g.goto(link.replace('https://wishlist.example.org/family/', B))
    if (name === 'Emma') await shot(g, 'choose-password')
    await g.fill('input[type=password]', 'demo-pass')
    await g.click('button[type=submit], input[type=submit]')
    await g.waitForLoadState('networkidle')
  }

  const grandma = await login(browser, 'Grandma')
  await add(grandma, 'Grandma', 'Blue wool sweater', 'Size M, not too thick')
  await add(grandma, 'Grandma', 'Italian cookbook')
  await add(
    grandma,
    'Grandma',
    '1000-piece jigsaw puzzle',
    'Landscapes, not cats',
  )
  await add(grandma, 'Grandma', 'Soft throw blanket')
  await go(grandma, 'profile')
  await grandma.fill('#info-shoeSize', '38')
  await grandma.click('button[aria-label*="Shoe"]')
  await grandma.waitForLoadState('networkidle')

  const emma = await login(browser, 'Emma')
  await add(emma, 'Emma', 'Wireless headphones', 'Over-ear, any colour')
  await add(emma, 'Emma', 'Cooperative board game')
  await add(emma, 'Emma', 'Bookshop gift card')
  // Emma reserves on Grandma's list and suggests a gift
  await go(emma, 'wishlist/Grandma')
  await emma.click('.wish-card:has-text("Italian cookbook") button.is-primary')
  await emma.waitForLoadState('networkidle')
  await add(
    emma,
    'Grandma',
    'Leather gloves',
    'Black, she always loses hers',
    true,
  )

  const leo = await login(browser, 'Leo')
  await go(leo, 'wishlist/Grandma')
  await leo.click('.wish-card:has-text("Blue wool sweater") button.is-primary')
  await leo.waitForLoadState('networkidle')
  await add(leo, 'Emma', 'Climbing day pass', null, false) // "Pledge item" on someone else's list: added and reserved

  await add(admin, 'Sam', 'Hiking socks')
  await add(admin, 'Sam', 'Coffee grinder')

  // Screens for the guides, as Emma
  await go(emma, 'wishlist')
  await shot(emma, 'home')
  await go(emma, 'wishlist/Grandma')
  await shot(emma, 'someone-elses-list', { full: true })
  await go(emma, 'wishlist/Emma')
  await shot(emma, 'own-list', { full: true })
  await go(emma, 'profile')
  await shot(emma, 'profile', { full: true })

  // The reserver is told when a gift changes: Grandma edits the sweater Leo reserved
  await go(grandma, 'wishlist/Grandma')
  await grandma.click('a[aria-label^="Edit Item – Blue wool sweater"]')
  await grandma.waitForLoadState('networkidle')
  await shot(grandma, 'edit-item', { full: true })
  await grandma.fill('#noteName', 'Green wool sweater')
  await grandma.click('input[value="Save Item"]')
  await grandma.waitForLoadState('networkidle')
  await go(leo, 'wishlist/Grandma')
  const card = leo.locator('.wish-card:has-text("Green wool sweater")')
  await card.screenshot({ path: path.join(OUT, 'changed-since-reserved.png') })
  console.log('shot changed-since-reserved')

  // Admin screens
  await go(admin, 'admin-settings')
  await shot(admin, 'admin-settings', { full: true })
  await go(admin, 'admin-settings/edit/Grandpa')
  await shot(admin, 'admin-user-unconfirmed')
  await go(admin, 'wishlist/Grandpa')
  await admin.click('button:has-text("Act as")')
  await admin.waitForLoadState('networkidle')
  await add(admin, 'Grandpa', 'Gardening gloves')
  await add(admin, 'Grandpa', 'Crossword book')
  await shot(admin, 'acting-as')
  await admin.click('button:has-text("Back to my account")')
  await admin.waitForLoadState('networkidle')
  console.log('back lands on', admin.url())

  // Phone width
  const phone = await login(browser, 'Emma', 'demo-pass', {
    ...W,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  })
  await go(phone, 'wishlist/Grandma')
  await shot(phone, 'phone-list')

  await browser.close()
})()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => {
    server.kill()
    server.on('exit', () => fs.rmSync(DATA, { recursive: true, force: true }))
  })
