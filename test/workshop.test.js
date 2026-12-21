import test from 'node:test'
import assert from 'node:assert/strict'
import { newCampaign, act, townAction } from '../src/game.js'
import { registerFloor } from '../src/campaign.js'
import { arrowDamage } from '../src/projectiles.js'
import { stats, manage } from '../src/equipment.js'
import { trueSight, foodRate } from '../src/survival.js'
import { craft, specialise, recipes, artifacts } from '../src/workshop.js'

test('Ranger starts supplied and hits harder with arrows, Oracle sees through disguises', () => {
  const ranger = newCampaign(87, { role: 'Ranger' })
  assert.equal(ranger.arrows, 16)
  townAction(ranger, 'enter', 1)
  const u = ranger.units[0]
  u.hp = u.max = 60
  ranger.units = [u]
  const power = stats(ranger).power
  act(ranger, 'shoot', u.uid)
  assert.equal(u.hp, 60 - 10 - Math.floor(power / 2))
  assert.equal(ranger.arrows, 15)
  const oracle = newCampaign(87, { role: 'Oracle' })
  assert.ok(trueSight(oracle))
  assert.equal(stats(oracle).siphon, 1)
})
test('Ranger fletches only on new descents and bow damage scales with experience', () => {
  const g = newCampaign(87, { role: 'Ranger' })
  const opening = arrowDamage(g)
  g.level = 7
  assert.equal(arrowDamage(g), opening + 4)
  g.floor = 2
  registerFloor(g)
  assert.equal(g.arrows, 18)
  registerFloor(g)
  g.floor = 1
  registerFloor(g)
  assert.equal(g.arrows, 18)
})
test('a talent branch requires mastery and cannot be taken twice', () => {
  const g = newCampaign(64)
  g.level = 4
  assert.ok(!specialise(g, 'warden.0'))
  for (let n = 0; n < 3; n++) manage(g, 'learn', 'warden')
  const hp = stats(g).maxHp
  assert.ok(specialise(g, 'warden.0'))
  assert.ok(!specialise(g, 'warden.1'))
  assert.equal(stats(JSON.parse(JSON.stringify(g))).maxHp, hp + 9)
})
test('shard recipes, unique regional artifacts, switching and oaths enforce costs', () => {
  const g = newCampaign(68)
  assert.ok(!craft(g, 'mix', 0))
  assert.ok(!craft(g, 'attune', 0))
  g.gold = 400
  g.shards = 70
  const base = stats(g),
    rate = foodRate(g)
  for (const [n, [, , , cost, gold, key, amount]] of recipes.entries()) {
    const store = key in g.supplies ? g.supplies : g
    const old = store[key],
      paid = g.gold,
      shards = g.shards
    assert.ok(craft(g, 'mix', n))
    assert.equal(store[key], old + amount)
    assert.equal(g.gold, paid - gold)
    assert.equal(g.shards, shards - cost)
  }
  assert.ok(!craft(g, 'attune', 1))
  for (let i = 0; i < artifacts.length; i++) {
    g.road.site = i
    assert.ok(craft(g, 'attune', i))
    assert.equal(g.artifact, i)
  }
  assert.equal(foodRate(g), rate + 35)
  const balance = g.gold
  craft(g, 'attune', 0)
  assert.equal(g.gold, balance)
  assert.equal(stats(g).magic, base.magic)
  assert.equal(stats(g).thorns, base.thorns + 3)
  craft(g, 'attune', 0)
  assert.deepEqual(stats(g), base)
  assert.ok(craft(g, 'oath', 1))
  assert.ok(!craft(g, 'oath', 2))
  assert.equal(foodRate(g), rate + 50)
  assert.equal(stats(g).magic, base.magic + 4)
  g.inTown = false
  assert.ok(!craft(g, 'mix', 0))
})
