import test from 'node:test'
import assert from 'node:assert/strict'
import { newCampaign, act, townAction, continueCampaign } from '../src/game.js'
import { walkTrail, worldAction, point, setOut, terrain } from '../src/wild.js'
import { challenge, dailySeed, ascensionReady, endRun } from '../src/beyond.js'
import { saveBook } from '../src/saves.js'
import { inherit } from '../src/society.js'
import { venerate, temple } from '../src/gods.js'
import { heroModel } from '../src/hero.js'
import { atlas3d } from '../src/atlas3d.js'
import { registerFloor } from '../src/campaign.js'

function memory() {
  const store = new Map()
  return saveBook({
    get: (k) => structuredClone(store.get(k)),
    set: (k, v) => {
      store.set(k, structuredClone(v))
      return true
    },
  })
}
function go(g, ...dirs) {
  for (const dir of dirs) assert.equal(walkTrail(g, dir), true)
}
function finish(g) {
  const keeper = g.units.find((u) => u.boss)
  assert.ok(keeper)
  Object.assign(keeper, { x: 0, z: -1, hp: 1 })
  g.units = [keeper]
  g.next = 999999
  act(g, 'forward')
  assert.equal(
    g.units.some((u) => u.boss),
    false,
  )
  assert.equal(g.key, true)
  act(g, 'lift')
  assert.equal(g.inTown, true)
}
test('challenge codes use the UTC day, support zero and preserve family history', () => {
  assert.equal(dailySeed(new Date('2026-01-01T23:45:00-08:00')), 20260102)
  assert.equal(challenge('0000'), 0)
  assert.equal(challenge('4294967295'), 4294967295)
  for (const n of ['4294967296', '-1', '3.2', '', null, '0e3']) assert.equal(challenge(n), undefined)
  const book = memory(),
    normal = newCampaign(8)
  normal.status = 'dead'
  book.save(0, normal)
  const { grave, world } = structuredClone(book.chronicle)
  const g = newCampaign(0)
  assert.deepEqual(g.rooms, newCampaign(challenge('0')).rooms)
  g.challenge = true
  g.status = 'dead'
  g.road.towns[0].cleared = true
  book.save(1, g)
  assert.deepEqual(book.chronicle.grave, grave)
  assert.deepEqual(book.chronicle.world, world)
  assert.ok(book.chronicle.scores.some((r) => r.seed === 0))
  assert.equal(book.chronicle.unlocked?.Ferryman, undefined)
})
test('overland barriers, camp trade, hunting and fishing respect costs and cooldowns', () => {
  const g = newCampaign(822)
  assert.equal(terrain(g).length, 25)
  go(g, 1, 1)
  assert.equal(walkTrail(g, 1), false)
  go(g, 2)
  assert.equal(point(g).kind, 'camp')
  assert.ok(worldAction(g, 'trade'))
  assert.equal(g.gold, 21)
  assert.equal(worldAction(g, 'trade'), undefined)
  go(g, 3, 3, 3, 2)
  assert.equal(point(g).kind, 'water')
  assert.ok(worldAction(g, 'fish'))
  assert.equal(worldAction(g, 'fish'), undefined)
  assert.ok(worldAction(g, 'cook'))
  assert.equal(g.rations, 3)
  assert.equal(g.fish, 0)
  assert.equal(worldAction(g, 'cook'), undefined)
  assert.equal(worldAction(g, 'invert'), undefined)
  assert.equal(g.turn, 0)
  go(g, 0, 0, 0, 3)
  const hp = g.hp
  assert.ok(worldAction(g, 'raid'))
  assert.equal(g.hp, hp - 3)
  assert.equal(worldAction(g, 'raid'), undefined)
  assert.equal(townAction(g, 'outpost'), false)
})
test('Moss Abbey persists a wounded guardian across lifts and reloads without changing campaign progress', () => {
  let g = newCampaign(886),
    book = memory()
  go(g, 0, 0, 1)
  const home = structuredClone(g.units)
  g.key = true
  assert.ok(townAction(g, 'outpost'))
  assert.equal(g.key, false)
  g.units.find((u) => u.boss).hp = 17
  assert.equal(walkTrail(g, 1), false)
  book.save(0, g)
  g = continueCampaign(book.load(0))
  act(g, 'lift')
  assert.ok(g.inTown)
  assert.equal(g.side, undefined)
  assert.deepEqual(g.units, home)
  assert.equal(g.key, true)
  book.save(0, g)
  g = continueCampaign(book.load(0))
  assert.ok(townAction(g, 'outpost'))
  assert.equal(g.units.find((u) => u.boss).hp, 17)
  finish(g)
  assert.deepEqual(g.units, home)
  assert.ok(g.road.towns[0].cleared)
  assert.ok(!g.road.towns[0].guardianSlain)
  assert.ok(!g.road.towns[0].secured)
  assert.equal(townAction(g, 'outpost'), false)
  g.status = 'dead'
  book.save(0, g)
  assert.ok(book.chronicle.unlocked.Ferryman)
})
test('five mirror gates unlock three endings and only Ascension creates a worshippable patron', () => {
  const g = inherit(newCampaign(87, { name: 'Sun' }), { heroes: [{ name: 'Ada', role: 'Oracle' }] })
  assert.equal(endRun(g, 0), false)
  for (const t of g.road.towns) t.secured = true
  assert.ok(worldAction(g, 'invert'))
  assert.equal(ascensionReady(g), false)
  for (let i = 0; i < 5; i++) {
    if (i) assert.ok(townAction(g, 'travel', i))
    assert.equal(point(g).kind, 'town')
    assert.ok(townAction(g, 'outpost'))
    if (i === 0) assert.match(g.units.find((u) => u.boss).title, /Ada/)
    finish(g)
    assert.equal(ascensionReady(g), i === 4)
    assert.equal(townAction(g, 'outpost'), false)
  }
  assert.equal(endRun(g, 10), false)
  for (const [index, ending] of ['Ascension', 'Dominion', 'Liberation'].entries()) {
    const book = memory(),
      run = structuredClone(g)
    assert.equal(endRun(run, index), true)
    assert.equal(endRun(run, 1), false)
    assert.equal(run.ending, ending)
    book.save(0, run)
    assert.ok(book.chronicle.unlocked.Seraph)
    const heir = inherit(newCampaign(14), book.chronicle.world)
    townAction(heir, 'enter', 1)
    assert.equal(venerate(heir), index === 0)
    if (!index) {
      assert.match(
        temple(heir, () => ''),
        /Sun/,
      )
      assert.equal(heir.faith.favor, 2)
      assert.equal(venerate(heir), false)
    }
  }
})
test('secret classes have starting kits and render equipment on both sides of the world', () => {
  for (const role of ['Ferryman', 'Seraph']) {
    const g = newCampaign(9, { role })
    assert.equal(g.hero.role, role)
    assert.ok(g.gear.some((i) => i.heirloom))
    const hero = heroModel(g.hero, g)
    hero.pose(0)
    hero.dispose()
    if (role === 'Ferryman') {
      g.floor = 2
      registerFloor(g)
      registerFloor(g)
      assert.equal(g.rations, 3)
    }
    for (const inverted of [true, false]) {
      g.inverted = inverted
      setOut(g)
      const view = atlas3d(g)
      let rendered = false
      view.render(
        {
          domElement: { width: 390, height: 844 },
          render: (scene, cam) => {
            assert.ok(scene.children.length > 5)
            assert.ok(cam.isOrthographicCamera)
            rendered = true
          },
        },
        0.016,
        1,
      )
      assert.ok(rendered)
      view.dispose()
    }
  }
})

test('dodging the Golden Maw’s mark avoids the tithe', () => {
  for (const dodge of [false, true]) {
    const g = newCampaign(86)
    for (const t of g.road.towns) t.secured = true
    worldAction(g, 'invert')
    townAction(g, 'outpost')
    const guard = g.units.find((u) => u.boss)
    assert.equal(guard.mortal, 0)
    Object.assign(guard, {
      x: 0,
      z: -3,
      awake: true,
      mark: { x: 0, z: 0, rite: 'King’s tax', line: [{ x: 0, z: 0 }] },
    })
    g.units = [guard]
    const gold = g.gold
    act(g, dodge ? 'east' : 'wait')
    assert.equal(g.gold, gold - (dodge ? 0 : 12))
  }
})
