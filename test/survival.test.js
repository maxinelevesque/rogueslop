import test from 'node:test'
import { effects, wands } from '../src/catalog.js'
import assert from 'node:assert/strict'
import { newGame, act, monsters } from '../src/game.js'
import { generate, id } from '../src/generate.js'
import { saveBook } from '../src/saves.js'
import { manage, stats } from '../src/equipment.js'
import { findName, hunger, identify, pouchCount, pouchSize, underfoot } from '../src/survival.js'

function quiet(seed = 12) {
  const g = newGame(seed)
  g.units = []
  g.loot = []
  return g
}

function enemy(g, type, z = -1) {
  const hp = monsters[type].hp
  const u = { type, x: 0, z, uid: 43, awake: false, hp, max: hp, frozen: 0 }
  g.units.push(u)
  return u
}

test('only paid turns digest food, weakness changes melee, starvation bypasses ward and can end a run', () => {
  const g = quiet()
  g.food = 16
  for (const action of ['left', 'right', 'take', 'bolt', 'drop-ash', 'try-jade']) act(g, action)
  assert.equal(g.food, 16)
  act(g, 'wait')
  assert.equal(hunger(g), 'Weak')
  assert.equal(stats(g).power, g.power - 2)
  act(g, 'eat')
  assert.deepEqual([g.rations, g.food, stats(g).power], [0, 84, g.power])
  g.food = 1
  g.hp = 2
  act(g, 'aegis')
  assert.deepEqual([g.hp, g.barrier], [1, 8])
  act(g, 'eat')
  assert.equal(g.turn, 3)
  act(g, 'wait')
  assert.equal(g.status, 'dead')
  assert.match(g.messages.at(-1).text, /Starvation/)
})

test('ring metabolism, food and poison survive saves and descent, without refilling on load', () => {
  let g = quiet()
  manage(g, 'equip', 2)
  act(g, 'eat')
  assert.equal(g.turn, 0)
  for (let i = 0; i < 3; i++) act(g, 'wait')
  g = JSON.parse(JSON.stringify(g))
  g.loot = [{ type: 'key', x: 0, z: -1 }]
  act(g, 'forward')
  assert.deepEqual([g.food, g.rations], [95, 2])
  g.poison = 3
  g.z = -3
  act(g, 'forward')
  assert.deepEqual([g.floor, g.food, g.rations, g.poison], [2, 94, 2, 2])
  act(g, 'potion')
  assert.equal(g.poison, 0)
})

test('unfamiliar loot can be passed up, taken noisily, dropped and recovered without duplication', () => {
  const g = quiet()
  const item = { type: 'vial', x: 0, z: -1, label: 'amber' }
  g.loot.push(item)
  act(g, 'forward')
  assert.equal(underfoot(g), item)
  assert.equal(pouchCount(g), 0)
  act(g, 'back')
  assert.equal(g.loot.length, 1)
  act(g, 'forward')
  const u = enemy(g, 'bat', -4)
  u.x = 2
  act(g, 'take')
  assert.ok(u.awake)
  assert.equal(g.turn, 4)
  assert.equal(pouchCount(g), 1)
  g.units = []
  act(g, 'drop-amber')
  assert.deepEqual(underfoot(g), item)
  assert.equal(pouchCount(g), 0)
  g.journal.ash.count = pouchSize
  act(g, 'take')
  act(g, 'drop-ash')
  assert.equal(g.turn, 5)
  assert.equal(g.loot.length, 1)
  act(g, 'back')
  act(g, 'drop-ash')
  act(g, 'forward')
  act(g, 'take')
  assert.equal(g.journal.amber.count, 1)
  assert.equal(pouchCount(g), pouchSize)
})

