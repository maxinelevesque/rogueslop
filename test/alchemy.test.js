import test from 'node:test'
import assert from 'node:assert/strict'
import { newCampaign, townAction, act } from '../src/game.js'
import { lay, material, ground } from '../src/alchemy.js'
import { storeFloor, restoreFloor } from '../src/roads.js'
function room() {
  const g = newCampaign(318)
  townAction(g, 'enter', 1)
  g.units = []
  g.loot = []
  g.traps = []
  g.rooms[0].ground = {}
  g.oil = 2
  return g
}
test('oil connects to caps, ignites once and burns out on spent turns including after restore', () => {
  const g = room()
  act(g, 'spark')
  assert.equal(g.turn, 0)
  act(g, 'pour')
  assert.equal(g.oil, 1)
  lay(g, { x: 0, z: -3 }, 'spore')
  act(g, 'spark')
  assert.equal(material(g, { x: 0, z: -3 }), 'fire')
  act(g, 'right')
  storeFloor(g)
  const saved = JSON.parse(JSON.stringify(g))
  restoreFloor(saved, 1)
  assert.deepEqual(ground(g), ground(saved))
  for (let i = 0; i < 3; i++) act(saved, 'wait')
  assert.deepEqual(ground(saved), {})
})
test('ice can be made without a target and slides stop before occupied tiles', () => {
  const g = room()
  lay(g, { x: 0, z: -1 }, 'water')
  lay(g, { x: 0, z: -2 }, 'water')
  act(g, 'frost')
  act(g, 'forward')
  assert.equal(g.z, -2)
  assert.equal(material(g, g), 'ice')
  for (let i = 0; i < 5; i++) act(g, 'wait')
  assert.equal(material(g, g), 'water')
})
test('a marked shot provokes a retaliating monster and a spatial exchange respects snares', () => {
  const g = room(),
    a = { uid: 31, type: 'seer', x: 0, z: -2, hp: 30, max: 30, awake: true, mark: { x: 0, z: -1 } },
    b = { uid: 32, type: 'orc', x: 0, z: -1, hp: 40, max: 40, awake: true }
  g.units = [a, b]
  act(g, 'wait')
  assert.equal(b.grudge, 31)
  assert.ok(a.hp < 30)
  g.snare = 1
  act(g, 'exchange')
  assert.equal(g.turn, 1)
  g.snare = 0
  act(g, 'exchange')
  assert.equal(g.z, -1)
})
test('a lightning wand conducts across a flood beyond its normal chain radius', () => {
  const g = room()
  for (let x = -2; x <= 2; x++) lay(g, { x, z: -1 }, 'water')
  const a = { uid: 31, type: 'slime', x: -2, z: -1, hp: 40, max: 40, awake: true },
    b = { ...a, x: 2, uid: 32 }
  g.units = [a, b]
  g.journal.copper = { effect: 'lightning', count: 1, charges: [2] }
  act(g, 'zap-copper', a.uid)
  assert.equal(b.hp, 31)
})
