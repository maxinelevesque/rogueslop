import test from 'node:test'
import assert from 'node:assert/strict'
import { newGame, act, choose } from '../src/game.js'
import { saveBook } from '../src/saves.js'
import { award, lootDice, describe, slots, houses, stats, manage, swap, price, points } from '../src/equipment.js'

function grant(g, slot, house, minTier = 0) {
  return award(g, () => 0, { slot, house, minTier })
}

test('each class starts with a personal weapon, two ring choices and a reachable set bonus', () => {
  for (const role of ['Knight', 'Arcanist', 'Reaver']) {
    const g = newGame(234, { role })
    const [weapon, ring, other] = g.gear
    assert.equal(weapon.heirloom, role)
    const before = stats(g)
    const preview = stats(g, swap(g, ring))
    assert.equal(preview.pieces[weapon.house], 2)
    manage(g, 'equip', ring.id)
    assert.deepEqual(stats(g), preview)
    manage(g, 'equip', other.id)
    assert.equal(stats(g).pieces[weapon.house], 1)
    manage(g, 'equip', other.id)
    assert.deepEqual(stats(g), before)
    assert.equal(g.turn, 0)
  }
})

test('all 18 set pieces roll distinct affixes and reproduce at the same source', () => {
  const g = newGame(93)
  for (const slot of Object.keys(slots)) {
    for (const house of Object.keys(houses)) {
      const opts = { slot, house, minTier: 3 }
      const first = award(g, lootDice(g, 3, -7, 55), opts)
      const second = award(g, lootDice(g, 3, -7, 55), opts)
      assert.deepEqual(describe(first), describe(second))
      assert.equal(Object.keys(describe(first).stats).length, 4)
      assert.notEqual(first.id, second.id)
    }
  }
})

test('set breakpoints, upgrades and max pools never heal by repeatedly swapping', () => {
  const g = newGame(8)
  const gear = ['ring', 'armor', 'boots'].map((slot) => grant(g, slot, 'thorn'))
  for (const item of gear) manage(g, 'equip', item.id)
  assert.equal(stats(g).thorns, 3)
  assert.equal(stats(g).armor, 32)
  assert.equal(stats(g).maxHp, 35)
  assert.equal(g.hp, 30)
  g.hp = 35
  for (const item of gear) manage(g, 'equip', item.id)
  assert.equal(g.hp, 30)
  const helm = grant(g, 'helm', 'moon')
  manage(g, 'equip', helm.id)
  g.mp = 16
  manage(g, 'equip', helm.id)
  manage(g, 'equip', helm.id)
  assert.equal(g.mp, 12)
  assert.equal(g.maxMp, 12)
})

test('forging pays the exact cost once per rank, locked and worn gear cannot be sold', () => {
  const g = newGame(9)
  const ring = grant(g, 'ring', 'ember')
  manage(g, 'equip', ring.id)
  assert.equal(manage(g, 'sell', ring.id), undefined)
  assert.equal(manage(g, 'forge', ring.id), undefined)
  g.gold = 100
  for (let i = 0; i < 3; i++) manage(g, 'forge', ring.id)
  assert.equal(ring.rank, 2)
  assert.equal(stats(g).power, g.power + 3)
  assert.equal(g.gold, 40)
  manage(g, 'pin', ring.id)
  manage(g, 'equip', ring.id)
  assert.equal(manage(g, 'sell', ring.id), undefined)
  manage(g, 'pin', ring.id)
  manage(g, 'sell', ring.id)
  manage(g, 'sell', ring.id)
  assert.equal(g.gold, 40 + price(ring))
  assert.ok(!g.gear.includes(ring))
})

test('old runs gain gear and unspent points, reloads retain equipment once and preserve permanent gains', () => {
  let saved = newGame(7)
  for (const key of ['gear', 'worn', 'talents', 'supplies', 'barrier', 'nextItem']) delete saved[key]
  Object.assign(saved, { power: 14, level: 4, gold: 50 })
  const store = {
    get: (key) => key === 'slots' ? [structuredClone(saved)] : null,
    set: (_, slots) => { saved = structuredClone(slots[0]); return true },
  }
  const book = saveBook(store)
  const g = book.load(0)
  assert.equal(points(g), 3)
  for (let i = 0; i < 4; i++) manage(g, 'learn', 'duelist')
  assert.equal(points(g), 0)
  assert.equal(stats(g).power, 16)
  const item = grant(g, 'weapon', 'ember')
  manage(g, 'equip', item.id)
  manage(g, 'forge', item.id)
  g.units = []
  g.key = true
  g.z = -3
  act(g, 'forward')
  book.save(0, g)
  const next = saveBook(store).load(0)
  assert.equal(next.floor, 2)
  assert.equal(stats(next).power, 19)
  assert.equal(next.gear.length, 4)
  assert.equal(next.power, 14)
  assert.equal(next.gold, 30)
  next.xp = next.next
  act(next, 'wait')
  assert.equal(manage(next, 'equip', item.id), undefined)
  choose(next, 0)
  assert.equal(points(next), 1)
  assert.equal(stats(next).power, 21)
})
