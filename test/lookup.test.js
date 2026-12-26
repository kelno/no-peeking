import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'

import { startFamily } from './support/app.js'
import { startShop } from './support/shop.js'

let family, shop
before(async () => {
  shop = await startShop()
  // The memory the app may have on a small machine, as CI's own start of the image
  family = await startFamily(['Bob'], {
    env: { NODE_OPTIONS: '--max-old-space-size=256' },
  })
})
after(async () => {
  await family?.app.stop()
  await shop.stop()
})

const NOT_READ =
  "The gift's page couldn't be read, so its details weren't filled in. You can type them in by editing the gift."

test("a gift takes its name from its link's page", async () => {
  const { Bob } = family
  const added = await Bob.post('wishlist/Bob', {
    itemUrlOrName: shop.page('A blue kettle'),
  })
  assert.deepEqual(added.errors, [])
  assert.match(added.gifts.at(-1).name, /^A blue kettle/)
})

for (const [what, body] of [
  ['a large file', Buffer.alloc(30 * 1024 * 1024, 'some words <b>x</b> ')],
  ['a page too heavy to read', '<b>x</b>'.repeat(600_000)],
  ['a page that takes long to read', '<div>'.repeat(20_000)],
]) {
  test(`a link to ${what} neither stops the app nor keeps the others waiting`, async () => {
    const { app, Alice, Bob } = family
    let done = false
    const adding = Bob.post('wishlist/Bob', {
      itemUrlOrName: `Kettle ${shop.serve(body)}`,
    }).finally(() => (done = true))
    let longest = 0
    while (!done) {
      const started = Date.now()
      assert.equal((await Alice.get('wishlist')).status, 200)
      longest = Math.max(longest, Date.now() - started)
      await new Promise((resolve) => setTimeout(resolve, 50))
    }

    assert.ok(app.isRunning())
    assert.ok(longest < 1500, `someone waited ${longest} ms`)
    const added = await adding
    assert.match(added.gifts.at(-1).name, /^Kettle/)
    if (added.errors.length) assert.deepEqual(added.errors, [NOT_READ])
  })
}
