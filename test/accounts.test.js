import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'

import { PASSWORD, startApp, startFamily } from './support/app.js'
import { startShop } from './support/shop.js'

let family, shop
before(async () => {
  shop = await startShop()
  family = await startFamily(['Bob', 'Carol', 'Dave', 'Erin', 'Frank'], {
    env: { NODE_OPTIONS: '--import=./test/support/failingDatabase.js' },
  })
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

test('an account is removed whole while its owner is cancelling their reservations', async () => {
  const { app, Alice, Dave: Robert } = family
  await Robert.logIn('Dave')
  for (let i = 0; i < 40; i++) {
    await Robert.post('wishlist/Dave', { itemUrlOrName: `Gift ${i}` })
  }
  const Ivy = await app.addPerson(Alice, 'Ivy')
  const gifts = await Ivy.gifts('Dave')
  for (const { id } of gifts) await Ivy.post(`wishlist/Dave/pledge/${id}`)

  const removing = Alice.post('admin-settings/edit/remove/Ivy')
  for (const { id } of gifts.toReversed()) {
    const answer = await Ivy.post(`wishlist/Dave/unpledge/${id}`)
    if (answer.path === '/gifts/login') break
  }

  assert.deepEqual((await removing).errors, [])
  const left = (await Alice.gifts('Dave')).filter((gift) => gift.reservedBy)
  assert.deepEqual(left, [])
})

test('a gift added to the list of someone being renamed is kept', async () => {
  const { app, Alice, Erin } = family
  await app.addPerson(Alice, 'Jo')
  const names = ['Jo', 'Joe']
  const added = []
  let renaming = true
  const adding = (async () => {
    for (let i = 0; renaming; i++) {
      const fields = { itemUrlOrName: `Gift ${i}`, suggest: '1' }
      const answer = await Erin.post(`wishlist/${names[i % 2]}`, fields)
      if (answer.successes.length) added.push(`Gift ${i}`)
    }
  })()
  for (let round = 0; round < 30; round++) {
    const [from, to] = round % 2 ? names.toReversed() : names
    await Alice.post(`admin-settings/edit/rename/${from}`, { newUsername: to })
  }
  renaming = false
  await adding

  assert.ok(added.length > 0)
  const kept = (await Alice.gifts('Jo')).map((gift) => gift.name)
  assert.deepEqual(
    added.filter((name) => !kept.includes(name)),
    [],
  )
})

test('a rename that fails leaves everything under the old name', async () => {
  const { app, Alice, Erin } = family
  const Kim = await app.addPerson(Alice, 'Kim')
  await Erin.post('wishlist/Erin', { itemUrlOrName: 'A teapot' })
  const teapot = async () =>
    (await Kim.gifts('Erin')).find((gift) => gift.name === 'A teapot')
  await Kim.post(`wishlist/Erin/pledge/${(await teapot()).id}`)
  await Kim.post('wishlist/Kim', { itemUrlOrName: 'A drum' })

  const answer = await Alice.post('admin-settings/edit/rename/Kim', {
    newUsername: 'Unlucky',
  })

  assert.deepEqual(answer.errors, ['The disk is full'])
  assert.equal((await teapot()).reservedBy, 'you')
  assert.deepEqual(
    (await Kim.gifts('Kim')).map((gift) => gift.name),
    ['A drum'],
  )
  assert.deepEqual((await Alice.get('wishlist/Unlucky')).errors, [
    'Failed to fetch the wishlist -- does the user exist?',
  ])
})
