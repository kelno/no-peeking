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

test('a form left without what it needs is not sent, so the rest of it is not lost', async () => {
  const list = await open('wishlist/Alice', 'itemName.js')
  const adding = list.document.getElementById('addWishlistItem')
  list.type('addItemNote', 'The blue one')
  assert.equal(adding.checkValidity(), false)
  list.type('addItemUrlOrName', 'A kettle')
  assert.equal(adding.checkValidity(), true)

  const { id } = (await family.Alice.gifts('Alice'))[1]
  const edit = await open(`wishlist/Alice/note/${id}`, 'note.js')
  await edit.run()
  const editing = edit.document.getElementById('noteForm')
  edit.type('noteName', '')
  assert.equal(editing.checkValidity(), false)
  // A gift may go without a name when it has a link
  edit.type('noteUrl', 'https://shop.example/two')
  assert.equal(editing.checkValidity(), true)
})

test("after a drag, the arrows are those of each card's new place", async () => {
  const { window, document } = await open('wishlist/Alice')
  const list = document.querySelector('.wish-list')
  const arrows = () =>
    [...list.children].map((card) =>
      ['up', 'down'].filter((way) => {
        const form = card.querySelector(`form[action*="/move/${way}/"]`)
        return form && window.getComputedStyle(form).display !== 'none'
      }),
    )
  const expected = [['down'], ['up', 'down'], ['up']]
  assert.deepEqual(arrows(), expected)

  list.prepend(list.lastElementChild)
  assert.deepEqual(arrows(), expected)
})

test('a drag that could not be saved says so in plain words', async () => {
  const { window, run } = await open('wishlist/Alice', 'wishlist.js')
  let dropped
  window.Sortable = { create: (_list, options) => (dropped = options.onEnd) }
  const said = []
  window.alert = (message) => said.push(message)
  window.console.error = () => {}
  await run()
  const drag = () =>
    dropped({ oldIndex: 0, newIndex: 1, item: { dataset: {} } })

  const failed =
    "The new order couldn't be saved. Check your connection and try again."
  // The line is down, then a proxy answers its own page, then the app refuses
  window.fetch = () => Promise.reject(new TypeError('Failed to fetch'))
  await drag()
  window.fetch = async () => new Response('<h1>Bad gateway</h1>')
  await drag()
  window.fetch = async () => Response.json({ error: 'Invalid move' })
  await drag()
  assert.deepEqual(said, [failed, failed, 'Invalid move'])
})

test('the browser is asked not to put back what someone typed for the next person', async () => {
  const { document } = await open('wishlist/Alice')
  for (const id of ['addItemUrlOrName', 'addItemNote']) {
    assert.equal(
      document.getElementById(id).getAttribute('autocomplete'),
      'off',
    )
  }
})
