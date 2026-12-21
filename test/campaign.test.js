import test from 'node:test'
import assert from 'node:assert/strict'
import { act, newCampaign, continueCampaign, newGame, townAction, monsters } from '../src/game.js'
import { allHome, contract, openRoad, quest, region, roads, townState, retireValue } from '../src/roads.js'
import { purchase } from '../src/campaign.js'
import { foodRate, underfoot } from '../src/survival.js'
import { saveBook } from '../src/saves.js'
import { roomAt } from '../src/generate.js'
import { stats } from '../src/equipment.js'
import { score } from '../src/expedition.js'

// Use JSON round trips so this also exercises the compact inactive floor format.
function memory() {
  const data = {}
  return {
    get: (k) => data[k] && JSON.parse(data[k]),
    set(k, value) {
      data[k] = JSON.stringify(value)
      return true
    },
    bytes: () => data.slots.length * 2,
  }
}
function enter(g, floor = g.floor) {
  assert.ok(townAction(g, 'enter', floor))
}
function portal(g) {
  Object.assign(g, { x: 0, z: -3, dir: 0, units: [], key: true })
  act(g, 'forward')
}
function take(g, kind) {
  const item = g.loot.find((o) => o.type === kind)
  assert.ok(item, region(g).town + ' F' + g.floor + ' ' + kind)
  g.x = item.x
  g.z = item.z
  assert.equal(underfoot(g), item)
  act(g, 'take')
  assert.ok(!g.loot.includes(item))
  return item
}

test('town purchases, unique commissions and inns respect gold, inventory and turn boundaries', () => {
  const g = newCampaign(27)
  assert.ok(g.inTown)
  assert.equal(g.gold, 30)
  assert.equal(purchase(g, 'rest'), undefined)
  assert.equal(purchase(g, 'kit'), undefined)
  assert.equal(purchase(g, 'bomb'), undefined)
  assert.ok(purchase(g, 'rations'))
  assert.equal(g.rations, 3)
  assert.equal(g.gold, 22)
  g.hp = 1
  g.mp = g.food = 0
  g.poison = g.chill = 3
  assert.ok(purchase(g, 'rest'))
  assert.equal(g.gold, 10)
  assert.equal(g.food, 120)
  assert.equal(g.hp, g.maxHp)
  assert.equal(g.chill + g.poison, 0)
  g.gold = 140
  assert.ok(purchase(g, 'kit'))
  assert.equal(g.gear.at(-1).slot, 'weapon')
  assert.ok(g.gear.at(-1).tier >= 2)
  assert.equal(purchase(g, 'kit'), undefined)
  assert.equal(g.gold, 75)
  act(g, 'wait')
  assert.equal(g.turn, 0)
  assert.ok(!townAction(g, 'enter', 2))
  assert.ok(!townAction(g, 'travel', 1))
  assert.ok(!townAction(g, 'retire'))
  enter(g)
  assert.equal(purchase(g, 'rations'), undefined)
  assert.equal(contract(g, 1), undefined)
})

test('a lift trip and reload preserve position, survivors, altered maps and consumed rewards', () => {
  const store = memory(),
    book = saveBook(store)
  let g = newCampaign(88)
  enter(g)
  const foe = { ...g.units[0], x: 0, z: -1, awake: true }
  g.units = [foe]
  act(g, 'lift')
  assert.ok(!g.inTown)
  assert.equal(g.turn, 0)
  foe.frozen = 2
  act(g, 'lift')
  assert.ok(g.inTown)
  enter(g)
  assert.deepEqual(g.units, [foe])
  g.loot.shift()
  const original = structuredClone(g.loot)
  g.tiles['-18,12'] = g.seen['-18,12'] = true
  portal(g)
  assert.equal(g.floor, 2)
  act(g, 'right')
  const second = structuredClone(g.units)
  act(g, 'lift')
  book.save(0, g)
  g = continueCampaign(saveBook(store).load(0))
  enter(g, 1)
  assert.equal(g.z, -4)
  assert.deepEqual(g.loot, original)
  assert.ok(g.tiles['-18,12'] && g.seen['-18,12'])
  act(g, 'wait')
  assert.equal(g.floor, 1)
  act(g, 'lift')
  enter(g, 2)
  assert.equal(g.dir, 1)
  assert.deepEqual(g.units, second)
})

