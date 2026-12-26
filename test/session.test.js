import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'

import { startFamily } from './support/app.js'

let family
before(async () => {
  family = await startFamily()
})
after(() => family.app.stop())

const LOGGED_OUT =
  "You weren't logged in any more, so what you just did wasn't saved. Log in and do it again."

test('someone whose login ended is told that what they sent was not saved', async () => {
  const { app, Alice } = family
  const visitor = app.browser()

  const answer = await visitor.post('wishlist/Bob', { itemUrlOrName: 'A kite' })

  assert.equal(answer.path, '/gifts/login')
  assert.deepEqual(answer.errors, [LOGGED_OUT])
  assert.deepEqual(await Alice.gifts('Bob'), [])
  // Opening a page loses nothing, so it only leads to the login
  assert.deepEqual((await visitor.get('wishlist/Bob')).errors, [])
})

test('someone who never logged in is only led to the login', async () => {
  const open = await startFamily([], { env: { LISTS_PUBLIC: 'true' } })
  try {
    const { app, Alice } = open
    await Alice.post('wishlist/Alice', { itemUrlOrName: 'A kite' })
    const visitor = app.browser()
    const page = await visitor.get('wishlist/Alice')
    const viewer = page.text.match(/data-viewer="([^"]*)"/)[1]
    const answer = await visitor.post(
      `wishlist/Alice/pledge/${page.gifts[0].id}`,
      { viewer },
    )
    assert.equal(answer.path, '/gifts/login')
    assert.deepEqual(answer.errors, [])
  } finally {
    await open.app.stop()
  }
})

test('dragging a gift after the login ended says so', async () => {
  const response = await family.app
    .browser()
    .send('api/wishlist/Bob/order', { method: 'POST' })

  assert.deepEqual(await response.json(), { error: LOGGED_OUT })
})

test('a page left open from before another account logged in does nothing in the name of that account', async () => {
  const { Alice, Bob } = family
  await Bob.post('wishlist/Bob', { itemUrlOrName: 'A puzzle' })
  const [{ id }] = await Alice.gifts('Bob')
  assert.match((await Alice.get('wishlist')).text, /<body data-viewer="Alice">/)
  const picture = new FormData()
  picture.set('viewer', 'Alice')
  picture.set('profilePicture', new Blob(['x'], { type: 'image/png' }), 'a.png')

  await Alice.post('admin-settings/edit/impersonate/Carol')
  const refused = [
    "You're now logged in as Carol, and the page you used was opened as someone else, so what you just did wasn't saved.",
  ]
  for (const answer of [
    await Alice.post(`wishlist/Bob/pledge/${id}`, { viewer: 'Alice' }),
    await Alice.upload('profile/upload-pfp', picture),
  ]) {
    assert.equal(answer.path, '/gifts/wishlist')
    assert.deepEqual(answer.errors, refused)
  }
  const dragged = await Alice.send('api/wishlist/Carol/order', {
    method: 'POST',
    body: new URLSearchParams({ order: '[]', viewer: 'Alice' }),
  })
  assert.deepEqual(await dragged.json(), { error: refused[0] })

  // A page opened since then works
  await Alice.post(`wishlist/Bob/pledge/${id}`, { viewer: 'Carol' })
  await Alice.post('impersonate/stop', { viewer: 'Carol' })
  assert.equal((await Alice.gifts('Bob'))[0].reservedBy, 'Carol')
})

test('a page left open after a logout does nothing as a guest, where guests may reserve', async () => {
  const guests = await startFamily(['Bob', 'Carol'], {
    env: { GUEST_PASSWORD: 'guest' },
  })
  try {
    const { Bob, Carol } = guests
    await Bob.post('wishlist/Bob', { itemUrlOrName: 'A kite' })
    const [{ id }] = await Carol.gifts('Bob')
    await Carol.post('logout')
    await Carol.get('wishlist?pw=guest')

    const stale = await Carol.post(`wishlist/Bob/pledge/${id}`, {
      viewer: 'Carol',
    })
    assert.deepEqual(stale.errors, [LOGGED_OUT])
    assert.equal((await Carol.gifts('Bob'))[0].reservedBy, null)

    // Someone who opened the page as a guest reserves as one
    const page = await Carol.get('wishlist/Bob')
    const viewer = page.text.match(/data-viewer="([^"]*)"/)[1]
    await Carol.post(`wishlist/Bob/pledge/${id}`, { viewer })
    assert.equal((await Carol.gifts('Bob'))[0].reservedBy, 'you')
  } finally {
    await guests.app.stop()
  }
})

test('a login with an endless name keeps nobody waiting', async () => {
  const { app, Bob } = family
  const username = `e${'́'.repeat(100_000)}${'̖'.repeat(100_000)}`
  const trying = app.browser().logIn(username)
  const started = Date.now()
  await new Promise((resolve) => setTimeout(resolve, 50))
  await Bob.get('wishlist')
  assert.ok(Date.now() - started < 3000, `waited ${Date.now() - started} ms`)
  assert.deepEqual((await trying).errors, ['Incorrect username'])
})
