import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'

import { startFamily } from './support/app.js'
import { startIdentityProvider } from './support/identityProvider.js'

let family, provider
before(async () => {
  provider = await startIdentityProvider()
  family = await startFamily(['Bob', 'Carol'], {
    env: {
      ...provider.env,
      NODE_OPTIONS: '--import=./test/support/failingDatabase.js',
    },
  })
})
after(async () => {
  await family?.app.stop()
  await provider.stop()
})

test('a linked account logs in through the provider', async () => {
  const { app, Bob } = family

  const linked = await provider.visit(Bob, 'auth/oidc/link', 'bob@provider')
  assert.deepEqual(linked.successes, ['Successfully linked account'])

  const elsewhere = app.browser()
  await provider.visit(elsewhere, 'auth/oidc', 'bob@provider')
  assert.equal((await elsewhere.get('profile')).path, '/gifts/profile')
})

test("an admin who links someone's account while acting as them is still acting", async () => {
  const { Alice, Bob } = family
  await Alice.post('wishlist/Alice', { itemUrlOrName: 'A lamp' })
  const [{ id }] = await Bob.gifts('Alice')
  await Bob.post(`wishlist/Alice/pledge/${id}`)

  await Alice.post('admin-settings/edit/impersonate/Carol')
  await provider.visit(Alice, 'auth/oidc/link', 'carol@provider')

  const own = await Alice.get('wishlist/Alice')
  assert.ok(own.text.includes("You're acting as Carol"))
  assert.equal(own.gifts[0].reservedBy, null)
  await Alice.post('impersonate/stop')
})

test("a picture's address on a list cannot log in, link or unlink whoever opens it", async () => {
  const { app, Bob } = family
  for (const address of ['auth/oidc', 'auth/oidc/link', 'auth/oidc/unlink']) {
    assert.equal((await Bob.send(address)).status, 404, address)
  }
  // Where the provider sends people back, without anything from it
  for (const address of [
    'auth/oidc/redirect',
    'auth/oidc/link/redirect',
    'auth/oidc/redirect?code=',
    'auth/oidc/link/redirect?error=',
  ]) {
    const response = await Bob.send(address)
    assert.match(response.headers.get('location'), /^\/gifts\//, address)
  }

  const elsewhere = app.browser()
  await provider.visit(elsewhere, 'auth/oidc', 'bob@provider')
  assert.equal((await elsewhere.get('profile')).path, '/gifts/profile')

  const unlinked = await Bob.post('auth/oidc/unlink')
  assert.deepEqual(unlinked.successes, ['Successfully unlinked account'])
})

test('a provider whose user ids are numbers works too', async () => {
  const { app, Bob } = family
  const linked = await provider.visit(Bob, 'auth/oidc/link', 42)
  assert.deepEqual(linked.successes, ['Successfully linked account'])

  const elsewhere = app.browser()
  await provider.visit(elsewhere, 'auth/oidc', 42)
  assert.equal((await elsewhere.get('profile')).path, '/gifts/profile')
})

test('a database failing while an account is linked does not stop the app', async () => {
  const { app, Bob } = family
  await provider.visit(Bob, 'auth/oidc/link', 'unlucky')
  assert.ok(app.isRunning())
  assert.deepEqual((await Bob.get('profile')).errors, [
    'Unable to link account',
  ])
})
