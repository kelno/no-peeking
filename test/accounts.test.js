import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'

import { PASSWORD, startApp, startFamily } from './support/app.js'
import { startShop } from './support/shop.js'

let family, shop
before(async () => {
  shop = await startShop()
  family = await startFamily(['Bob', 'Carol', 'Dave', 'Erin', 'Frank'])
})
after(async () => {
  await family?.app.stop()
  await shop.stop()
})

test("someone given a freed username isn't logged in on its former owner's browser", async () => {
  const { Alice, Bob, Carol } = family
  await Bob.post('wishlist/Bob', { itemUrlOrName: 'A kite' })
  const [{ id }] = await Carol.gifts('Bob')
  await Carol.post(`wishlist/Bob/pledge/${id}`)

  await Alice.post('admin-settings/edit/rename/Bob', { newUsername: 'Robert' })
  await Alice.post('admin-settings/add', { newUserUsername: 'Bob' })

  // Logged in as the new Bob, the first one saw who reserved what on his own list
  assert.equal((await Bob.get('wishlist/Robert')).path, '/gifts/login')

  await Bob.logIn('Robert')
  await Alice.post('admin-settings/edit/remove/Dave')
  await Alice.post('admin-settings/edit/rename/Robert', { newUsername: 'Dave' })
  assert.equal((await family.Dave.get('wishlist')).path, '/gifts/login')
})

test("a gift still being added when its giver is renamed or removed isn't left under a name nobody has", async () => {
  const { Alice, Carol, Erin, Frank } = family
  for (const [giver, name, address, fields] of [
    [Carol, 'Carol', 'admin-settings/edit/remove/Carol', {}],
    [Frank, 'Frank', 'admin-settings/edit/rename/Frank', { newUsername: 'F' }],
  ]) {
    const link = shop.page(`From ${name}`, { delay: 800 })
    const adding = giver.post('wishlist/Alice', { itemUrlOrName: link })
    await new Promise((resolve) => setTimeout(resolve, 200))
    await Alice.post(address, fields)

    assert.equal((await adding).path, '/gifts/login')
    assert.deepEqual((await adding).errors, [
      "You weren't logged in any more, so what you just did wasn't saved. Log in and do it again.",
    ])
    assert.deepEqual(await Erin.gifts('Alice'), [])
  }
})

test('an account whose username has a semicolon opens its pages', async () => {
  const { Alice } = family
  await Alice.post('admin-settings/add', { newUserUsername: 'Tom;Jerry' })

  for (const address of [
    'admin-settings/edit/Tom;Jerry',
    'wishlist/Tom;Jerry',
    'wishlist/Tom;Jerry/note/1',
  ]) {
    assert.equal((await Alice.send(address)).status < 400, true, address)
  }
})

test('the home page opens while accounts are being added', async () => {
  const { Alice, Erin } = family
  for (let round = 0; round < 5; round++) {
    const adding = Alice.post('admin-settings/add', {
      newUserUsername: `Guest ${round}`,
    })
    const statuses = []
    let added = false
    adding.then(() => (added = true))
    while (!added) statuses.push((await Erin.get('wishlist')).status)
    assert.deepEqual([...new Set(statuses)], [200])
  }
})

test('the page shown after a user was added with no name can change language', async () => {
  const answer = await family.Alice.post('admin-settings/add', {
    newUserUsername: ' ',
  })
  assert.equal(answer.path, '/gifts/admin-settings')
  assert.deepEqual(answer.errors, ['Username cannot be empty.'])
})

test('a setup sent twice at once makes the one account and no error', async () => {
  const app = await startApp()
  try {
    const admin = { adminUsername: 'Alice', adminPassword: PASSWORD }
    const answers = await Promise.all(
      [1, 2].map(() => app.browser().post('setup', admin)),
    )
    assert.deepEqual(
      answers.map((answer) => answer.path),
      ['/gifts/login', '/gifts/login'],
    )
    const browser = app.browser()
    assert.equal((await browser.logIn('Alice')).path, '/gifts/wishlist')
  } finally {
    await app.stop()
  }
})

test('nothing added or reserved while an account is renamed or removed keeps a name nobody has', async () => {
  const { app, Alice, Erin } = family
  for (let i = 0; i < 60; i++) {
    await Erin.post('wishlist/Erin', { itemUrlOrName: `Gift ${i}` })
  }
  for (const [name, address, fields] of [
    ['Gina', 'admin-settings/edit/rename/Gina', { newUsername: 'Regina' }],
    ['Hugo', 'admin-settings/edit/remove/Hugo', {}],
  ]) {
    const person = await app.addPerson(Alice, name)
    const free = (await person.gifts('Erin')).filter((g) => !g.reservedBy)
    let ended = false
    // Until the person's login ends with the account
    const repeat = async (send) => {
      while (!ended) ended = (await send()).path === '/gifts/login'
    }

    const [changed] = await Promise.all([
      Alice.post(address, fields),
      repeat(() => person.post(`wishlist/Erin/pledge/${free.shift()?.id}`)),
      repeat(() => person.post('wishlist/Erin', { itemUrlOrName: 'A lamp' })),
    ])

    assert.deepEqual(changed.errors, [])
    const { text } = await Alice.get('wishlist/Erin')
    assert.ok(!text.includes(`Reserved by ${name}<`), `Reserved by ${name}`)
    assert.ok(!text.includes(`Suggested by ${name}<`), `Suggested by ${name}`)
  }
})
