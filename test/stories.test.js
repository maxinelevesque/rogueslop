import test from 'node:test'
import assert from 'node:assert/strict'
import { newCampaign, townAction } from '../src/game.js'
import { townState, roads } from '../src/roads.js'
import { respond, renown, crossing, travelChoice } from '../src/stories.js'
import { purchase, localPrice } from '../src/campaign.js'

test('residents remember a single response and the shop honours local reputation', () => {
  const g = newCampaign(20)
  for (const i of [0, 1, 2]) {
    assert.ok(respond(g, i, 'friend'))
    assert.equal(respond(g, i, 'tip'), undefined)
  }
  assert.equal(renown(townState(g)), 3)
  assert.equal(localPrice(g, 'potions'), 14)
  purchase(g, 'potions')
  assert.equal(g.gold, 16)
  townAction(g, 'enter', 1)
  assert.equal(respond(g, 0, 'pledge'), undefined)
})
test('each town story has a permanent, exclusive outcome and counts earlier seals', () => {
  for (const [i] of roads.entries()) {
    const g = newCampaign(21)
    g.road.site = i
    const s = townState(g)
    respond(g, 0, 'tip')
    assert.ok(respond(g, 0, 'pledge'))
    assert.ok(!respond(g, 0, 'self'))
    s.seals = 2
    const copy = JSON.parse(JSON.stringify(g))
    assert.ok(respond(g, 0, 'town'))
    assert.ok(!respond(g, 0, 'self'))
    assert.equal(g.rations, 4)
    assert.ok(respond(copy, 0, 'self'))
    assert.ok(!respond(copy, 0, 'town'))
    assert.equal(townState(copy).choice, 'self')
  }
})
test('road offers cannot be farmed, spend only available resources and respect locks', () => {
  const g = newCampaign(34)
  assert.ok(!crossing(g, 1))
  assert.ok(!travelChoice(g, 1, 'accept'))
  townState(g).secured = true
  const { offer } = crossing(g, 1)
  g.gold = 0
  assert.ok(!travelChoice(g, 1, 'accept'))
  assert.ok(travelChoice(structuredClone(g), 1, 'pass'))
  g.gold = offer[2]
  assert.ok(travelChoice(g, 1, 'accept'))
  assert.equal(g.potions, 5)
  assert.equal(g.gold, 0)
  assert.ok(townAction(g, 'travel', 1))
  assert.ok(travelChoice(g, 0, 'accept'))
  assert.ok(townAction(g, 'travel', 0))
  assert.ok(!crossing(g, 1))
  assert.ok(!travelChoice(g, 1, 'accept'))
  assert.equal(renown(townState(g)), 2)
})
