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
