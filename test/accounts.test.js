import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'

import { startFamily } from './support/app.js'

let family
before(async () => {
  family = await startFamily(['Bob', 'Carol', 'Dave'])
})
after(() => family.app.stop())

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
