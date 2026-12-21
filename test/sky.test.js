import assert from 'node:assert/strict'
import test from 'node:test'
import { clock, musicState, panOf, forecast } from '../src/sky.js'
import { newCampaign, townAction } from '../src/game.js'
import { purchase } from '../src/campaign.js'
import { theme } from '../src/roads.js'
test('the sky follows the saved clock and sleeping advances half a day without consuming turns', () => {
  const g = newCampaign(64)
  assert.equal(clock(g), 0)
  g.hp--
  purchase(g, 'rest')
  assert.equal(clock(g), 2)
  assert.equal(g.turn, 0)
  assert.equal(forecast(g), 'Dawn · Fireflies')
  g.road.site = 1
  g.floor = 8
  assert.equal(theme(g), 2)
  assert.equal(forecast(JSON.parse(JSON.stringify(g))), 'Dawn · Ashfall')
})
test('music follows travel and combat, and stereo cues turn with the player', () => {
  const g = newCampaign(2)
  assert.equal(musicState(g).intensity, 0)
  townAction(g, 'enter', 1)
  assert.equal(musicState(g).intensity, 1)
  const u = g.units[0]
  u.awake = true
  assert.equal(musicState(g).intensity, 2)
  u.boss = true
  assert.equal(musicState(g).intensity, 3)
  assert.equal(panOf(g, u), 0)
  g.dir = 1
  assert.ok(panOf(g, u) < 0)
  g.dir = 3
  assert.ok(panOf(g, u) > 0)
})
