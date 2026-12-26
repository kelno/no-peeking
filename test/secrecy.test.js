import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'

import { startFamily } from './support/app.js'

// D-03: the list's owner never learns what others did on their list
let family
before(async () => {
  family = await startFamily()
})
after(() => family.app.stop())

test('a reservation shows to everyone but the owner of the list', async () => {
  const { Alice, Bob, Carol } = family
  await Bob.post('wishlist/Bob', { itemUrlOrName: 'A kite', note: '' })
  const before = (await Bob.gifts('Bob'))[0].html
  const [{ id }] = await Alice.gifts('Bob')

  const reserving = await Alice.post(`wishlist/Bob/pledge/${id}`)

  assert.deepEqual(reserving.successes, ['You reserved "A kite".'])
  assert.equal((await Alice.gifts('Bob'))[0].reservedBy, 'you')
  assert.equal((await Carol.gifts('Bob'))[0].reservedBy, 'Alice')
  assert.equal((await Bob.gifts('Bob'))[0].html, before)
})

test('a gift someone else added does not exist for the owner of the list', async () => {
  const { Alice, Bob, Carol } = family
  await Alice.post('wishlist/Carol', { itemUrlOrName: 'A surprise', note: '' })
  const [{ id }] = await Bob.gifts('Carol')

  assert.deepEqual(await Carol.gifts('Carol'), [])
  for (const route of [
    `wishlist/Carol/remove/${id}`,
    `wishlist/Carol/move/up/${id}`,
    `wishlist/Carol/note/${id}`,
    `wishlist/Carol/refresh/${id}`,
    `wishlist/Carol/unpledge/${id}`,
    `wishlist/Carol/seen/${id}`,
  ]) {
    const hidden = await Carol.post(route)
    const missing = await Carol.post(route.replace(id, 'no-such-gift'))
    assert.deepEqual(hidden.errors, missing.errors, route)
  }
})

test('no page is kept by the browser, which would show it to the next person logged in there', async () => {
  const { Alice } = family
  for (const address of ['wishlist', 'wishlist/Bob', 'profile', 'login']) {
    const response = await Alice.send(address)
    assert.equal(response.headers.get('cache-control'), 'no-store', address)
  }
})

test("a reserved gift's earlier version is kept short, since a long one would slow its owner's own pages", async () => {
  const { Alice, Bob } = family
  const long = 'A very long story. '.repeat(1000)
  await Bob.post('wishlist/Bob', { itemUrlOrName: 'A book', note: long })
  const { id } = (await Alice.gifts('Bob')).at(-1)
  await Alice.post(`wishlist/Bob/pledge/${id}`)
  const edit = (note) =>
    Bob.post(`wishlist/Bob/note/${id}`, {
      name: 'A book',
      url: '',
      note,
      price: '',
      image: '',
    })
  const warning = async () =>
    (await Alice.gifts('Bob'))
      .at(-1)
      .html.match(/Changed since you reserved it[\s\S]*?<form/)?.[0]

  await edit('A short one')
  assert.match(await warning(), /A very long story\./)
  assert.ok((await warning()).length < 3000)

  // Changed after what is kept of it, then back as it was
  await edit(`${long}But a different end`)
  assert.ok(await warning())
  await edit(long)
  assert.equal(await warning(), undefined)
})
