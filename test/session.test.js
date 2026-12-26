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
