import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'

import { startFamily } from './support/app.js'
import { startShop } from './support/shop.js'

let family, shop
before(async () => {
  shop = await startShop()
  family = await startFamily(['Bob', 'Carol', 'Dave'])
})
after(async () => {
  await family?.app.stop()
  await shop.stop()
})

const names = (gifts) => gifts.map((gift) => gift.name)

test('gifts added to one list at the same moment are all kept', async () => {
  const { Alice, Bob, Carol, Dave } = family
  const added = ['One', 'Two', 'Three', 'Four']

  const answers = await Promise.all(
    [Alice, Bob, Carol, Dave].map((person, i) =>
      person.post('wishlist/Dave', { itemUrlOrName: added[i], suggest: '1' }),
    ),
  )

  assert.deepEqual(
    answers.flatMap((answer) => answer.errors),
    [],
  )
  const gifts = await Alice.gifts('Dave')
  assert.deepEqual(names(gifts).toSorted(), added.toSorted())
  assert.equal(new Set(gifts.map((gift) => gift.id)).size, added.length)
})

test('two people reserving different gifts of a list at once both get theirs', async () => {
  const { Alice, Bob, Carol } = family
  await Carol.post('wishlist/Carol', { itemUrlOrName: 'A hat' })
  await Carol.post('wishlist/Carol', { itemUrlOrName: 'A scarf' })
  const [hat, scarf] = await Alice.gifts('Carol')

  await Promise.all([
    Alice.post(`wishlist/Carol/pledge/${hat.id}`),
    Bob.post(`wishlist/Carol/pledge/${scarf.id}`),
  ])

  assert.deepEqual(
    (await Alice.gifts('Carol')).map((gift) => gift.reservedBy),
    ['you', 'Bob'],
  )
})

test('of two people reserving one gift at once, one gets it and the other is told it is taken', async () => {
  const { Alice, Bob, Carol } = family
  for (let round = 0; round < 10; round++) {
    await Bob.post('wishlist/Bob', { itemUrlOrName: `Gift ${round}` })
    const { id } = (await Alice.gifts('Bob')).at(-1)

    const answers = await Promise.all([
      Alice.post(`wishlist/Bob/pledge/${id}`),
      Carol.post(`wishlist/Bob/pledge/${id}`),
    ])

    assert.deepEqual(
      answers.flatMap((answer) => answer.errors),
      ['Item already reserved'],
    )
    const winner = answers.find((answer) => answer.successes.length)
    assert.equal(winner.gifts.at(-1).reservedBy, 'you')
  }
})

test('a gift whose link takes long to read is kept when the account changes meanwhile', async () => {
  const { Bob } = family
  const link = shop.page('A slow kettle', { delay: 1000 })

  const adding = Bob.post('wishlist/Bob', {
    itemUrlOrName: `Kettle ${link}`,
    note: 'The blue one',
  })
  await new Promise((resolve) => setTimeout(resolve, 300))
  await Bob.post('profile/info', { hatSize: '57' })

  assert.deepEqual((await adding).errors, [])
  assert.ok((await adding).text.includes('The blue one'))
  assert.ok((await adding).text.includes('57'))
})

test('a long description in French is kept whole', async () => {
  const { Alice } = family
  const note = 'é'.repeat(50_000)

  const answer = await Alice.post('wishlist/Alice', {
    itemUrlOrName: 'A book',
    note,
  })

  assert.deepEqual(answer.errors, [])
  assert.ok(answer.text.includes(note))
})

test('an edit cannot leave a gift with neither a name nor a link', async () => {
  const { Alice } = family
  await Alice.post('wishlist/Alice', { itemUrlOrName: 'A lamp' })
  const lamp = (await Alice.gifts('Alice')).at(-1)
  const edit = (fields) =>
    Alice.post(`wishlist/Alice/note/${lamp.id}`, {
      name: '',
      url: '',
      note: '',
      price: '',
      image: '',
      ...fields,
    })

  assert.deepEqual((await edit({ price: '5' })).errors, [
    'Item URL or Name is required',
  ])
  assert.equal((await Alice.gifts('Alice')).at(-1).name, 'A lamp')

  // A link that isn't a web address isn't made a link, but still names the gift
  await edit({ url: 'the shop on the corner' })
  assert.equal(
    (await Alice.gifts('Alice')).at(-1).name,
    'the shop on the corner',
  )
})

test('a note that cannot be formatted shows as it was typed, with the rest of the list', async () => {
  const { Alice, Bob } = family
  await Alice.post('admin-settings/options', {
    sessionMaxAgeDays: '7',
    markdownNotes: 'on',
  })
  await Alice.post('wishlist/Alice', {
    itemUrlOrName: 'Tea',
    note: '**green**',
  })
  await Alice.post('wishlist/Alice', {
    itemUrlOrName: 'Riddle',
    note: '>'.repeat(30_000),
  })

  const list = await Bob.get('wishlist/Alice')

  assert.deepEqual(list.errors, [])
  assert.ok(list.gifts.at(-2).html.includes('<strong>green</strong>'))
  assert.ok(list.gifts.at(-1).html.includes('&gt;'.repeat(30_000)))
})

test('a very long link with words after it keeps nobody waiting', async () => {
  const { Alice, Bob } = family
  const adding = Bob.post('wishlist/Bob', {
    itemUrlOrName: `https://shop.example/${'a'.repeat(150_000)} the red one`,
  })
  const started = Date.now()
  await new Promise((resolve) => setTimeout(resolve, 50))
  await Alice.get('wishlist')
  assert.ok(Date.now() - started < 5000)
  await adding
})
