import test from 'node:test'
import assert from 'node:assert/strict'
import { act, monsters, newGame, visible, targets } from '../src/game.js'
import { bestiary, inBlast } from '../src/bestiary.js'
import { generate, id } from '../src/generate.js'
import { effects, labels, magic, wands } from '../src/catalog.js'
import { manage, stats, describe, award } from '../src/equipment.js'
import { saveBook } from '../src/saves.js'
import { dangerNear, score } from '../src/expedition.js'
import {
  callFind,
  foodRate,
  identify,
  findName,
  pouchCount,
  pouchSize,
  underfoot,
  visionRange,
} from '../src/survival.js'

function clearRoom() {
  const g = newGame(39)
  g.loot = []
  g.units = []
  g.traps = []
  return g
}
function spawn(g, type, z = -2, extra = {}) {
  const hp = monsters[type].hp
  const u = { type, x: 0, z, uid: g.units.length + 27, hp, max: hp, awake: false, frozen: 0, ...extra }
  g.units.push(u)
  return u
}
const labelFor = (g, effect) => Object.keys(g.journal).find((k) => g.journal[k].effect === effect)
function pack(g, effect) {
  const label = labelFor(g, effect)
  const e = g.journal[label]
  e.count++
  if (wands.includes(label)) e.charges.push(2)
  return label
}
function memory(data = {}) {
  return {
    get: (k) => structuredClone(data[k]),
    set(k, v) {
      data[k] = structuredClone(v)
      return true
    },
  }
}
function reload(g) {
  const s = memory()
  saveBook(s).save(0, g)
  return saveBook(s).load(0)
}

test('manual pickup can pass a key, then collect it once and wake a sleeping guard', () => {
  let g = clearRoom()
  g.manual = true
  g.loot = [{ x: 0, z: -1, type: 'key' }]
  spawn(g, 'zombie', -3)
  act(g, 'forward')
  assert.equal(underfoot(g).type, 'key')
  assert.equal(g.key, false)
  act(g, 'back')
  g = reload(g)
  act(g, 'forward')
  assert.equal(g.units[0].awake, false)
  act(g, 'take')
  assert.ok(g.key && g.units[0].awake)
  assert.equal(g.rations, 2)
  act(g, 'take')
  assert.equal(g.turn, 4)
})

test('inspect a ground find for one lens without taking it, or name its label and experiment', () => {
  let g = clearRoom()
  g.loot = [{ x: 0, z: 0, type: 'wand', label: 'oak', charges: 3 }]
  assert.ok(identify(g, 'oak'))
  assert.equal(identify(g, 'oak'), undefined)
  assert.equal(identify(g, 'amber'), undefined)
  assert.deepEqual([g.turn, g.lenses, pouchCount(g)], [0, 1, 0])
  assert.ok(findName(g, underfoot(g)).includes(effects[g.journal.oak.effect][0]))
  act(g, 'take')
  const label = pack(g, 'healing')
  callFind(g, label, '  trial<script>  ')
  g = reload(g)
  assert.equal(g.journal[label].note, 'trialscript')
  assert.ok(findName(g, { label }).includes('trialscript'))
  act(g, 'try-' + label)
  assert.equal(g.journal[label].note, undefined)
  assert.equal(g.journal[label].known, true)
  assert.equal(g.journal.oak.charges[0], 3)
  assert.equal(g.lenses, 1)
})

test('the original eight-label journal expands without changing existing discoveries, stock or other slots', () => {
  const old = clearRoom()
  const untouched = newGame(144)
  const keys = ['amber', 'lilac', 'jade', 'azure', 'ash', 'rose', 'sun', 'mint']
  const pool = ['venom', 'nectar', 'strength', 'vitality', 'release', 'alarm', 'atlas', 'slumber']
  old.journal = Object.fromEntries(
    keys.map((key, i) => [key, { effect: pool[i], count: i % 2, known: i < 4 }]),
  )
  for (const key of ['past', 'secrets', 'oil', 'arrows', 'manual', 'deepest', 'encounters']) delete old[key]
  const store = memory({ slots: [old, untouched] })
  const book = saveBook(store)
  const g = book.load(0)
  assert.equal(Object.keys(g.journal).length, 32)
  assert.equal(new Set(Object.values(g.journal).map((e) => e.effect)).size, 32)
  for (const key of keys) assert.deepEqual(g.journal[key], old.journal[key])
  act(g, 'try-lilac')
  book.save(0, g)
  assert.deepEqual(saveBook(store).load(1), untouched)
  assert.deepEqual(saveBook(store).load(0).journal, g.journal)
})

