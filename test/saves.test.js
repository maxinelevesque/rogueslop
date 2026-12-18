import test from 'node:test'
import assert from 'node:assert/strict'
import { saveBook, adventurer, classes } from '../src/saves.js'
import { act, newGame, choose } from '../src/game.js'

function memory(data = {}) {
  return {
    get: (key) => structuredClone(data[key]),
    set(key, value) {
      data[key] = structuredClone(value)
      return true
    },
  }
}
test('a legacy save becomes slot one with its stats, items and location intact', () => {
  const run = newGame(11)
  delete run.hero
  act(run, 'forward')
  run.power = 16
  const store = memory({ run })
  const book = saveBook(store)
  assert.equal(book.latest(), 0)
  assert.deepEqual(book.load(0), { ...run, hero: adventurer() })
  book.save(1, newGame(36))
  assert.deepEqual(saveBook(store).load(0), book.load(0))
})
test('slots stay independent, including after closing the tab or ending a run', () => {
  const store = memory()
  let book = saveBook(store)
  assert.equal(book.latest(), -1)
  for (let i = 0; i < 3; i++) {
    const run = newGame(13 + i, { role: classes[i].name, name: 'Bram ' + i, dye: i + 1 })
    assert.equal(run.maxMp, classes[i].mp)
    assert.equal(run.maxHp, classes[i].hp)
    assert.equal(run.magic, classes[i].magic)
    assert.equal(run.power, classes[i].power)
    run.xp = run.next
    act(run, 'wait')
    book.save(i, run)
    choose(run, 1)
    assert.equal(book.load(i).status, 'level')
  }
  book = saveBook(store)
  for (let i = 0; i < 3; i++) {
    const g = book.load(i)
    assert.equal(g.hero.role, classes[i].name)
    assert.equal(g.hero.name, 'Bram ' + i)
    assert.equal(g.hero.dye, i + 1)
    choose(g, 2)
    g.hp = 1
    act(g, 'wait')
    assert.equal(g.status, 'dead')
    book.save(i, g)
    assert.notEqual(book.latest(), i)
  }
  assert.equal(book.latest(), -1)
})
test('a failed write is reported and never changes the stored save', () => {
  const store = memory()
  const book = saveBook(store)
  book.save(0, newGame(784))
  store.set = () => false
  assert.equal(book.save(0, newGame(999)), false)
  assert.equal(book.load(0).seed, 999)
  assert.equal(saveBook(store).load(0).seed, 784)
})

test('a custom hero and gear survive all five floors and save reloads', () => {
  const s = memory()
  const hero = { role: 'Arcanist', name: 'Lumen', dye: 2 }
  let g = newGame(27, hero)
  g.magic += 3
  for (let i = 1; i <= 5; i++) {
    const book = saveBook(s)
    book.save(2, g)
    const reloaded = saveBook(s)
    assert.equal(reloaded.latest(), 2)
    g = reloaded.load(2)
    assert.deepEqual(g.hero, hero)
    assert.equal(g.floor, i)
    assert.equal(g.magic, 15)
    assert.equal(g.maxMp, 18)
    if (i < 5) {
      g.units = []
      g.z = -3
      g.key = true
      assert.equal(act(g, 'forward')[0].kind, 'descend')
    }
  }
})