test('a prior expedition joins Briarwick once without resetting other slots or the earlier floors', () => {
  const store = memory(),
    book = saveBook(store)
  const old = newGame(137)
  old.loot = []
  for (let i = 1; i <= 4; i++) portal(old)
  assert.equal(old.floor, 5)
  book.save(0, old)
  book.save(1, newCampaign(78))
  const other = book.load(1)
  const g = continueCampaign(book.load(0))
  assert.deepEqual(g.tiles, old.tiles)
  assert.equal(g.loot.filter((o) => o.type === 'relic').length, 1)
  assert.deepEqual(townState(g).floors[1].loot, [])
  assert.ok(townState(g).floors[2].loot.some((o) => o.type === 'errand'))
  act(g, 'right')
  book.save(0, g)
  const reloaded = saveBook(store)
  assert.deepEqual(reloaded.load(1), other)
  const run = continueCampaign(reloaded.load(0))
  assert.equal(run.dir, 1)
  assert.equal(run.loot.filter((o) => o.type === 'relic').length, 1)
  const boss = run.units.find((u) => u.boss)
  Object.assign(boss, { x: 0, z: -1, hp: 1 })
  Object.assign(run, { units: [boss], dir: 0 })
  act(run, 'forward')
  assert.ok(townState(run).guardianSlain)
  assert.ok(!run.returning && run.loot.some((o) => o.type === 'relic'))
})

test('all five relics require pickup and an ascent, then unlock revisits and voluntary retirement', () => {
  let g = newCampaign(701)
  const store = memory(),
    book = saveBook(store)
  assert.deepEqual(
    roads.map((r) => r.depth),
    [5, 8, 12, 18, 26],
  )
  for (const [i, r] of roads.entries()) {
    if (i) assert.ok(townAction(g, 'travel', i))
    assert.equal(region(g), r)
    assert.ok(!openRoad(g, i + 1))
    enter(g)
    for (let f = 1; f <= r.depth; f++) {
      assert.equal(g.floor, f)
      assert.equal(!!g.boss, f === r.depth)
      if (f === r.on) {
        g.units = []
        assert.equal(take(g, 'errand').name, r.lost)
        assert.equal(roomAt(g).kind, r.room)
        assert.ok(quest(g, 0).ready)
      }
      if (f < r.depth) portal(g)
    }
    const guard = g.units.find((u) => u.boss)
    assert.equal(guard.title, r.guardian)
    assert.ok(guard.hp > monsters[guard.type].hp)
    guard.frozen = 2
    g.units = [guard]
    assert.equal(take(g, 'relic').name, r.relic)
    assert.ok(g.returning && guard.hp > 0)
    assert.ok(!openRoad(g, i + 1))
    act(g, 'lift')
    assert.ok(!g.inTown)
    book.save(0, g)
    g = continueCampaign(saveBook(store).load(0))
    for (let f = r.depth; f >= 1; f--) {
      assert.equal(g.floor, f)
      portal(g)
    }
    assert.ok(g.inTown && townState(g).secured && townState(g).stolen)
    assert.equal(g.status, 'play')
    const gold = g.gold
    assert.ok(contract(g, 0))
    assert.ok(contract(g, 0))
    assert.equal(contract(g, 0), undefined)
    assert.equal(g.gold, gold + 60)
    if (i === 4) assert.ok(quest(g, 1).ready)
    if (i < 4) assert.ok(!townAction(g, 'retire'))
  }
  assert.ok(allHome(g))
  assert.ok(townAction(g, 'travel', 0))
  enter(g, 5)
  assert.ok(!g.loot.some((o) => o.type === 'relic'))
  act(g, 'lift')
  assert.ok(g.inTown)
  const value = retireValue(g)
  assert.ok(value.total > g.gold)
  assert.ok(townAction(g, 'retire'))
  assert.equal(g.status, 'won')
  for (let slot = 0; slot < 3; slot++) book.save(slot, g)
  assert.ok(store.bytes() < 4 * 1024 * 1024)
  const [entry] = saveBook(store).chronicle.scores
  assert.equal(book.chronicle.scores.length, 1)
  assert.equal(entry.score, score(g))
  assert.equal(entry.treasure, value.total)
  assert.equal(entry.quests, 5)
  assert.equal(entry.relics, 5)
})

