import test from 'node:test'
import assert from 'node:assert/strict'
import { newCampaign, townAction, act } from '../src/game.js'
import { townState } from '../src/roads.js'
import { civil, inherit, rememberWorld, herald, villageLife, report } from '../src/society.js'
import { saveBook } from '../src/saves.js'
test('the killer of a previous hero is promoted and remembered across a clean run', () => {
  const data = {},
    store = {
      get: (key) => structuredClone(data[key]),
      set(k, v) {
        data[k] = structuredClone(v)
        return true
      },
    }
  const g = newCampaign(19, { name: '<Briar>' })
  townAction(g, 'enter', 1)
  g.hp = 1
  g.food = 12
  g.units = [{ uid: 14, hp: 14, max: 14, type: 'orc', x: 0, z: -1, awake: true }]
  act(g, 'wait')
  assert.equal(g.status, 'dead')
  const b = saveBook(store)
  b.save(0, g)
  const history = saveBook(store).chronicle
  const h = inherit(newCampaign(20, {}, history.grave), history.world)
  assert.ok(h.rooms[0].ghost)
  assert.equal(h.units.find((u) => u.rival).promotions, 1)
  assert.ok(!herald(h, () => '')[1].includes('<Briar>'))
  assert.equal(h.kills, 0)
  assert.equal(h.road.towns[0].secured, false)
})
test('elections and crew upgrades cost exactly once and homesteads survive retirement', () => {
  const g = newCampaign(433)
  g.gold = 130
  assert.ok(civil(g, 'vote', 1))
  assert.ok(!civil(g, 'vote', 0))
  civil(g, 'hire')
  civil(g, 'kit', 2)
  civil(g, 'kit', 2)
  assert.equal(g.gold, 94)
  assert.equal(g.companion.kit, 2)
  civil(g, 'house')
  civil(g, 'garden')
  civil(g, 'garden')
  assert.equal(g.rations, 4)
  g.status = 'won'
  const h = inherit(newCampaign(720), rememberWorld(g))
  assert.ok(h.estate)
  assert.equal(h.world.heroes[0].name, g.hero.name)
  assert.ok(civil(h, 'mentor'))
  assert.ok(!civil(h, 'mentor'))
})
test('news is bounded and the same festival never pays twice', () => {
  const g = newCampaign(5)
  g.turn = 160
  villageLife(g)
  villageLife(g)
  assert.equal(townState(g).event, 1)
  assert.equal(g.rations, 3)
  for (let i = 0; i < 40; i++) report(g, 'Turn ' + i)
  assert.equal(g.newspaper.length, 14)
})
