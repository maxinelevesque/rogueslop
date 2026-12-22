import test from 'node:test'
import assert from 'node:assert/strict'
import { newCampaign, townAction, act } from '../src/game.js'
import { glory, wonders } from '../src/marvels.js'
test('all five wonders offer finite, persistent decisions', () => {
  for (let i = 0; i < wonders.length; i++) {
    const g = newCampaign(202)
    townAction(g, 'enter', 1)
    g.units = []
    const room = g.rooms.find((r) => r.wonder != null)
    assert.ok(room)
    room.wonder = i
    g.x = room.x
    g.z = room.z
    act(g, 'marvel')
    assert.ok(room.claimed)
    assert.equal(g.turn, 1)
    g.x = room.x
    g.z = room.z
    act(g, 'marvel')
    assert.equal(g.turn, 1)
  }
})
test('apotheosis depends on achievements and stays within the gauge', () => {
  const g = newCampaign(731)
  assert.equal(glory(g), 0)
  for (const t of g.road.towns) {
    t.secured = true
    t.seals = 17
  }
  g.artifacts = [0, 1, 2, 3, 4]
  g.pact = 0
  g.paths = { mystic: 1 }
  assert.equal(glory(g), 100)
})