test('identification costs one lens, experimentation costs a turn, names are fixed per run and saved', () => {
  const g = quiet()
  assert.deepEqual(g.journal, quiet().journal)
  assert.notDeepEqual(g.journal, quiet(45).journal)
  assert.equal(new Set(Object.values(g.journal).map((e) => e.effect)).size, Object.keys(effects).length)
  g.journal.amber.count = 2
  g.journal.ash.count = 1
  assert.equal(findName(g, { label: 'amber' }), 'Amber vial')
  assert.ok(identify(g, 'amber'))
  assert.equal(identify(g, 'amber'), undefined)
  assert.equal(identify(g, 'mint'), undefined)
  assert.equal(g.lenses, 1)
  assert.equal(g.turn, 0)
  act(g, 'try-ash')
  assert.equal(g.turn, 1)
  assert.equal(g.journal.ash.count, 0)
  assert.equal(g.journal.ash.known, true)
  const saved = saveBook({ get: () => JSON.parse(JSON.stringify([g])) }).load(0)
  for (const label of ['amber', 'ash']) assert.match(findName(saved, { label }), / · /)
  assert.deepEqual(saved.journal, g.journal)
})

test('every scroll and vial resolves its advertised benefit or peril', () => {
  for (const [label, { effect }] of Object.entries(quiet().journal)) {
    if (wands.includes(label)) continue
    const g = quiet()
    g.journal[label].count++
    g.hp = 12
    g.mp = 1
    g.food = 40
    g.rust = 5
    const u = enemy(g, 'bat', -4)
    act(g, 'try-' + label)
    assert.equal(g.journal[label].count, 0)
    assert.equal(g.turn, 1)
    if (effect === 'strength') assert.equal(g.power, 7)
    if (effect === 'venom') assert.deepEqual([g.hp, g.poison], [11, 5])
    if (effect === 'nectar') assert.deepEqual([g.food, g.mp], [119, g.maxMp])
    if (effect === 'vitality') assert.deepEqual([g.hp, g.maxHp], [32, 32])
    if (effect === 'atlas') assert.deepEqual(g.seen, g.tiles)
    if (effect === 'alarm') assert.ok(u.awake)
    if (effect === 'release') assert.deepEqual([g.rust, g.barrier], [0, 10])
    if (effect === 'slumber') assert.equal(u.frozen, 3)
  }
})

test('risky equipment binds on wear, blocks swaps and can be appraised, purified or bought free', () => {
  const g = quiet()
  g.loot = [{ type: 'coffer', x: 0, z: 0 }]
  act(g, 'take')
  const item = g.gear.at(-1)
  assert.equal(item.seal, 'unknown')
  assert.ok(item.tier >= 2)
  item.slot = 'ring'
  item.hexed = true
  const saved = structuredClone(g)
  manage(saved, 'appraise', item.id)
  assert.equal(saved.lenses, 1)
  assert.equal(saved.gear.at(-1).seal, 'cursed')
  assert.ok(manage(saved, 'sell', item.id))
  manage(g, 'equip', item.id)
  assert.equal(item.seal, 'cursed')
  assert.equal(manage(g, 'equip', 2), undefined)
  assert.equal(manage(g, 'equip', item.id), undefined)
  assert.equal(manage(g, 'sell', item.id), undefined)
  assert.equal(manage(g, 'cleanse', item.id), undefined)
  const start = g.food
  for (let i = 0; i < 4; i++) act(g, 'wait')
  assert.equal(start - g.food, 7)
  const paid = structuredClone(g)
  paid.gold = 30
  assert.ok(manage(paid, 'cleanse', item.id))
  assert.equal(paid.gold, 0)
  assert.ok(manage(paid, 'equip', 2))
  g.loot = [{ x: 0, z: -1, type: 'spring' }]
  act(g, 'forward')
  assert.ok(manage(g, 'equip', 2))
  assert.equal(item.seal, 'safe')
})

test('jackals retreat with real coins and return them once on death', () => {
  const g = quiet()
  const thief = enemy(g, 'thief')
  g.gold = 10
  act(g, 'wait')
  assert.deepEqual([g.gold, thief.stolen], [0, 10])
  act(g, 'wait')
  assert.equal(thief.z, -2)
  act(g, 'bolt')
  assert.equal(g.gold, 10 + monsters.thief.xp)
  assert.equal(g.units.length, 0)
})

