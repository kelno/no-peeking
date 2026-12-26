import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import http from 'node:http'
import path from 'node:path'
import { after, before, test } from 'node:test'

import { startFamily } from './support/app.js'

let family
before(async () => {
  family = await startFamily()
})
after(() => family.app.stop())

function picture(size = 100) {
  const form = new FormData()
  form.set(
    'profilePicture',
    new Blob([new Uint8Array(size)], { type: 'image/png' }),
    'me.png',
  )
  return form
}

const pictureAddress = (page) => page.text.match(/uploads\/[^"]+/)[0]

test('a picture sent slowly is kept when someone reserves on the list meanwhile', async () => {
  const { app, Alice, Bob } = family
  await Bob.post('wishlist/Bob', { itemUrlOrName: 'A kite' })
  const [{ id }] = await Alice.gifts('Bob')
  await Bob.upload('profile/upload-pfp', picture())

  // The start of the picture, a reservation, and then its end
  const boundary = 'x'
  const uploading = new Promise((resolve, reject) => {
    const req = http.request(
      `${app.url}profile/upload-pfp`,
      {
        method: 'POST',
        headers: {
          'content-type': `multipart/form-data; boundary=${boundary}`,
          cookie: Bob.cookies().join('; '),
        },
      },
      (res) => res.resume().on('end', resolve),
    )
    req.on('error', reject)
    req.write(
      `--${boundary}\r\ncontent-disposition: form-data; name="profilePicture"; filename="new.png"\r\ncontent-type: image/png\r\n\r\nabc`,
    )
    setTimeout(async () => {
      await Alice.post(`wishlist/Bob/pledge/${id}`)
      req.end(`\r\n--${boundary}--\r\n`)
    }, 300)
  })
  await uploading

  const profile = await Bob.get('profile')
  assert.deepEqual(profile.successes, ['Profile picture uploaded'])
  const shown = await Bob.send(pictureAddress(profile))
  assert.equal(shown.status, 200)
  assert.equal(await shown.text(), 'abc')
  assert.equal((await fs.readdir(path.join(app.data, 'dbs/uploads'))).length, 1)
  assert.equal((await Alice.gifts('Bob'))[0].reservedBy, 'you')
})

test('an upload from someone not logged in is refused without reading it', async () => {
  const { app } = family
  const location = await new Promise((resolve, reject) => {
    const req = http.request(
      `${app.url}profile/upload-pfp`,
      {
        method: 'POST',
        headers: { 'content-type': 'multipart/form-data; boundary=x' },
        timeout: 2000,
      },
      (res) => {
        resolve(res.headers.location)
        req.destroy()
      },
    )
    req.on('timeout', () => req.destroy(new Error('Still reading the upload')))
    req.on('error', reject)
    // The body never ends, so an answer means the app didn't wait for it
    req.write('--x\r\n')
  })
  assert.equal(location, '/gifts/login')
})

test('a picture over the size limit is refused, and the one before stays', async () => {
  const { Bob } = family
  await Bob.upload('profile/upload-pfp', picture())
  const before = pictureAddress(await Bob.get('profile'))

  const answer = await Bob.upload(
    'profile/upload-pfp',
    picture(5 * 1024 * 1024 + 1),
  )

  assert.deepEqual(answer.errors, [
    'Image exceeds maximum allowed size of 5 MB',
  ])
  assert.equal(pictureAddress(await Bob.get('profile')), before)
  const largest = await Bob.upload(
    'profile/upload-pfp',
    picture(5 * 1024 * 1024),
  )
  assert.deepEqual(largest.successes, ['Profile picture uploaded'])
})

test("an upload's other fields don't fill the app's memory", async () => {
  const { app, Bob } = await startFamily(['Bob'], {
    env: { NODE_OPTIONS: '--max-old-space-size=256' },
  })
  try {
    const form = new FormData()
    for (let i = 0; i < 400; i++) form.set(`field${i}`, 'a'.repeat(1_000_000))
    const answer = await Bob.upload('profile/upload-pfp', form)
    assert.deepEqual(answer.errors, ['No file selected'])
    assert.ok(app.isRunning())
  } finally {
    await app.stop()
  }
})