test('food carriers reliably leave rations, while ordinary gear is scarce and melee kills sustain Reavers', () => {
  const g = newCampaign(71, { role: 'Reaver' })
  enter(g)
  assert.equal(foodRate(g), 90)
  g.worn.ring = 2
  assert.equal(foodRate(g), 105)
  g.next = 100000
  g.traps = []
  g.hp = 20
  function slay(type, uid) {
    g.units = [{ type, uid, x: 0, z: -1, hp: 1, awake: true }]
    g.loot = []
    g.food = 100
    act(g, 'forward')
    assert.equal(g.units.length, 0)
  }
  for (const [i, type] of ['bat', 'emu', 'orc', 'griffin'].entries()) {
    slay(type, 10 + i)
    assert.equal(g.loot[0]?.type, 'ration')
  }
  assert.equal(g.hp, 20 + 4 * (stats(g).leech + 2))
  const before = g.nextItem
  for (let uid = 100; uid < 1100; uid++) slay('slime', uid)
  assert.ok(g.nextItem - before >= 25 && g.nextItem - before <= 65)
  assert.ok(quest(g, 1).ready)
  act(g, 'lift')
  const hp = g.maxHp
  assert.ok(contract(g, 1))
  assert.ok(contract(g, 1))
  assert.equal(contract(g, 1), undefined)
  assert.equal(g.maxHp, hp + 4)
})

test('consecutive Novas cannot extend a freeze forever, even with enough mana', () => {
  const g = newCampaign(963, { role: 'Arcanist' })
  enter(g)
  const enemy = { uid: 325, type: 'slime', awake: true, hp: 90, max: 90, x: 0, z: -1 }
  g.units = [enemy]
  act(g, 'frost')
  assert.equal(enemy.frozen, 1)
  assert.equal(enemy.hp, 90 - Math.floor(0.56 * stats(g).magic))
  act(g, 'frost')
  assert.equal(enemy.frozen, 0)
  assert.equal(enemy.thaw, 2)
  const hp = g.hp
  act(g, 'frost')
  assert.ok(g.hp < hp)
  assert.equal(enemy.frozen, 0)
  assert.equal(enemy.thaw, 1)
})
test('town errands count only local discoveries and can be claimed after revisiting', () => {
  const g = newCampaign(35)
  townState(g).secured = true
  assert.ok(townAction(g, 'travel', 1))
  enter(g)
  g.units = []
  g.loot = [
    { type: 'cache', x: 0, z: -1 },
    { type: 'cache', x: 0, z: -2 },
  ]
  take(g, 'cache')
  assert.equal(townState(g).work, 1)
  take(g, 'cache')
  assert.ok(quest(g, 1).ready)
  act(g, 'lift')
  assert.ok(townAction(g, 'travel', 0))
  assert.equal(townState(g).work, 0)
  assert.ok(townAction(g, 'travel', 1))
  assert.ok(contract(g, 1))
  assert.ok(contract(g, 1))
  assert.equal(townState(g).contracts[1], 'done')
})
