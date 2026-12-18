import test from 'node:test'
import assert from 'node:assert/strict'
import { act, dirs, monsters, newGame, floors } from '../src/game.js'
import { generate, id } from '../src/generate.js'
import { fitMap } from '../src/map.js'

function flood(tiles, avoid) {
  const reached = new Set(['0,0']),
    queue = [[0, 0]]
  for (const [x, z] of queue)
    for (const [dx, dz] of dirs) {
      const k = id(x + dx, z + dz)
      if (tiles[k] && !reached.has(k) && !avoid.has(k)) {
        reached.add(k)
        queue.push([x + dx, z + dz])
      }
    }
  return reached
}

test('2,500 floors are connected, have safe routes, fit on the map, and have distinct spawns', () => {
  const kinds = new Set(),
    shapes = new Set(),
    sizes = new Set()
  for (let floor = 1; floor <= floors.length; floor++)
    for (let seed = 0; seed < 500; seed++) {
      const last = floor === floors.length
      const { tiles, rooms, units, loot, traps } = generate(seed, floor, last, monsters)
      const all = flood(tiles, new Set())
      assert.equal(all.size, Object.keys(tiles).length)
      const occupied = new Set(['0,0', '0,-4'])
      for (const p of [...units, ...loot, ...traps]) {
        const tile = id(p.x, p.z)
        assert.ok(tiles[tile])
        assert.ok(!occupied.has(tile), 'duplicate on floor ' + floor + ' seed ' + seed + ' at ' + tile)
        occupied.add(tile)
      }
      assert.equal(loot.filter((p) => p.type === 'key').length, Number(!last))
      assert.equal(units.filter((p) => p.boss).length, Number(last))
      const safe = flood(tiles, new Set(traps.map((p) => id(p.x, p.z))))
      for (const p of [...rooms, ...units.filter((p) => p.boss), { x: 0, z: -4 }]) {
        assert.ok(safe.has(id(p.x, p.z)), 'No safe path on seed ' + seed + ' to ' + p.kind)
      }
      const points = Object.keys(tiles).map((k) => k.split(',').map(Number))
      const { x, y, scale } = fitMap(points, 650, 494)
      for (const [a, b] of points) {
        assert.ok(x + a * scale >= scale && x + a * scale <= 650 - scale)
        assert.ok(y + b * scale >= scale && y + b * scale <= 494 - scale)
      }
      sizes.add(rooms.length)
      for (const r of rooms) {
        kinds.add(r.kind)
        shapes.add(r.shape)
      }
    }
  assert.equal(kinds.size, 9)
  assert.equal(shapes.size, 4)
  assert.ok(sizes.size >= 3)
})
test('floor layout is stable across saves and varies by seed and depth', () => {
  const sample = generate(567, 2, false, monsters)
  assert.deepEqual(sample, generate(567, 2, false, monsters))
  assert.notDeepEqual(sample.tiles, generate(568, 2, false, monsters).tiles)
  assert.notDeepEqual(sample.tiles, generate(567, 3, false, monsters).tiles)
})
test('blood runes expire on contact, kill pursuing foes and grant experience', () => {
  const g = newGame(9)
  g.units = g.units.filter((u) => u.x === 0 && u.z === -2)
  g.traps = [{ x: 0, z: -1 }]
  act(g, 'wait')
  assert.equal(g.kills, 1)
  assert.equal(g.traps.length, 0)
  assert.equal(g.xp, 4)
  act(g, 'forward')
  assert.equal(g.hp, 30)
  g.traps = [{ x: 0, z: -2 }]
  act(g, 'forward')
  assert.equal(g.hp, 26)
  act(g, 'back')
  act(g, 'forward')
  assert.equal(g.hp, 26)
  g.hp = 3
  g.traps = [{ x: 0, z: -3 }]
  act(g, 'forward')
  assert.equal(g.status, 'dead')
})
test('forge, archive, cache and spring rewards are single-use and survive a save', () => {
  const g = newGame(9)
  g.units = []
  g.hp = 9
  g.mp = 0
  g.loot = ['sword', 'scroll', 'coin', 'spring'].map((type, i) => ({ type, x: 0, z: -1 - i }))
  for (let i = 0; i < 4; i++) act(g, 'forward')
  assert.deepEqual([g.power, g.magic, g.gold, g.maxMp, g.mp, g.hp], [7, 10, 15, 14, 14, 21])
  const saved = JSON.parse(JSON.stringify(g))
  for (let i = 0; i < 4; i++) act(saved, 'back')
  assert.equal(saved.loot.length, 0)
  assert.equal(saved.gold, 15)
})
test('old saves without room metadata, traps or visited cells remain playable', () => {
  const g = newGame(54)
  delete g.traps
  delete g.visited
  for (const r of g.rooms) delete r.kind
  g.units = []
  act(g, 'forward')
  assert.equal(g.z, -1)
  g.key = true
  g.z = -3
  act(g, 'forward')
  assert.equal(g.floor, 2)
  assert.ok(g.traps.length)
  assert.ok(g.rooms[0].kind)
})
