import test from 'node:test'
import assert from 'node:assert/strict'
import { newCampaign, continueCampaign, act, monsters, townAction } from '../src/game.js'
import { dungeonFloor } from '../src/campaign.js'
import { roads, storeFloor, restoreFloor } from '../src/roads.js'
import { landmarks, active, destination } from '../src/regions.js'
import { inBlast } from '../src/bestiary.js'
import { pattern } from '../src/guardians.js'

function floor(site, n = 1, seed = 32) {
  const g = newCampaign(seed)
  g.road.site = site
  g.inTown = false
  g.floor = n
  Object.assign(g, dungeonFloor(g, monsters))
  return g
}
test('regional landmarks occupy distinct, reachable tiles away from treasure and traps', () => {
  for (const [i, r] of roads.entries())
    for (let seed = 1; seed <= 12; seed++) {
      const g = floor(i, (seed % r.depth) + 1, seed)
      const seen = new Set(['0,0'])
      for (const key of seen) {
        const [x, z] = key.split(',').map(Number)
        for (const k of [
          [x + 1, z],
          [x - 1, z],
          [x, z + 1],
          [x, z - 1],
        ].map((a) => a.join(',')))
          if (g.tiles[k]) seen.add(k)
      }
      assert.equal(seen.size, Object.keys(g.tiles).length)
      const cells = landmarks(g)
      assert.ok(cells.length >= 3)
      for (const p of cells) {
        assert.ok(seen.has([p.x, p.z].join(',')))
        assert.equal(p.site, i)
        assert.ok(![...g.units, ...g.traps, ...g.loot, ...p.danger].some((q) => p.x === q.x && p.z === q.z))
      }
    }
})
test('legacy floors gain seals once without moving the player or regenerating rewards', () => {
  const g = newCampaign(163)
  townAction(g, 'enter', 1)
  const old = landmarks(g)[0]
  for (const r of g.rooms) delete r.landmark
  g.x = old.x
  g.z = old.z
  g.loot = []
  g.units = []
  const saved = JSON.parse(JSON.stringify(g))
  const h = continueCampaign(saved)
  assert.deepEqual(h.tiles, g.tiles)
  assert.deepEqual(h.loot, [])
  assert.deepEqual([h.x, h.z], [old.x, old.z])
  assert.equal(landmarks(h).length, 4)
  for (const p of landmarks(h)) assert.ok(![p, ...p.danger].some((q) => q.x === h.x && q.z === h.z))
  const seal = landmarks(h)[0]
  h.x = seal.x
  h.z = seal.z
  act(h, 'invoke')
  const again = continueCampaign(JSON.parse(JSON.stringify(h)))
  assert.equal(again.shards, 1)
  assert.deepEqual(landmarks(again), landmarks(h))
  act(again, 'invoke')
  assert.equal(again.shards, 1)
})
test('seals are finite and survive a lift, save and floor restoration', () => {
  for (let i = 0; i < 5; i++) {
    const g = floor(i)
    g.units = []
    const p = landmarks(g)[0]
    g.x = p.x
    g.z = p.z
    const exit = destination(g, p)
    act(g, 'invoke')
    assert.equal(g.shards, 1)
    if (i === 4) assert.deepEqual([g.x, g.z], [exit.x, exit.z])
    else assert.equal(p.used, true)
    if (!i) assert.equal(g.barrier, 6)
    if (i === 3) assert.equal(g.sight, 20)
    storeFloor(g)
    const restored = JSON.parse(JSON.stringify(g))
    restoreFloor(restored, 1)
    assert.ok(landmarks(restored)[0].harvested)
    assert.equal(restored.shards, 1)
  }
})
test('the grate clock ignores free rotation and can be disabled', () => {
  const g = floor(1)
  g.units = []
  const p = landmarks(g)[0]
  Object.assign(g, p.danger[0])
  while (!active(g, p, g.floorTurns + 1)) g.floorTurns++
  const hp = g.hp
  act(g, 'left')
  assert.equal(g.hp, hp)
  act(g, 'wait')
  assert.equal(g.hp, hp - 4)
  Object.assign(g, { x: p.x, z: p.z })
  act(g, 'invoke')
  Object.assign(g, p.danger[0])
  for (let i = 0; i < 3; i++) act(g, 'wait')
  assert.equal(g.hp, hp - 1) // three safe rests
})
test('each guardian telegraphs a dodgeable attack, changes phase and can be interrupted', () => {
  for (const [i, r] of roads.entries()) {
    const g = floor(i, r.depth)
    const u = g.units.find((q) => q.boss)
    Object.assign(u, { x: 0, z: -2, awake: true })
    g.units = [u]
    const hp = g.hp
    act(g, 'wait')
    assert.ok(inBlast(u.mark, g), r.guardian)
    const first = u.mark.rite
    assert.equal(g.hp, hp)
    assert.ok(!townAction(g, 'travel', 0))
    const next = JSON.parse(JSON.stringify(g))
    act(next, 'wait')
    assert.ok(next.hp < hp)
    u.hp = Math.floor(u.max / 2)
    const last = pattern(g, u)
    assert.notEqual(first, last.rite)
    assert.ok(
      [
        { x: -1, z: 0 },
        { x: 1, z: 0 },
        { x: 0, z: -1 },
        { x: 0, z: 1 },
      ].some((p) => !inBlast(last, p)),
    )
    u.frozen = 1
    act(g, 'wait')
    assert.ok(!u.mark)
    assert.equal(g.hp, hp)
    act(g, 'wait')
    assert.ok(u.risen && u.mark.second)
  }
})
