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

test('the reserver of a changed gift is told only what changed', async () => {
  const { Alice, Bob } = family
  const note = 'A very long story. '.repeat(100)
  await Bob.post('wishlist/Bob', { itemUrlOrName: 'A game', note })
  const { id } = (await Alice.gifts('Bob')).at(-1)
  await Alice.post(`wishlist/Bob/pledge/${id}`)
  const edit = (fields) =>
    Bob.post(`wishlist/Bob/note/${id}`, {
      name: 'A game',
      url: '',
      note,
      price: '',
      image: '',
      ...fields,
    })
  const card = async () => (await Alice.gifts('Bob')).at(-1).html

  await edit({ name: 'A board game' })
  assert.match(await card(), /Before: A game/)
  assert.doesNotMatch(await card(), /Note before/)

  await edit({ note: `${note}The end` })
  assert.doesNotMatch(await card(), /Before: /)
  assert.match(await card(), /Note before/)
})

test('a warning left by an earlier version of the app still shows, and goes when the gift is changed back', async () => {
  const { app, Alice, Bob } = family
  await Bob.post('wishlist/Bob', { itemUrlOrName: 'A lamp', note: 'Red' })
  const { id } = (await Alice.gifts('Bob')).at(-1)
  await Alice.post(`wishlist/Bob/pledge/${id}`)
  // As it was stored: the version before, whole
  await app.changeStored('Bob', (account) => {
    const lamp = account.wishlist.at(-1)
    lamp.note = 'Blue'
    lamp.beforeChange = { name: 'A lamp', url: undefined, note: 'Red' }
    // Not text, which only a much older version could have stored, and which mustn't stop the app from starting
    account.wishlist.unshift({
      id: 'odd',
      name: 'A bell',
      addedBy: 'Bob',
      note: ['Loud'],
      beforeChange: { name: 12, note: ['Quiet'] },
    })
  })
  const card = async () => (await Alice.gifts('Bob')).at(-1).html

  assert.match(await card(), /Note before: Red/)
  assert.doesNotMatch(await card(), /Before: /)
  await Bob.post(`wishlist/Bob/note/${id}`, {
    name: 'A lamp',
    url: '',
    note: 'Red',
    price: '',
    image: '',
  })
  assert.doesNotMatch(await card(), /Changed since/)
})