test('a full pouch trades one copy, preserving individual wand charges and the item left on the floor', () => {
  let g = clearRoom()
  g.loot.push({ type: 'vial', label: 'jade', x: 0, z: 0 })
  Object.assign(g.journal.copper, { count: 2, charges: [1, 5] })
  g.journal.ash.count = pouchSize - 2
  act(g, 'take')
  assert.equal(g.turn, 0)
  act(g, 'swap-copper')
  assert.deepEqual(g.journal.copper.charges, [5])
  assert.equal(underfoot(g).charges, 1)
  assert.equal(pouchCount(g), pouchSize)
  g = reload(g)
  act(g, 'swap-jade')
  assert.deepEqual(g.journal.copper.charges, [5, 1])
  assert.equal(underfoot(g).label, 'jade')
  assert.equal(g.turn, 2)
  assert.equal(pouchCount(g), pouchSize)
})

test('aiming is free on failure, and each wand identifies on first use and expires at zero charges', () => {
  for (const effect of Object.keys(magic)) {
    const g = clearRoom()
    const label = pack(g, effect)
    const wand = g.journal[label]
    act(g, 'zap-' + label)
    act(g, 'shoot')
    assert.deepEqual([g.arrows, g.turn, wand.known, ...wand.charges], [8, 0, false, 2])
    const u = spawn(g, 'troll', -2, { hp: 70, max: 70 })
    act(g, 'zap-' + label)
    assert.deepEqual([g.turn, wand.known, ...wand.charges], [1, true, 1])
    if (effect === 'polymorph') assert.notEqual(u.type, 'troll')
    if (effect === 'exile') assert.ok(Math.hypot(u.x, u.z) >= 6)
    if (effect === 'silence') assert.ok(u.cancelled)
    if (effect === 'frostRay') assert.ok(u.frozen)
    g.units = []
    spawn(g, 'eye', -2, { boss: true, hp: 90, max: 90 })
    act(g, 'zap-' + label)
    assert.deepEqual([wand.count, ...wand.charges], [0])
    assert.ok(g.units[0].boss && g.units[0].type === 'eye')
    act(g, 'zap-' + label)
    assert.equal(g.turn, 2)
  }
})

test('arrows spend ammunition, thrown vials affect enemies, and spare weapons can be retrieved once', () => {
  const g = clearRoom()
  const u = spawn(g, 'zombie', -2, { hp: 100, max: 100, frozen: 12 })
  const vial = pack(g, 'venom')
  act(g, 'throw-' + vial)
  assert.equal(g.poison, 0)
  assert.ok(u.hp < 100 && g.journal[vial].known)
  act(g, 'shoot')
  assert.equal(g.arrows, 7)
  const weapon = award(g, () => 0.4, { slot: 'weapon', house: 'moon', minTier: 2 })
  act(g, 'hurl-1')
  assert.equal(g.turn, 2)
  act(g, 'hurl-' + weapon.id)
  assert.ok(!g.gear.includes(weapon))
  assert.equal(g.loot[0].gear.id, weapon.id)
  g.units = []
  act(g, 'forward')
  act(g, 'forward')
  act(g, 'take')
  act(g, 'take')
  assert.equal(g.gear.filter((i) => i.id === weapon.id).length, 1)
  assert.equal(g.turn, 6)
})

test('each ring counts for its own set and hunger, with independent binding on the left', () => {
  const g = clearRoom()
  const one = g.gear[1],
    two = g.gear[2]
  Object.assign(two, { ringPower: 'sustain', seal: 'unknown', hexed: true })
  assert.doesNotMatch(describe(two).name, /Sustenance/)
  manage(g, 'equip', one.id)
  manage(g, 'offhand', two.id)
  assert.match(describe(two).name, /Sustenance/)
  assert.equal(foodRate(g), 100)
  assert.equal(stats(g).pieces[two.house], 1)
  assert.equal(manage(g, 'equip', two.id), undefined)
  assert.equal(manage(g, 'sell', two.id), undefined)
  manage(g, 'equip', one.id)
  assert.equal(g.worn.leftRing, two.id)
  assert.equal(foodRate(g), 88)
  g.gold = 30
  manage(g, 'cleanse', two.id)
  manage(g, 'equip', two.id)
  assert.equal(g.worn.leftRing, undefined)
  assert.equal(foodRate(g), 100)
})

