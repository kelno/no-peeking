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

test("a heavy page takes none of the app's own memory", async () => {
  const { app, Bob } = family
  const before = await app.peakMemory()
  await Bob.post('wishlist/Bob', {
    itemUrlOrName: shop.serve('<b>y</b>'.repeat(600_000)),
  })
  const taken = (await app.peakMemory()) - before
  assert.ok(taken < 50, `took ${Math.round(taken)} MB`)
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

test('filling a gift from a page that says nothing of it says so', async () => {
  const { Bob } = family
  const link = shop.serve('<h1>Prove you are human</h1>')

  const added = await Bob.post('wishlist/Bob', { itemUrlOrName: link })
  assert.deepEqual(added.errors, [NOT_READ])
  assert.deepEqual(added.successes, ['Added item to wishlist.'])

  const { id } = added.gifts.at(-1)
  const filled = await Bob.post(`wishlist/Bob/refresh/${id}`)
  assert.deepEqual(filled.successes, [])
  assert.deepEqual(filled.errors, [
    "The gift's page had nothing to fill in, so nothing was updated.",
  ])
})

test('a link after a non-breaking space, as French text has before a colon, is still the link', async () => {
  const { Bob } = family
  const link = shop.page('Not this name')

  const added = await Bob.post('wishlist/Bob', {
    itemUrlOrName: `Casque\u00a0:\u00a0${link}`,
  })

  assert.match(added.gifts.at(-1).name, /^Casque\u00a0:/)
  assert.ok(added.gifts.at(-1).html.includes(`href="${link}"`))
})

test('gifts added at the same moment have their pages read one at a time', async () => {
  const { Alice, Bob } = family
  const added = await Promise.all(
    [Alice, Bob, Bob].map((person, i) =>
      person.post('wishlist/Alice', {
        itemUrlOrName: shop.page(`Lamp ${i}`, { delay: 500 }),
        suggest: '1',
      }),
    ),
  )
  assert.deepEqual(
    added.flatMap((answer) => answer.errors),
    [],
  )
  assert.equal(shop.mostAtOnce(), 1)
})

test('a gift behind slow pages is answered before its button can be pressed again', async () => {
  const { Alice, Bob } = family
  const add = (person, link) =>
    person.post('wishlist/Alice', { itemUrlOrName: link, suggest: '1' })
  const slow = [1, 2].map((i) =>
    add(Alice, shop.page(`Slow ${i}`, { delay: 60_000 })),
  )
  const started = Date.now()
  await add(Bob, shop.page('A quick one'))
  // ANSWER_MS in src/static/js/forms.js
  assert.ok(Date.now() - started < 20_000, `${Date.now() - started} ms`)
  await Promise.all(slow)
})
