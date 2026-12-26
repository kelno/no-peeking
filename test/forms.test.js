import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import { test } from 'node:test'

import { JSDOM } from 'jsdom'

const script = await fs.readFile('src/static/js/forms.js', 'utf8')

// A page with one form and the site's script, and what gets sent from it
function open(form) {
  const { window } = new JSDOM(`<body data-viewer="Bob">${form}</body>`, {
    runScripts: 'outside-only',
  })
  const sent = []
  window.eval(script)
  window.addEventListener('submit', (event) => {
    if (!event.defaultPrevented) sent.push(event.target)
    event.preventDefault() // jsdom has nowhere to go
  })
  return { window, sent, button: window.document.querySelector('button') }
}

test('a double tap sends a form once, and the button shows it is on its way', () => {
  const { sent, button } = open(
    '<form method="post"><button>Add</button></form>',
  )
  button.click()
  button.click()
  assert.equal(sent.length, 1)
  assert.ok(button.classList.contains('is-loading'))
})

test('a form that asks first is sent only on a yes, and asks again after a no', () => {
  const { window, sent, button } = open(
    '<form method="post" data-confirm="Delete it?"><button>Delete</button></form>',
  )
  const asked = []
  let answer = false
  window.confirm = (question) => {
    asked.push(question)
    return answer
  }
  button.click()
  assert.equal(sent.length, 0)
  answer = true
  button.click()
  assert.equal(sent.length, 1)
  assert.deepEqual(asked, ['Delete it?', 'Delete it?'])
})

test('a form says whose page it was sent from', () => {
  const { window } = open('<form method="post"><button>Add</button></form>')
  const sent = new window.FormData()
  // jsdom doesn't fire this event itself, which browsers do for every form they send
  const event = new window.Event('formdata', { bubbles: true })
  event.formData = sent
  window.document.querySelector('form').dispatchEvent(event)
  assert.equal(sent.get('viewer'), 'Bob')
})

test('a form whose answer never came can be sent again, its text still there', () => {
  const later = []
  const { window, sent, button } = open(
    '<form method="post"><button>Add</button></form>',
  )
  window.setTimeout = (then) => later.push(then)
  button.click()
  later.forEach((then) => then())
  // Bulma lets nobody press a button that is loading
  assert.ok(!button.classList.contains('is-loading'))
  button.click()
  assert.equal(sent.length, 2)
})