test('search opens a secret cache once, exposes a mimic and reveals hidden traps without triggering them', () => {
  const g = clearRoom()
  const secret = g.secrets.find((s) => !s.exit)
  Object.assign(g, secret.mouth)
  assert.match(dangerNear(g), /draft/)
  const end = secret.path.at(-1)
  assert.ok(!g.tiles[id(end.x, end.z)])
  const unit = spawn(g, 'mimic', g.z + 1, { x: g.x + 1, disguised: true })
  g.traps.push({ x: g.x, z: g.z - 1, hidden: true, kind: 'gas' })
  const fx = act(g, 'search')
  assert.ok(fx.some((f) => f.kind === 'rebuild'))
  assert.ok(g.tiles[id(end.x, end.z)] && g.seen[id(end.x, end.z)])
  assert.ok(!unit.disguised && !g.traps[0].hidden)
  act(g, 'search')
  assert.equal(g.loot.filter((o) => o.type === 'cache').length, 1)
  assert.equal(g.turn, 2)
})

test('a phantom needs true sight and dark rooms limit ranged targeting until oil is lit', () => {
  const g = clearRoom()
  const u = spawn(g, 'phantom', -3, { frozen: 4 })
  assert.ok(!visible(g, u))
  g.sight = 10
  assert.ok(visible(g, u))
  g.rooms[0].dark = true
  assert.equal(visionRange(g), 2.5)
  assert.equal(targets(g, 7).length, 0)
  act(g, 'lantern')
  assert.deepEqual([g.oil, g.light], [1, 30])
  assert.equal(targets(g, 7)[0], u)
  act(g, 'lantern')
  assert.equal(g.turn, 1)
})

test('a dragon telegraphs the full line and a sideways step avoids its breath', () => {
  const g = clearRoom()
  const dragon = spawn(g, 'dragon', -2)
  act(g, 'wait')
  assert.ok(inBlast(dragon.mark, g) && inBlast(dragon.mark, { x: 0, z: 1 }))
  const still = reload(g)
  act(g, 'east')
  assert.equal(g.hp, g.maxHp)
  act(still, 'wait')
  assert.ok(still.hp < still.maxHp)
})

test('strength and experience drains, stolen supplies and monster healing have separate counters', () => {
  const g = clearRoom()
  g.xp = 5
  spawn(g, 'ant', -1)
  act(g, 'wait')
  assert.equal(stats(g).power, g.power - 1)
  g.units = []
  spawn(g, 'wraith', -1)
  act(g, 'wait')
  assert.equal(g.xp, 2)
  g.units = []
  const nymph = spawn(g, 'nymph', -1, { awake: true, hp: 1 })
  act(g, 'wait')
  assert.equal(g.supplies.ether, 0)
  assert.equal(nymph.snatch, 'ether')
  act(g, 'strike')
  assert.equal(g.supplies.ether, 1)
  const vampire = spawn(g, 'vampire', -1, { hp: 4 })
  act(g, 'wait')
  assert.ok(vampire.hp > 4)
})

test('ascent restores a looted floor without duplicating items, survives reload and ends at the entry portal', () => {
  let g = clearRoom()
  g.loot = [{ type: 'key', x: 0, z: -1 }]
  for (let i = 0; i < 4; i++) {
    if (!i) act(g, 'forward')
    g.z = -3
    g.key = true
    act(g, 'forward')
    g.units = []
  }
  assert.equal(g.floor, 5)
  assert.equal(Object.keys(g.past).length, 4)
  spawn(g, 'eye', -1, { boss: true, hp: 1 })
  g.next = 100
  act(g, 'strike')
  assert.ok(g.returning && g.key && !g.boss)
  assert.equal(g.status, 'play')
  while (g.floor > 1) {
    g = reload(g)
    const depth = g.floor
    g.x = 0
    g.z = -3
    g.dir = 0
    g.units = []
    act(g, 'forward')
    assert.equal(g.floor, depth - 1)
    assert.equal(g.past[g.floor], undefined)
    assert.ok(g.units.some((u) => u.awake))
  }
  assert.ok(!g.loot.some((o) => o.type === 'key'))
  g.x = 0
  g.z = -3
  g.dir = 0
  act(g, 'forward')
  assert.equal(g.status, 'won')
  assert.equal(g.deepest, 5)
})

