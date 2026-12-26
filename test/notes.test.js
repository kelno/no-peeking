import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'

import { startFamily } from './support/app.js'

let family
before(async () => {
  family = await startFamily()
  await family.Alice.post('admin-settings/options', {
    sessionMaxAgeDays: '7',
    markdownNotes: 'on',
  })
})
after(() => family.app.stop())

async function formatted(note) {
  await family.Bob.post('wishlist/Bob', { itemUrlOrName: 'A kite', note })
  const { html } = (await family.Alice.gifts('Bob')).at(-1)
  return html.match(/<(div|p) class="wish-note ugc">([\s\S]*?)<\/\1>/)[2]
}

test("a note's formatting shows", async () => {
  const html = await formatted(
    '**bold**, [a link](https://shop.example/)\n\n- one\n- two',
  )
  assert.match(html, /<strong>bold<\/strong>/)
  assert.match(html, /<a href="https:\/\/shop.example\/">a link<\/a>/)
  assert.match(html, /<li>one<\/li>/)
})

test('a note holds nothing that could tell its owner about reservations, or act for whoever reads it', async () => {
  // A style that loads an address only on a reserved card tells the note's author it's reserved, and a form posts as
  // whoever presses its button
  const html = await formatted(
    `x <style>.is-reserved{background:url(https://bob.example/)}</style>
<p class="is-reserved" id="main" style="background:url(https://bob.example/)">y</p>
<form action="/gifts/admin-settings/edit/promote/Bob" method="post"><button>Got it</button><input name="a"></form>`,
  )
  assert.doesNotMatch(html, /<(style|form|button|input)|style=|class=|id=/)
})

test('a note that takes long to format does not hold up the site', async () => {
  const started = Date.now()
  await formatted('_a_'.repeat(20_000))
  assert.ok(Date.now() - started < 3000, `took ${Date.now() - started} ms`)
})

test('a checklist says what is ticked', async () => {
  const html = await formatted('- [x] small set\n- [ ] big set')
  assert.match(html, /<li>☑ small set<\/li>\s*<li>☐ big set<\/li>/)
})
