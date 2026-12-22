import test from 'node:test'
import assert from 'node:assert/strict'
import { newCampaign, townAction, act } from '../src/game.js'
import { award, manage, stats, describe } from '../src/equipment.js'
import { bid, lot, hatch, cutStone, legendOf } from '../src/legends.js'
import { foodRate, wearing } from '../src/survival.js'
function wear(g, n) {
  const i = lot(g, n, award, () => 0.61)
  manage(g, 'equip', i.id)
  return i
}
test('a lot is finite and a counterfeit never triggers the mortgage', () => {
  const g = newCampaign(314)
  g.shards = 7
  assert.ok(bid(g, 3, award, () => 0.13))
  assert.ok(!bid(g, 4, award, () => 0.9))
  const item = g.gear.at(-1)
  manage(g, 'appraise', item.id)
  assert.match(describe(item).name, /Counterfeit/)
  manage(g, 'equip', item.id)
  assert.equal(g.gold, 12)
})
test('the third ring costs hunger and cannot be orphaned', () => {
  const g = newCampaign(47),
    i = wear(g, 7),
    base = foodRate(g)
  manage(g, 'third', 2)
  assert.ok(wearing(g, g.gear[1]))
  assert.equal(foodRate(g), base + 15)
  manage(g, 'equip', i.id)
  assert.ok(legendOf(g, 7))
  manage(g, 'equip', 2)
  manage(g, 'equip', i.id)
  assert.ok(!legendOf(g, 7))
})
test('sockets resonate across reload and bound gear matures', () => {
  const g = newCampaign(87)
  g.shards = 4
  const i = g.gear[0],
    s = stats(g)
  cutStone(g, i, 0)
  cutStone(g, i, 1)
  cutStone(g, i, 2)
  assert.equal(g.shards, 2)
  assert.equal(stats(JSON.parse(JSON.stringify(g))).leech, s.leech + 1)
  i.seal = 'cursed'
  i.age = 39
  g.units = []
  townAction(g, 'enter', 1)
  act(g, 'wait')
  assert.equal(stats(g).power, s.power + 3)
})
test('mortgages pay once, eggs hatch once and boots reverse only the last step', () => {
  const g = newCampaign(74),
    mortgage = wear(g, 3)
  manage(g, 'equip', mortgage.id)
  manage(g, 'equip', mortgage.id)
  assert.equal(g.gold, 10030)
  wear(g, 6)
  for (let i = 0; i < 9; i++) assert.ok(!hatch(g))
  assert.ok(hatch(g))
  assert.ok(!hatch(g))
  wear(g, 5)
  townAction(g, 'enter', 1)
  g.units = []
  act(g, 'forward')
  act(g, 'rewind')
  assert.equal(g.z, 0)
  assert.equal(g.turn, 1)
  act(g, 'forward')
  act(g, 'rewind')
  assert.equal(g.z, -1)
  g.turn = 79
  act(g, 'wait')
  assert.ok(g.units.some((u) => u.collector))
})