test('a death records one local score and leaves a single reachable pack for a later adventurer', () => {
  const store = memory()
  const book = saveBook(store)
  const g = clearRoom()
  g.food = 0
  g.hp = 1
  act(g, 'wait')
  book.save(0, g)
  book.save(0, g)
  const { scores, grave } = saveBook(store).chronicle
  assert.equal(scores.length, 1)
  assert.equal(scores[0].score, score(g))
  assert.match(grave.cause, /Starvation/)
  const next = newGame(91, undefined, grave)
  const packs = next.loot.filter((i) => i.type === 'bones')
  assert.equal(packs.length, 1)
  assert.ok(next.tiles[id(packs[0].x, packs[0].z)])
})

test('the seeded population covers all species, loot appearances, caches and trap families at appropriate depths', () => {
  const species = new Set(),
    finds = new Set(),
    traps = new Set()
  for (let floor = 1; floor <= 5; floor++)
    for (let seed = 0; seed < 100; seed++) {
      const g = generate(seed, floor, floor === 5, monsters)
      for (const u of g.units) {
        species.add(u.type)
        if (bestiary[u.type]) assert.ok(bestiary[u.type].depth <= floor)
      }
      for (const item of g.loot)
        if (item.label) {
          finds.add(item.label)
          if (item.type === 'wand') assert.ok(item.charges >= 2 && item.charges <= 5)
        }
      for (const t of g.traps) traps.add(t.kind || 'rune')
      assert.ok(g.rooms.some((r) => r.den))
      assert.ok(g.secrets.some((s) => !s.exit))
      for (const s of g.secrets) for (const p of s.path) assert.ok(!g.tiles[id(p.x, p.z)])
    }
  assert.deepEqual(species, new Set(Object.keys(monsters)))
  assert.deepEqual(finds, new Set(Object.keys(labels)))
  assert.equal(traps.size, 6)
})

test('a spear reaches a third tile and a mace bypasses Ironclad resistance', () => {
  const g = clearRoom()
  const enemy = spawn(g, 'troll', -3, { elite: 'Ironclad', frozen: 10, hp: 80, max: 80 })
  act(g, 'strike')
  assert.equal(g.turn, 0)
  const weapon = award(g, () => 0.1, { slot: 'weapon', house: 'moon' })
  weapon.pattern = 4
  manage(g, 'equip', weapon.id)
  act(g, 'strike')
  assert.equal(g.turn, 1)
  const after = enemy.hp
  enemy.z = -2
  weapon.pattern = 1
  act(g, 'strike')
  assert.equal(after - enemy.hp, stats(g).power)
})

test('snare, gas, dart, pit and teleport traps each apply once and leave a playable tile', () => {
  for (const kind of ['snare', 'gas', 'dart', 'pit', 'warp']) {
    const g = clearRoom()
    if (kind === 'gas') spawn(g, 'slime', -2)
    const t = { x: 0, z: -1, kind, hidden: true }
    g.traps.push(t)
    act(g, 'forward')
    assert.ok(!g.traps.includes(t))
    assert.ok(g.tiles[id(g.x, g.z)])
    if (kind === 'snare') {
      act(g, 'forward')
      assert.equal(g.turn, 1)
      act(g, 'wait')
      act(g, 'wait')
      act(g, 'forward')
      assert.equal(g.z, -2)
    }
    if (kind === 'gas') assert.equal(g.hp, g.maxHp - 6)
    if (kind === 'dart') assert.ok(g.drain === 1 && g.poison > 0)
    if (kind === 'pit') assert.equal(g.floor, 2)
    if (kind === 'warp') assert.ok(Math.hypot(g.x, g.z + 1) >= 6)
  }
})

test('searching two tiles away reveals a dormant mimic before it gets a strike', () => {
  const g = clearRoom()
  const mimic = spawn(g, 'mimic', -2, { disguised: true })
  assert.equal(targets(g, 7).length, 0)
  act(g, 'search')
  assert.equal(targets(g, 7)[0], mimic)
  assert.equal(mimic.awake, false)
  assert.equal(g.hp, g.maxHp)
})

test('returning through a missing legacy floor does not refill chests or keys', () => {
  const g = clearRoom()
  g.floor = 2
  g.returning = true
  g.key = true
  g.z = -3
  act(g, 'forward')
  assert.equal(g.floor, 1)
  assert.ok(!g.loot.some((o) => ['chest', 'key', 'spring', 'scroll', 'sword'].includes(o.type)))
  assert.ok(g.tiles[id(g.x, g.z)])
  assert.ok(g.seen[id(g.x, g.z)])
})