test('ward blocks bites, venom lingers after a kill, rust is bounded and a forge repairs it', () => {
  const g = quiet()
  enemy(g, 'adder')
  act(g, 'aegis')
  assert.equal(g.poison, 0)
  g.barrier = 0
  act(g, 'wait')
  assert.equal(g.poison, 4)
  act(g, 'bolt')
  assert.deepEqual([g.hp, g.poison], [28, 3])
  act(g, 'potion')
  assert.equal(g.poison, 0)
  g.gear.push({ id: 99, slot: 'armor', house: 'thorn', mods: [], rank: 0, floor: 1 })
  manage(g, 'equip', 99)
  g.rust = 2
  g.gear.at(-1).rank = 1
  enemy(g, 'beetle')
  for (let i = 0; i < 5; i++) act(g, 'wait')
  assert.deepEqual([stats(g).armor, g.rust], [4, 15])
  g.loot = [{ type: 'sword', x: 1, z: 0 }]
  act(g, 'east')
  assert.deepEqual([stats(g).armor, g.rust], [19, 0])
})

test('Seer telegraphs survive a save, can be dodged or interrupted, and punish standing still', () => {
  const g = quiet()
  enemy(g, 'seer', -3)
  act(g, 'wait')
  assert.deepEqual(g.units[0].mark, { x: 0, z: 0 })
  const saved = JSON.parse(JSON.stringify(g))
  act(saved, 'wait')
  assert.equal(saved.hp, 22)
  act(g, 'east')
  assert.equal(g.hp, 30)
  act(g, 'wait')
  act(g, 'frost')
  assert.equal(g.units[0].mark, undefined)
  assert.equal(g.hp, 30)
})

test('a long stay draws a hunter, while free actions do not advance the patrol clock', () => {
  const g = newGame(7)
  g.units = g.units.filter((u) => Math.hypot(u.x, u.z) > 7)
  for (let i = 0; i < 41; i++) act(g, 'wait')
  act(g, 'right')
  assert.ok(g.units.every((u) => !u.awake))
  act(g, 'wait')
  assert.equal(g.units.filter((u) => u.awake).length, 1)
})

test('every depth stocks reachable rations and mysteries and introduces specialists in stages', () => {
  for (let floor = 1; floor <= 5; floor++)
    for (let seed = 0; seed < 100; seed++) {
      const { units, loot, tiles } = generate(seed, floor, floor === 5, monsters)
      const foes = units.map((u) => u.type)
      assert.ok(foes.includes('thief') && foes.includes('adder'))
      assert.equal(foes.includes('beetle'), floor >= 2)
      assert.equal(foes.includes('seer'), floor >= 3)
      assert.ok(loot.filter((o) => o.type === 'ration' && tiles[id(o.x, o.z)]).length >= 2)
      for (const type of ['vial', 'folio', 'coffer']) assert.ok(loot.some((o) => o.type === type))
    }
})

test('pre-survival saves keep their map, equipment and other slots, with no refill on reload', () => {
  const old = newGame(75)
  const other = newGame(55)
  for (const key of ['food', 'rations', 'digest', 'lenses', 'poison', 'rust', 'journal', 'floorTurns'])
    delete old[key]
  old.loot = old.loot.filter((i) => !i.label)
  let slots = [old, other]
  const store = {
    get: () => structuredClone(slots),
    set: (_, data) => {
      slots = structuredClone(data)
      return true
    },
  }
  const book = saveBook(store)
  const g = book.load(0)
  assert.deepEqual(g.gear, old.gear)
  assert.deepEqual(g.loot, old.loot)
  assert.equal(g.food, 100)
  g.food = 1
  g.rations = 0
  act(g, 'wait')
  book.save(0, g)
  const reloaded = saveBook(store)
  assert.equal(reloaded.load(0).food, 0)
  assert.equal(reloaded.load(0).rations, 0)
  assert.deepEqual(reloaded.load(1), other)
})

test('a learned Slumber scroll can ward a tile against melee, but lifting it consumes it', () => {
  const g = quiet()
  const [label, entry] = Object.entries(g.journal).find(([, value]) => value.effect === 'slumber')
  entry.count = 1
  identify(g, label)
  enemy(g, 'skeleton')
  act(g, 'drop-' + label)
  assert.ok(underfoot(g).ward)
  assert.equal(g.hp, 30)
  act(g, 'wait')
  assert.equal(g.hp, 30)
  act(g, 'take')
  assert.equal(underfoot(g), undefined)
  assert.equal(entry.count, 0)
  assert.equal(g.hp, 27)
})
