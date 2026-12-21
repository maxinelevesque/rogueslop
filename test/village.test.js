import test from 'node:test'
import assert from 'node:assert/strict'
import { newCampaign, townAction, act } from '../src/game.js'
import { nearby, street, village, walk, route } from '../src/village.js'
import { roads } from '../src/roads.js'

test('every street and alley reaches all residents and both gates without crossing a building', () => {
  for (let site = 0; site < roads.length; site++) {
    const plan = village(site)
    for (const key of Object.keys(plan.tiles)) {
      const [x, z] = key.split(',').map(Number)
      if (plan.stops.some((o) => o.x === x && o.z === z)) continue
      for (let i = 0; i < plan.stops.length; i++) {
        const p = { x, z, dir: (i + site) % 4 }
        for (const step of route(plan, p, i)) assert.ok(walk(plan, p, step).moved)
        assert.equal(nearby(plan, p), i)
        assert.equal(walk(plan, p, 'forward').action, plan.stops[i].action)
      }
    }
  }
})
test('walking around town is free and cannot move the dungeon hero, even after a round trip', () => {
  const g = newCampaign(80),
    plan = village(0),
    p = street(g)
  for (const action of ['forward', 'forward', 'left']) walk(plan, p, action)
  assert.equal(walk(plan, p, 'forward').action, 'talk-0')
  assert.deepEqual([g.x, g.z, g.dir, g.turn, g.food], [0, 0, 0, 0, 120])
  assert.ok(townAction(g, 'enter', 1))
  act(g, 'right')
  act(g, 'lift')
  assert.ok(g.inTown)
  assert.deepEqual(street(JSON.parse(JSON.stringify(g))), { x: 0, z: 1, dir: 3 })
  assert.deepEqual([g.x, g.z, g.dir], [0, 0, 1])
  const corner = { x: 2, z: 0, dir: 1 }
  assert.ok(walk(plan, corner, 'forward').blocked)
  assert.equal(corner.x, 2)
})
