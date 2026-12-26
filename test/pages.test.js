// The scripts and styles of the pages the app sends, in jsdom
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import { after, before, test } from 'node:test'

import { JSDOM } from 'jsdom'

import { startFamily } from './support/app.js'

let family
before(async () => {
  family = await startFamily([])
  for (const name of ['One', 'Two', 'Three']) {
    await family.Alice.post('wishlist/Alice', { itemUrlOrName: name })
  }
})
after(() => family?.app.stop())

// A page as one of its scripts finds it, with the site's own styles
async function open(address, script) {
  const { text } = await family.Alice.get(address)
  const { window } = new JSDOM(text, { runScripts: 'outside-only' })
  const { document } = window
  const style = document.createElement('style')
  style.textContent = await fs.readFile('src/static/css/main.css', 'utf8')
  document.head.append(style)
  window.matchMedia = () => ({ matches: false })
  return {
    window,
    document,
    run: async () =>
      window.eval(await fs.readFile(`src/static/js/${script}`, 'utf8')),
    type(id, value) {
      const field = document.getElementById(id)
      field.value = value
      field.dispatchEvent(new window.Event('input', { bubbles: true }))
    },
  }
}

test('"Fill from link" waits until what was typed is saved', async () => {
  const [{ id }] = await family.Alice.gifts('Alice')
  const address = `wishlist/Alice/note/${id}`
  await family.Alice.post(address, {
    name: 'One',
    url: 'https://shop.example/one',
    note: 'Blue\r\nor green',
    price: '',
    image: '',
  })
  const { document, run, type } = await open(address, 'note.js')
  await run()
  const button = document.getElementById('noteRefresh')
  const help = document.getElementById('noteRefreshHelp')
  assert.equal(button.disabled, false)

  type('noteNote', 'Blue, size 40')
  assert.equal(button.disabled, true)
  assert.match(help.textContent, /^Save your changes first/)

  type('noteNote', 'Blue\nor green')
  assert.equal(button.disabled, false)
  assert.match(help.textContent, /^Takes the name/)
})
