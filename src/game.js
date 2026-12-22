import {
  region,
  rank,
  progress,
  newRoad,
  campaignDepth,
  townState,
  restoreFloor,
  storeFloor,
  retreatBlock,
  carriers,
  enemyPower,
} from './roads.js'
import {
  dungeonFloor,
  ensureLandmarks,
  changeTown,
  startVisit,
  callLift,
  registerFloor,
  retire,
  joinRoad,
} from './campaign.js'
import { legendOf, earnedName, lot, legendTurn, undo, hatch } from './legends.js'
import { summon, invoke, groundTurn, landmarkStory } from './regions.js'
import { guardianTurn, judgment } from './guardians.js'
import { adventurer, allClasses as classes } from './saves.js'
import { provision, stats, award, describe, lootDice, worn } from './equipment.js'
import { bestiary, flying, inBlast, breathLine } from './bestiary.js'
import { wands, traps, weaponType } from './catalog.js'
import { report, meetRival, killer, crewTurn, haunt, villageLife } from './society.js'
import { enterVault, leaveVault, rewards } from './beyond.js'
import { prayer, judge } from './gods.js'
import { wonders, marvel, spread } from './marvels.js'
import { material, terrainTick, react, fieldTrick, collateral, brawl, lay } from './alchemy.js'
import { fire } from './projectiles.js'
import { search, ascend, startEscape, leaveBones, remember, relocate, drainStrength } from './expedition.js'
import { generate, chambers, id, roomAt } from './generate.js'
import {
  capacity,
  hasRing,
  wearing,
  ordinary,
  obscured,
  visionRange,
  canTrade,
  setDown,
  trueSight,
  digest,
  effects,
  findName,
  hunger,
  labels,
  meal,
  pouchCount,
  pouchSize,
  purify,
  underfoot,
} from './survival.js'
export { id, random } from './generate.js'
// One tile is one move. Orientation is independent of the turn clock.
export const dirs = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
]
export const floors = [
  'The Violet Crypt',
  'Ember Vaults',
  'The Drowned Halls',
  'Blood Cathedral',
  'The Last Iris',
]
export const monsters = {
  ...bestiary,
  slime: { name: 'Acid Slime', hp: 8, power: 2, xp: 4 },
  skeleton: { name: 'Bone Knight', hp: 13, power: 3, xp: 6 },
  bat: { name: 'Dusk Bat', hp: 6, power: 2, xp: 3 },
  thief: {
    name: 'Gilt Jackal',
    hp: 8,
    power: 1,
    xp: 5,
    trait: 'Steals gold and flees. Kill it to reclaim the coins.',
  },
  adder: {
    name: 'Glass Adder',
    hp: 9,
    power: 1,
    xp: 5,
    trait: 'Poisons on an unblocked bite. Drink a blood potion.',
  },
  beetle: {
    name: 'Rust Maw',
    hp: 14,
    power: 2,
    xp: 7,
    trait: 'Strips armor. Visit a forge or moonwell to mend it.',
  },
  seer: {
    name: 'Ash Seer',
    hp: 13,
    power: 3,
    xp: 9,
    trait: 'Marks your tile. Step away before the next turn ends.',
  },
  eye: { name: 'Void Eye', hp: 16, power: 4, xp: 8 },
}
export const gifts = [
  ['sword', 'Whetstone', 'Deal 2 more damage with every melee strike.'],
  ['bolt', 'Black Star', 'Spells deal 3 more damage. Gain 3 max mana.'],
  ['potion', 'Vital Blood', 'Gain 8 max health and heal 16 HP.'],
]
export const giftsFor = (g) =>
  g.road
    ? [
        ['sword', 'Whetstone', 'Gain 1 melee damage.'],
        ['bolt', 'Black Star', 'Gain 1 spell damage and 1 max mana.'],
        ['potion', 'Vital Blood', 'Gain 5 max HP and heal 10 HP.'],
      ]
    : gifts
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function newGame(seed = Math.floor(Math.random() * 4294967296), identity, grave, campaign = false) {
  const hero = adventurer(identity)
  const { hp, mp, power, magic } = classes.find((c) => c.name === hero.role)
  const g = {
    seed,
    floor: 1,
    turn: 0,
    kills: 0,
    level: 1,
    xp: 0,
    next: 12,
    gold: 0,
    hero,
    hp,
    maxHp: hp,
    mp,
    maxMp: mp,
    power,
    magic,
    potions: 3,
    messages: [],
    status: 'play',
    relics: [0, 0, 0],
  }
  if (grave) g.grave = grave
  provision(g)
  if (campaign) Object.assign(g, { road: newRoad(), inTown: true, gold: 30, rations: 2, food: 120 })
  makeFloor(g)
  log(g, 'Tap your portrait to choose a ring.', 'ice')
  return g
}
export const newCampaign = (seed, identity, grave) => newGame(seed, identity, grave, true)
export function continueCampaign(g) {
  joinRoad(g, monsters)
  ensureLandmarks(g)
  return g
}
export function townAction(g, action, n) {
  if (!g.road || !g.inTown || g.status !== 'play') return false
  if (action === 'outpost') {
    if (!enterVault(g, monsters)) return false
    reveal(g)
    log(g, g.side.name + ' · Defeat the keeper, then leave by the portal or lift.', 'gold')
    return true
  }
  if (action === 'travel') {
    if (!changeTown(g, n, makeFloor)) return false
    villageLife(g)
    return true
  }
  if (action === 'retire') return retire(g, log)
  if (action !== 'enter' || !startVisit(g, n)) return false
  // When emerging from the north arch, face back towards the square.
  const street = townState(g).street
  if (street?.x === 0 && street.z === -4 && street.dir === 0) street.dir = 2
  reveal(g)
  log(g, region(g).dungeon + ' · Floor ' + n + '. Use Field actions to return to town.', 'gold')
  return true
}
function makeFloor(g) {
  const boss = g.floor === campaignDepth(g)
  Object.assign(g, {
    ...(g.road ? dungeonFloor(g, monsters) : generate(g.seed, g.floor, boss, monsters)),
    x: 0,
    z: 0,
    dir: 0,
    seen: {},
    key: false,
    gate: { x: 0, z: -4 },
    boss,
    visited: {},
    floorTurns: 0,
    lit: false,
    light: 0,
  })
  g.deepest = Math.max(g.deepest, g.floor)
  if (g.road) {
    if (g.floor > 1 && g.floor > townState(g).deep && hatch(g))
      log(g, 'The egg cracks! An ash phoenix flies beside you.', 'gold')
    registerFloor(g)
  }
  leaveBones(g)
  if (g.road) meetRival(g)
  g.rust = 0
  reveal(g)
  if (g.road) {
    log(g, region(g).dungeon + ' · Floor ' + g.floor + ' of ' + region(g).depth + '.', 'violet')
    log(
      g,
      boss
        ? 'Take the ' + region(g).relic + ' in the vault. Fighting is optional.'
        : 'Find the golden key.',
      'gold',
    )
    return
  }
  log(g, 'You enter ' + floors[g.floor - 1] + '.', 'violet')
  log(g, boss ? 'Slay the Last Iris.' : 'Find the golden key.', 'gold')
}
export function clear(g, a, b) {
  const n = Math.ceil(distance(a, b) * 4)
  for (let i = 1; i < n; i++) {
    if (!g.tiles[id(Math.round(a.x + ((b.x - a.x) * i) / n), Math.round(a.z + ((b.z - a.z) * i) / n))])
      return false
  }
  return true
}
export function visible(g, u) {
  return distance(g, u) <= visionRange(g) && !obscured(g, u) && clear(g, g, u)
}
function reveal(g) {
  ensureLandmarks(g)
  const radius = visionRange(g)
  for (const u of g.units) if (distance(g, u) <= 6 && visible(g, u)) g.encounters[u.type] = true
  for (let x = g.x - 5; x <= g.x + 5; x++)
    for (let z = g.z - 5; z <= g.z + 5; z++)
      if (g.tiles[id(x, z)] && Math.hypot(x - g.x, z - g.z) <= radius && clear(g, g, { x, z }))
        g.seen[id(x, z)] = true
}
export function log(g, text, tone = 'plain') {
  g.messages.push({ text, tone })
  if (g.messages.length > 40) g.messages.shift()
}
export function nameOf(u) {
  if (u.rival) return u.rival + ' · Rank ' + u.promotions
  if (u.avenger) return 'Hand of ' + u.avenger
  if (u.collector) return 'The Auditor'
  if (u.echo) return 'Your reflection'
  return u.boss ? u.title || 'The Last Iris' : (u.elite ? u.elite + ' ' : '') + monsters[u.type].name
}
export const reach = (g) => (weaponType(worn(g, 'weapon')) === 'Spear' ? 3.01 : 2.01)
export const targets = (g, range, aimed = false) => {
  const [x, z] = dirs[g.dir]
  return g.units
    .filter((u) => {
      // A side-on enemy can be tapped in the wide third-person view. Automatic
      // targeting still picks a foe ahead, and neither can shoot behind a wall.
      const ahead = (u.x - g.x) * x + (u.z - g.z) * z
      return (ahead > 0 || (aimed && ahead === 0)) && distance(u, g) <= range && visible(g, u)
    })
    .sort((a, b) => distance(a, g) - distance(b, g))
}
export const supplies = {
  ether: ['Moon Ether', 'Refill mana.'],
  bomb: ['Cinder Bomb', 'Deal 12 damage within 3.5 tiles.'],
  aegis: ['Aegis Salt', 'Absorb the next 8 damage.'],
}

function findGear(g, dice, options, fx) {
  const item = award(g, dice, options)
  log(g, 'Found ' + describe(item).name + '!', item.tier >= 2 ? 'violet' : 'gold')
  if (!fx.some((e) => e.kind === 'loot')) fx.push({ kind: 'loot' })
}

function attack(g, u, bolt, fx) {
  const s = stats(g)
  const crit = lootDice(g, g.turn, u.uid, 99)() * 100 < s.crit
  const bonus = u.frozen ? s.shatter : 0
  const resist = bolt
    ? u.elite === 'Hexproof'
      ? 3
      : 0
    : u.elite === 'Ironclad' && weaponType(worn(g, 'weapon')) !== 'Mace'
      ? 2
      : 0
  const damage = Math.max(1, (bolt ? s.magic : s.power) + bonus - resist)
  if (crit || bonus)
    log(g, (crit ? 'Critical hit! ' : '') + (bonus ? 'Shatter +' + bonus + '!' : ''), 'ice')
  if (!bolt && g.artifact === 1) u.burning = Math.max(2, u.burning || 0)
  hurt(g, u, crit ? damage * 2 : damage, fx, crit)
  if (g.road && !bolt && u.hp <= 0 && g.hero.role === 'Reaver') g.hp = Math.min(s.maxHp, g.hp + 2)
}

function hurt(g, u, damage, fx, crit = false) {
  u.hp -= damage
  u.awake = true
  u.disguised = false
  if (visible(g, u)) g.encounters[u.type] = true
  fx.push({ kind: 'hit', uid: u.uid, amount: damage, crit, x: u.x, z: u.z })
  if (u.hp > 0) {
    log(g, nameOf(u) + ' takes ' + damage + ' damage.')
    return
  }
  g.units.splice(g.units.indexOf(u), 1)
  const s = stats(g)
  if (u.conjured) {
    fx.push({ kind: 'kill', uid: u.uid, x: u.x, z: u.z })
    log(g, nameOf(u) + ' dissolves into dust.', 'ice')
    return
  }
  const xp = monsters[u.type].xp + (u.elite ? 4 : 0)
  g.xp += xp
  g.gold += (g.road ? Math.ceil(xp / 2) : xp) + s.bonus
  if (u.snatch) {
    if (u.snatch === 'ration') g.rations++
    else if (u.snatch === 'potion') g.potions++
    else g.supplies[u.snatch]++
    log(g, 'Recovered your stolen ' + u.snatch + '.', 'gold')
  }
  if (u.stolen) {
    g.gold += u.stolen
    log(g, 'Recovered ' + u.stolen + ' stolen gold.', 'gold')
  }
  g.hp = Math.min(s.maxHp, g.hp + s.leech)
  g.mp = Math.min(s.maxMp, g.mp + s.siphon + (g.artifact === 2 && u.frozen ? 3 : 0))
  g.kills++
  log(g, nameOf(u) + ' slain! +' + xp + ' XP', 'gold')
  fx.push({ kind: 'kill', uid: u.uid, x: u.x, z: u.z })
  if (g.road) {
    if (g.hero.role === 'Seraph' && g.barrier < 18) g.barrier++
    rewards(g, u)
    if (u.rival) {
      g.gold += 45
      g.avenged = u.rival
      report(g, u.rival + ' defeated. A 45 gold bounty paid.')
    }
    if (u.collector) report(g, 'Auditor slain. Debt inexplicably remains.')
    if (u.boss) report(g, nameOf(u) + ' defeated by ' + g.hero.name + '.')
    earnedName(g, region(g).dungeon, log)
    progress(g, 'kills')
    if (u.elite) progress(g, 'elites')
    if (u.boss && g.side) log(g, 'The keeper is dead. Return to the portal or lift.', 'gold')
    if (u.boss && !g.side) {
      townState(g).guardianSlain = true
      if (!g.returning && !townState(g).secured)
        log(g, 'Guardian slain. Take the relic from the vault.', 'gold')
    }
    if (carriers.includes(u.type)) dropRation(g, u, fx)
  }
  if (u.boss) {
    if (!g.road) startEscape(g, fx, log)
  } else {
    const dice = lootDice(g, u.uid, 0, 17)
    if (u.elite && (!g.road || dice() < 0.45)) findGear(g, dice, { minTier: rank(g) >= 4 ? 3 : 2 }, fx)
    else if (u.uid === 0 && (!g.road || (g.road.site === 0 && g.floor === 1)))
      findGear(g, dice, { slot: 'armor', minTier: 1 }, fx)
    else if ((!g.road || !carriers.includes(u.type)) && dice() < (g.road ? 0.04 : 0.23)) {
      const gear = award(g, dice)
      if (
        distance(g.gate, u) &&
        !g.loot.some((o) => !distance(o, u)) &&
        !g.traps.some((o) => !distance(o, u))
      ) {
        g.gear.pop()
        const item = { type: 'gear', gear, x: u.x, z: u.z }
        g.loot.push(item)
        fx.push({ kind: 'drop', item })
        log(g, 'A foe dropped equipment.', 'gold')
      } else log(g, 'Found ' + describe(gear).name + '!', 'gold')
    }
  }
}

function dropRation(g, u, fx) {
  const p = [u, ...dirs.map(([dx, dz]) => ({ x: u.x + dx, z: u.z + dz }))].find(
    (p) =>
      g.tiles[id(p.x, p.z)] && distance(g.gate, p) && ![...g.loot, ...g.traps].some((o) => !distance(o, p)),
  )
  if (p) {
    const item = { type: 'ration', x: p.x, z: p.z }
    g.loot.push(item)
    fx.push({ kind: 'drop', item })
    log(g, nameOf(u) + ' dropped a ration.', 'heal')
  } else {
    g.rations++
    log(g, 'Recovered a ration.', 'heal')
  }
}
function takeFind(g, item, fx) {
  g.loot.splice(g.loot.indexOf(item), 1)
  fx.push({ kind: 'loot' })
  if (item.type === 'relic') {
    startEscape(g, fx, log)
  } else if (item.type === 'errand') {
    townState(g).found = true
    log(g, item.name + ' found. Bring it to ' + region(g).folk[2] + '.', 'gold')
  } else if (item.ward) {
    log(g, 'The Slumber ward crumbles to dust.', 'violet')
  } else if (item.type === 'gear') {
    g.gear.push({ ...item.gear, fresh: true })
    log(g, 'Packed ' + describe(item.gear).name + '.', 'gold')
  } else if (item.type === 'quiver') {
    g.arrows += 6
    log(g, 'Six arrows for your shortbow.', 'gold')
  } else if (item.type === 'cache' || item.type === 'bones') {
    g.rations++
    g.lenses++
    g.oil++
    g.gold += 12
    if (item.type === 'cache') progress(g, 'caches')
    const owner = g.grave?.hero?.name || 'A fallen adventurer'
    log(
      g,
      (item.type === 'bones' ? owner + ' left' : 'Cache found!') + ' a ration, lens, oil and 12 gold.',
      'gold',
    )
  } else if (item.type === 'coffer' || item.type === 'band') {
    const dice = lootDice(g, item.x, item.z, 84)
    const gear =
      g.road && item.type === 'coffer' && lootDice(g, item.x, item.z, 1059)() < 0.25
        ? lot(g, Math.floor(dice() * 8), award, dice)
        : award(g, dice, { minTier: 2, slot: item.type === 'band' ? 'ring' : undefined })
    gear.seal = 'unknown'
    gear.hexed = dice() < 1 / 3
    log(g, describe(gear).name + ' may be cursed. Inspect before wearing.', 'violet')
  } else {
    if (item.type === 'ration') g.rations++
    else {
      const entry = g.journal[item.label]
      entry.count++
      if (item.type === 'wand') entry.charges.push(item.charges)
    }
    log(g, findName(g, item) + ' packed in Supplies.', 'gold')
  }
}

function useFind(g, label, fx) {
  const entry = g.journal[label]
  entry.known = true
  delete entry.note
  entry.count--
  const [name, description] = effects[entry.effect]
  const bad = entry.effect === 'venom' || entry.effect === 'alarm'
  log(g, labels[label][0] + ' of ' + name + '! ' + description, bad ? 'hurt' : 'ice')
  switch (entry.effect) {
    case 'vitality':
      g.maxHp += 2
      g.hp = stats(g).maxHp
      g.poison = 0
      fx.push({ kind: 'heal' })
      break
    case 'venom':
      g.poison = 6
      break
    case 'strength':
      g.power++
      fx.push({ kind: 'level' })
      break
    case 'nectar':
      g.food = capacity
      g.mp = stats(g).maxMp
      fx.push({ kind: 'ether' })
      break
    case 'healing':
      g.hp = Math.min(stats(g).maxHp, g.hp + 18)
      g.blindness = 0
      fx.push({ kind: 'heal' })
      break
    case 'remedy':
      g.drain = g.poison = g.visions = g.blindness = 0
      fx.push({ kind: 'heal' })
      break
    case 'insight':
      g.xp = Math.max(g.xp, g.next)
      break
    case 'haste':
      g.haste = 3
      break
    case 'sight':
      g.sight = 35
      break
    case 'shadow':
      g.shadow = 8
      break
    case 'visions':
      g.visions = 14
      break
    case 'blindness':
      g.blindness = 8
      break
    case 'identify':
      g.lenses += 3
      break
    case 'enchant': {
      g.power++
      const weapon = g.gear.find((i) => i.id === g.worn.weapon)
      if (weapon?.seal) weapon.seal = 'safe'
      break
    }
    case 'temper':
      g.rust = 0
      g.plating += 5
      break
    case 'blink':
      relocate(g, g, fx)
      break
    case 'terror':
      for (const u of g.units)
        if (distance(g, u) <= 6 && !u.boss) {
          u.awake = true
          u.afraid = 6
        }
      break
    case 'light':
      g.lit = true
      g.blindness = 0
      break
    case 'banish': {
      const nearest = g.units
        .filter((u) => !u.boss && !u.elite && visible(g, u) && distance(g, u) <= 7)
        .sort((a, b) => distance(g, a) - distance(g, b))[0]
      if (nearest) {
        g.units = g.units.filter((u) => u.boss || u.elite || u.type !== nearest.type)
        log(g, monsters[nearest.type].name + ' banished from this floor.', 'gold')
        fx.push({ kind: 'rebuild' })
      } else log(g, 'No ordinary enemy in sight.')
      break
    }
    case 'sanctuary':
      g.barrier += 18
      g.sanctuary = 30
      break
    case 'atlas':
      search(g, fx, log, { all: true })
      g.seen = { ...g.tiles }
      fx.push({ kind: 'loot' })
      break
    case 'slumber':
      for (const u of g.units) if (distance(g, u) <= 6) u.frozen = Math.max(u.frozen, 4)
      fx.push({ kind: 'frost' })
      break
    case 'release':
      purify(g)
      g.barrier += 10
      fx.push({ kind: 'aegis' })
      break
    case 'alarm':
      for (const u of g.units) u.awake = true
      fx.push({ kind: 'miss' })
      break
  }
}

function survivalTurn(g, fx) {
  const before = hunger(g)
  digest(g)
  if (before !== hunger(g)) {
    const advice = {
      Hungry: 'Eat from Supplies.',
      Weak: '−2 melee. Eat soon!',
      Starving: 'Losing 1 HP per turn!',
    }
    log(g, hunger(g) + '! ' + advice[hunger(g)], 'hurt')
  }
  // Hunger and venom act internally. Neither armor nor Aegis can deflect them.
  for (const cause of ['Poison', 'Starvation']) {
    if (cause === 'Poison') {
      if (!g.poison) continue
      g.poison--
    } else if (g.food) continue
    g.hp--
    fx.push({ kind: 'ouch', amount: 1 })
    if (!g.hp) {
      g.status = 'dead'
      log(g, cause + ' claimed you.', 'hurt')
      return
    }
  }
}

function collect(g, fx, taking = false) {
  const item = g.loot.find((o) => distance(o, g) === 0)
  if (!item || !Object.hasOwn(ordinary, item.type) || (g.manual && !taking)) return
  g.loot.splice(g.loot.indexOf(item), 1)
  const dice = lootDice(g, item.x, item.z, 37)
  const supply = (key) => {
    g.supplies[key]++
    log(g, 'Found ' + supplies[key][0] + '.', 'ice')
  }
  fx.push({ kind: 'loot' })
  if (item.type === 'key') {
    g.key = true
    g.rations++
    log(g, 'Key and ration found! Return to the portal.', 'gold')
  } else if (item.type === 'potion') {
    g.potions++
    log(g, 'Found a healing potion.', 'heal')
    supply(dice() < 0.5 ? 'aegis' : 'bomb')
  } else if (item.type === 'sword') {
    if (g.rust) log(g, 'The forge restores your armor.', 'heal')
    g.rust = 0
    if (!g.road || !townState(g).forge) {
      g.power++
      if (g.road) townState(g).forge = true
      log(g, 'Forge steel! +1 melee damage.', 'gold')
    } else supply('bomb')
    if (!g.road || dice() < 0.18) findGear(g, dice, { slot: 'weapon', minTier: 1 }, fx)
  } else if (item.type === 'scroll') {
    if (!g.road || !townState(g).archive) {
      g.magic++
      g.maxMp += 2
      if (g.road) townState(g).archive = true
      log(g, 'Archive! +1 magic and +2 max mana.', 'ice')
    }
    g.mp = stats(g).maxMp
    g.lenses++
    log(g, 'Mana restored. +1 lens.', 'ice')
    if (!g.road || dice() < 0.14) findGear(g, dice, { slot: 'amulet' }, fx)
  } else if (item.type === 'spring') {
    g.hp = Math.min(stats(g).maxHp, g.hp + 12)
    g.mp = stats(g).maxMp
    fx.push({ kind: 'heal' })
    purify(g)
    g.drain = g.blindness = g.visions = g.chill = 0
    g.poison = 0
    log(g, 'Moonwell heals and clears poison, rust and curses.', 'heal')
    supply('ether')
  } else if (item.type === 'coin') {
    g.gold += 15
    log(g, 'Found a purse of 15 gold.', 'gold')
    if (roomAt(g)?.kind === 'roost' && (!g.road || dice() < 0.16)) findGear(g, dice, { slot: 'boots' }, fx)
  } else {
    const potion = !g.road || dice() < 0.35
    if (potion) g.potions++
    const coins = g.road ? 12 : 20
    g.gold += coins
    g.mp = stats(g).maxMp
    log(g, '+' + coins + ' gold, ' + (potion ? '+1 potion, ' : '') + 'mana filled!', 'gold')
    const entry = roomAt(g)?.kind === 'entry'
    if (!g.road || dice() < (entry ? 0.12 : 0.25))
      findGear(g, dice, { slot: entry ? 'helm' : undefined, minTier: entry ? 1 : 2 }, fx)
    supply(['ether', 'bomb', 'aegis'][Math.floor(dice() * 3)])
  }
}
function takeDamage(g, damage, fx, attacker) {
  const blocked = Math.min(g.barrier, damage)
  g.barrier -= blocked
  damage -= blocked
  if (blocked) log(g, 'Aegis absorbs ' + blocked + ' damage.', 'ice')
  if (!damage) return
  g.hp = Math.max(0, g.hp - damage)
  log(
    g,
    (attacker?.hazard ? attacker.title : attacker ? nameOf(attacker) : 'Blood rune') +
      ' hits you for ' +
      damage +
      '.',
    'hurt',
  )
  fx.push({ kind: 'ouch', uid: attacker?.uid, amount: damage, x: attacker?.x, z: attacker?.z })
  if (!g.hp) {
    g.status = 'dead'
    killer(g, attacker)
  }
}

function triggerRune(g, actor, fx) {
  const trap = g.traps?.find((p) => p.x === actor.x && p.z === actor.z)
  if (!trap) return
  g.traps.splice(g.traps.indexOf(trap), 1)
  if (actor !== g) {
    log(g, 'A foe triggers a ' + traps[trap.kind || 'rune'].toLowerCase() + '!', 'gold')
    if (trap.kind === 'warp') relocate(g, actor, fx)
    else if (trap.kind === 'gas' || trap.kind === 'snare') actor.frozen = 3
    else if (trap.kind === 'dart') actor.burning = 3
    else hurt(g, actor, 12, fx)
    return
  }
  if (trap.kind === 'warp') {
    relocate(g, g, fx)
    log(g, 'Teleport trap!', 'violet')
    return
  }
  if (trap.kind === 'dart') {
    g.poison = Math.max(4, g.poison)
    drainStrength(g, log)
    log(g, 'Poison dart! Drink a potion.', 'hurt')
    return
  }
  if (trap.kind === 'gas') {
    g.sleep = 2
    log(g, 'Sleeping gas! Foes get two extra turns.', 'hurt')
    return
  }
  if (trap.kind === 'snare') {
    g.snare = 3
    log(g, 'Bear trap! Fight or wait two turns.', 'hurt')
    return
  }
  if (trap.kind === 'pit' && !g.returning && !g.boss) {
    g.fall = true
    return
  }
  const damage = 4 - stats(g).warding
  if (!damage) log(g, 'Your boots dispel the rune!', 'ice')
  takeDamage(g, damage, fx)
}
function elements(fx) {
  return { hurt, damage: takeDamage, log, fx, inBlast }
}
function enemyTurn(g, fx, noise) {
  let s = stats(g)
  // Build a distance field once for all pursuing monsters.
  const steps = { [id(g.x, g.z)]: 0 },
    queue = [[g.x, g.z]]
  for (const [x, z] of queue)
    for (const [a, b] of dirs) {
      const key = id(x + a, z + b)
      if (g.tiles[key] && steps[key] === undefined) {
        steps[key] = steps[id(x, z)] + 1
        queue.push([x + a, z + b])
      }
    }
  // A distant sleeper starts hunting if the expedition lingers. Use the same
  // corridor distances as pursuit, so walls and switchbacks matter to sound.
  if (g.floorTurns % (45 - 3 * rank(g)) === 0) {
    const range = (u) => steps[id(u.x, u.z)]
    const hunter = g.units
      .filter((u) => !u.awake && !u.boss && range(u) > 6)
      .sort((a, b) => range(a) - range(b))[0]
    if (hunter) {
      hunter.awake = true
      log(g, 'Hunting footsteps echo in the distance.', 'violet')
    }
  }
  const ward = underfoot(g)?.ward
  if (noise) {
    let heard = 0
    for (const u of g.units) {
      if (!u.awake && steps[id(u.x, u.z)] <= 6) {
        heard++
        u.awake = true
      }
    }
    if (heard) log(g, 'The clatter wakes ' + heard + (heard === 1 ? ' foe!' : ' foes!'), 'hurt')
  }
  if (g.haste) return
  for (const u of [...g.units]) {
    if (u.hp <= 0) continue
    const type = u.cancelled ? 'plain' : u.type
    if (u.burning) {
      u.burning--
      hurt(g, u, 3, fx)
      if (u.hp <= 0) continue
    } else if (type === 'troll' && !u.frozen && (!u.boss || u.hp * 2 > u.max))
      u.hp = Math.min(u.max, u.hp + 2)
    if (u.thaw) u.thaw--
    if (g.road && u.frozen && u.boss) u.frozen = Math.min(u.frozen, 1)
    if (u.frozen > 0) {
      delete u.mark
      u.frozen--
      if (g.road && !u.frozen) u.thaw = 2
      continue
    }
    if (g.road && brawl(g, u, elements(fx))) continue
    if (u.slow && u.slow-- % 2 === 0) continue
    const dist = distance(g, u)
    if (!u.awake) {
      const temper = monsters[u.type].temper
      const radius = hasRing(g, 'stealth') ? 1.5 : temper === 'territorial' ? 2.5 : type === 'bat' ? 3 : 3.3
      if (type === 'mimic' && dist <= 1 && u.disguised && !trueSight(g)) {
        u.disguised = false
        log(g, 'The chest opens its jaws!', 'hurt')
      } else if (g.shadow || u.sleeping || temper === 'sleeping' || dist > radius || !clear(g, u, g))
        continue
      u.awake = true
    }
    u.disguised = false
    if (type === 'zombie' && g.turn % 2) continue
    if (type === 'yeti' && !u.roared) {
      u.roared = true
      for (const v of g.units) if (distance(u, v) < 6) v.awake = true
      log(g, 'A roar wakes the den!', 'hurt')
    }
    if (g.shadow && dist > 1 && !u.mark) continue
    if (guardianTurn(g, u, fx, log, dist <= 5 && clear(g, u, g))) continue
    if (!u.boss && type === 'medusa' && dist <= 4 && clear(g, u, g) && g.turn % 4 === 0 && !trueSight(g)) {
      g.visions = 8
      log(g, 'Medusa twists your sight!', 'violet')
      continue
    }
    const fleeing = u.stolen || u.snatch || u.afraid > 0
    if (u.afraid) u.afraid--
    if (fleeing) delete u.mark
    const blast = u.mark
    if (blast) {
      delete u.mark
      if (g.road) collateral(g, u, blast, elements(fx))
      if (!g.hp) return
      if (u.hp <= 0) continue
      if (!inBlast(blast, g)) {
        log(g, blast.rite ? 'Dodged ' + blast.rite + '!' : 'Fire scorches empty stone.', 'ice')
        continue
      }
      if (u.mortal != null) judgment(g, u, log)
    } else if (
      !u.boss &&
      !fleeing &&
      (type === 'seer' || type === 'dragon') &&
      dist <= 5 &&
      clear(g, u, g)
    ) {
      u.mark = type === 'dragon' ? breathLine(g, u) : { x: g.x, z: g.z }
      log(
        g,
        type === 'dragon' ? 'Dragon inhales! Sidestep the fire.' : 'Ash Seer marks your tile. Move now!',
        'hurt',
      )
      continue
    }
    const reach = type === 'centaur' ? 5 : type === 'eye' ? 3.1 : type === 'kestrel' ? 2 : 0
    const ranged = dist <= reach && clear(g, u, g) && (type === 'kestrel' || g.turn % 2 === 0)
    if (ward && dist <= 1 && !blast && !ranged && !fleeing) continue
    if (blast || (!fleeing && (dist <= 1 || ranged))) {
      const dmg =
        monsters[u.type].power +
        enemyPower(g) +
        (u.boss ? 2 : 0) +
        (blast ? (blast.second ? 7 : 5) : 0) +
        (u.echo ? Math.floor(s.power / 3) : 0) +
        (u.fury || 0) +
        (type === 'hobgoblin' && u.hp * 2 < u.max ? 3 : 0) +
        (type === 'griffin' ? 2 : 0)
      // Keep fractions between hits so even 5% armor matters against slimes.
      // Use integer hundredths so a save and reload never change the outcome.
      const guard = (g.armorRemainder ?? 0) + dmg * (type === 'griffin' ? Math.floor(s.armor / 2) : s.armor)
      g.armorRemainder = guard % 100
      const before = g.hp
      takeDamage(g, dmg - Math.floor(guard / 100), fx, u)
      if (g.hp && (blast || ranged) && legendOf(g, 4)) takeDamage(g, dmg - Math.floor(guard / 100), fx, u)
      if (!g.hp) return
      if (g.hp < before) {
        if (type === 'snake' || type === 'ant') drainStrength(g, log)
        if (type === 'wraith' && g.xp > 0) {
          g.xp = Math.max(0, g.xp - 3)
          log(g, 'The wraith drains experience!', 'hurt')
        }
        if (type === 'vampire') u.hp = Math.min(u.max, u.hp + before - g.hp)
        if (type === 'ice') {
          g.chill = 4
          log(g, 'Chilled! Mana recovery stopped.', 'ice')
        }
        if (type === 'fungus') {
          g.snare = 2
          log(g, 'Tendrils hold you in place. Strike!', 'hurt')
        }
        if (type === 'nymph') {
          const loot = ['ether', 'bomb', 'aegis'].find((k) => g.supplies[k])
          if (loot) {
            u.snatch = loot
            g.supplies[loot]--
          } else if (g.potions) {
            u.snatch = 'potion'
            g.potions--
          } else if (g.rations) {
            u.snatch = 'ration'
            g.rations--
          }
          if (u.snatch) log(g, 'Nymph stole your ' + u.snatch + '!', 'hurt')
        }
        if (type === 'thief' && g.gold) {
          u.stolen = Math.min(12, g.gold)
          g.gold -= u.stolen
          log(g, 'Jackal stole ' + u.stolen + ' gold! Catch it.', 'gold')
        } else if (type === 'adder') {
          g.poison = Math.max(g.poison, 4)
          log(g, 'Poisoned! Drink a blood potion.', 'hurt')
        } else if (type === 'beetle' && s.armor && g.rust < 15) {
          g.rust += Math.min(5, s.armor, 15 - g.rust)
          s = stats(g)
          log(g, 'Rust! −' + g.rust + '% armor until repaired.', 'hurt')
        }
      }
      if (u.elite === 'Hollow' && g.mp) {
        g.mp = Math.max(0, g.mp - 2)
        log(g, 'Hollow touch drains mana.', 'violet')
      }
      if (s.thorns) hurt(g, u, s.thorns, fx)
    } else {
      if (type === 'fungus') continue
      for (let step = 0; step < (type === 'emu' ? 2 : 1); step++) {
        let best = steps[id(u.x, u.z)],
          dest
        for (const [a, b] of dirs) {
          const x = u.x + a,
            z = u.z + b,
            d = steps[id(x, z)]
          if (d && (fleeing ? d > best : d < best) && !g.units.some((v) => v.x === x && v.z === z)) {
            dest = { x, z }
            best = d
          }
        }
        if (dest) {
          Object.assign(u, dest)
          if (!flying(type)) triggerRune(g, u, fx)
          if (u.hp <= 0 || u.frozen || !u.awake) break
        }
      }
    }
  }
}
export function choose(g, i) {
  if (g.status !== 'level' || !gifts[i]) return
  if (i === 0) g.power += g.road ? 1 : 2
  if (i === 1) {
    g.magic += g.road ? 1 : 3
    g.maxMp += g.road ? 1 : 3
    g.mp = stats(g).maxMp
  }
  if (i === 2) {
    g.maxHp += g.road ? 5 : 8
    g.hp = Math.min(stats(g).maxHp, g.hp + (g.road ? 10 : 16))
  }
  g.relics[i]++
  g.status = 'play'
  log(g, gifts[i][1] + ' acquired.', 'violet')
}
export function act(g, action, uid) {
  const fx = []
  if (g.status !== 'play' || g.inTown) return fx
  const s = stats(g)
  const fail = (text) => {
    log(g, text)
    return [{ kind: 'miss' }]
  }
  if (action === 'lift' && g.road) {
    if (!callLift(g)) return fail(retreatBlock(g))
    if (g.side) leaveVault(g)
    villageLife(g)
    log(g, 'You return to ' + region(g).town + '.', 'gold')
    return [{ kind: 'town' }]
  }
  if (action === 'left' || action === 'right') {
    g.dir = (g.dir + (action === 'left' ? 3 : 1)) % 4
    return [{ kind: 'turn' }]
  }
  if (action === 'rewind') {
    if (!undo(g)) return fail('No safe step to retrace.')
    reveal(g)
    log(g, 'Your footsteps run backwards.', 'ice')
    return [{ kind: 'rebuild' }]
  }
  const previous = { x: g.x, z: g.z, turn: g.turn + 1 }
  const offset = ['forward', 'east', 'back', 'west'].indexOf(action)
  if (offset !== -1) {
    const [a, b] = dirs[(g.dir + offset) % 4]
    const x = g.x + a,
      z = g.z + b
    if (g.snare && !g.units.some((u) => u.x === x && u.z === z))
      return fail('Caught! Fight or wait to break free.')
    if (!g.tiles[id(x, z)]) return fail('A solid wall blocks your path.')
    const u = g.units.find((v) => v.x === x && v.z === z)
    if (u) {
      fx.push({ kind: 'swing' })
      attack(g, u, false, fx)
    } else {
      g.x = x
      g.z = z
      fx.push({ kind: 'step' })
      if (
        material(g, g) === 'ice' &&
        g.tiles[id(x + a, z + b)] &&
        !g.units.some((v) => v.x === x + a && v.z === z + b) &&
        ![...g.traps, ...g.loot, g.gate].some((v) => v.x === x && v.z === z)
      ) {
        g.x += a
        g.z += b
        log(g, 'You slide across the ice.', 'ice')
      }
      const room = roomAt(g)
      if (room?.kind && room.kind !== 'entry' && !g.visited[id(room.x, room.z)]) {
        g.visited[id(room.x, room.z)] = true
        if (room.kind === 'crypt') progress(g, 'chapels')
        if (room.wonder != null) log(g, wonders[room.wonder][0] + '! Check Field actions.', 'gold')
        if (room.landmark) log(g, landmarkStory(room), 'gold')
        log(g, chambers[room.kind].name + ' discovered.', 'violet')
        if (room.den) log(g, 'Sleeping den. Take loot at your peril.', 'gold')
        if (room.dark && !g.lit && !g.light) log(g, 'Dark chamber. Use oil in Field actions.', 'violet')
      }
      collect(g, fx)
      if (hasRing(g, 'watch')) search(g, fx, log, { passive: true })
      triggerRune(g, g, fx)
      reveal(g)
    }
  } else if (g.road && ['pour', 'kick', 'spark', 'exchange'].includes(action)) {
    const error = fieldTrick(g, action, elements(fx))
    if (error) return fail(error)
    if (action === 'exchange') {
      triggerRune(g, g, fx)
      reveal(g)
    }
  } else if (['miracle', 'offer', 'abjure'].includes(action) && g.road) {
    const error = prayer(g, action, { ...elements(fx), stats })
    if (error) return fail(error)
  } else if (action === 'marvel' && g.road) {
    const error = marvel(g, fx, log)
    if (error) return fail(error)
    reveal(g)
  } else if (action === 'invoke') {
    const error = invoke(g, fx, log, hurt)
    if (error) return fail(error)
    reveal(g)
  } else if (action === 'search') {
    search(g, fx, log)
  } else if (action === 'lantern') {
    if (!g.oil || g.light > 0 || g.lit) return fail('No oil needed or available.')
    g.oil--
    g.light = 31
    log(g, 'Lantern lit for 30 turns.', 'gold')
    fx.push({ kind: 'loot' })
  } else if (action === 'shoot' || /^(throw|zap|hurl)-/.test(action)) {
    const error = fire(
      g,
      action,
      fx,
      {
        targets,
        hurt,
        log,
        clear,
        distance,
        impact: (p, k) => {
          if (!g.road) return
          if (k === 'venom') lay(g, p, 'gas', 5)
          if (k === 'nectar') lay(g, p, 'water')
          if (['lightning', 'fire', 'frostRay'].includes(k))
            react(g, p, k === 'frostRay' ? 'ice' : k, elements(fx))
        },
      },
      uid,
    )
    if (error) return fail(error)
  } else if (action.startsWith('leave-')) {
    const gear = g.gear.find((i) => i.id === Number(action.slice(6)))
    if (!gear || wearing(g, gear) || gear.pinned) return fail('Select an unlocked spare.')
    if (underfoot(g) || !distance(g.gate, g)) return fail('Find an empty tile.')
    g.gear.splice(g.gear.indexOf(gear), 1)
    const item = { x: g.x, z: g.z, type: 'gear', gear }
    g.loot.push(item)
    fx.push({ kind: 'drop', item })
    log(g, 'Left ' + describe(gear).name + ' here.')
  } else if (action.startsWith('swap-')) {
    const label = action.slice(5)
    if (!canTrade(g, label)) return fail('Choose another find to exchange.')
    const item = underfoot(g)
    setDown(g, label, fx)
    takeFind(g, item, fx)
  } else if (action === 'take') {
    const item = underfoot(g)
    if (!item) return fail('Nothing here to take.')
    if (item.label && !item.ward && pouchCount(g) >= pouchSize)
      return fail('Pouch full. Use Supplies to trade or use a find.')
    if (Object.hasOwn(ordinary, item.type)) collect(g, fx, true)
    else takeFind(g, item, fx)
  } else if (action === 'eat') {
    if (!g.rations) return fail('No rations left.')
    if (g.food > capacity - meal) return fail('Still full. Eat at 50 food or less.')
    g.rations--
    g.food += meal
    log(g, 'You eat a ration. +' + meal + ' food.', 'heal')
    fx.push({ kind: 'heal' })
  } else if (action.startsWith('drop-')) {
    const label = action.slice(5)
    if (!Object.hasOwn(labels, label) || !g.journal[label].count) return fail('None left.')
    if (g.loot.some((o) => !distance(o, g)) || !distance(g.gate, g))
      return fail('Move to an empty tile to drop it.')
    const item = setDown(g, label, fx)
    if (item.ward) log(g, 'Slumber ward blocks melee while you stand here.', 'ice')
    else log(g, 'Left ' + findName(g, item) + ' on the floor.')
  } else if (action.startsWith('try-')) {
    const label = action.slice(4)
    if (!Object.hasOwn(labels, label) || !g.journal[label].count) return fail('None left.')
    if (wands.includes(label)) return fail('Aim a wand with Zap.')
    useFind(g, label, fx)
  } else if (action === 'strike' || action === 'bolt') {
    const bolt = action === 'bolt'
    if (bolt && g.mp < 3) return fail('Need 3 mana. Wait to recharge.')
    const options = targets(g, bolt ? 7 : reach(g), uid !== undefined)
    const u = uid === undefined ? options[0] : options.find((o) => o.uid === uid)
    if (!u) return fail(bolt ? 'No visible enemy ahead.' : 'Out of reach. Move closer.')
    if (bolt) g.mp -= 3
    fx.push({ kind: bolt ? 'cast' : 'swing' })
    attack(g, u, bolt, fx)
    if (bolt && u.hp > 0 && legendOf(g, 4)) attack(g, u, true, fx)
  } else if (action === 'goldstorm') {
    if (g.gold < 30) return fail('Goldstorm needs 30 gold.')
    const list = g.units.filter((u) => distance(u, g) <= 6 && clear(g, u, g))
    if (!list.length) return fail('No foes in Goldstorm range.')
    g.gold -= 30
    fx.push({ kind: 'goldstorm' })
    for (const u of list) hurt(g, u, 24, fx)
    log(g, 'Goldstorm! The coins demand blood.', 'gold')
  } else if (action === 'frost') {
    if (g.mp < 5) return fail('Need 5 mana. Wait to recharge.')
    const list = g.units.filter((u) => distance(u, g) <= 3.5 && clear(g, u, g))
    const pools = Object.entries(g.rooms[0].ground || {})
      .filter(([, v]) => v.kind === 'water')
      .map(([k]) => {
        const [x, z] = k.split(',').map(Number)
        return { x, z }
      })
      .filter((p) => distance(g, p) <= 3.5 && clear(g, g, p))
    if (!list.length && !pools.length) return fail('No enemies or floods in frost range.')
    for (const p of pools) react(g, p, 'ice', elements(fx))
    g.mp -= 5
    fx.push({ kind: 'frost' })
    for (const u of list) {
      if (!g.road || (!u.thaw && !u.frozen)) u.frozen = (g.road ? 2 : 3) + s.freeze
      const cold = g.road ? Math.max(2, Math.floor(s.magic * 0.56)) : s.magic - 5
      hurt(g, u, (legendOf(g, 4) ? 2 : 1) * Math.max(1, cold - (u.elite === 'Hexproof' ? 3 : 0)), fx)
    }
    log(
      g,
      g.road && list.some((u) => u.thaw)
        ? 'Recently thawed foes resist freezing.'
        : 'Frost Nova freezes nearby foes!',
      'ice',
    )
  } else if (Object.hasOwn(supplies, action)) {
    if (!g.supplies[action]) return fail('None left.')
    if (action === 'ether') {
      if (g.mp === s.maxMp) return fail('Mana is full.')
      g.mp = s.maxMp
      fx.push({ kind: 'ether' })
      log(g, 'Moon Ether restores your mana.', 'ice')
    } else if (action === 'aegis') {
      if (g.barrier) return fail('Aegis is already active.')
      g.barrier = 8
      fx.push({ kind: 'aegis' })
      log(g, 'Aegis shields you for 8 damage.', 'ice')
    } else {
      const near = g.units.filter((u) => distance(u, g) <= 3.5 && clear(g, u, g))
      if (!near.length) return fail('No enemies in blast range.')
      fx.push({ kind: 'bomb' })
      for (const u of near) hurt(g, u, 12, fx)
      for (const u of near) react(g, u, 'fire', elements(fx))
    }
    g.supplies[action]--
  } else if (action === 'potion') {
    if (!g.potions) return fail('No potions left.')
    if (g.hp === s.maxHp && !g.poison) return fail('Already at full health.')
    if (g.poison) log(g, 'Blood potion cures poison.', 'heal')
    g.poison = 0
    g.potions--
    const amount = Math.min(s.maxHp - g.hp, 16 + s.medicine)
    g.hp += amount
    log(g, 'Restored ' + amount + ' health.', 'heal')
    fx.push({ kind: 'heal' })
  } else if (action === 'wait') {
    const rest =
      g.food > 35 &&
      !g.poison &&
      g.hp < s.maxHp &&
      !g.units.some((u) => distance(u, g) < 5 && clear(g, g, u))
    if (rest) g.hp++
    log(
      g,
      rest ? 'Rested for 1 HP.' : g.chill ? 'Waiting for the chill to pass.' : 'You wait and recover mana.',
      'ice',
    )
  } else return fx
  const moved = fx.some((e) => e.kind === 'step')
  if (moved && legendOf(g, 5)) g.rooms[0].lastStep = previous
  g.turn++
  if (g.road && g.hp) legendTurn(g, moved ? previous : null, { ...elements(fx), summon })
  g.floorTurns = (g.floorTurns ?? 0) + 1
  if (!g.chill && !['bolt', 'frost', 'spark', 'exchange'].includes(action))
    g.mp = Math.min(s.maxMp, g.mp + (action === 'wait' ? 3 : 1))
  if (g.status !== 'play') return fx
  survivalTurn(g, fx)
  groundTurn(g, fx, log, takeDamage)
  if (g.road && g.hp) {
    if (g.companion) crewTurn(g, { fx, hurt, stats, log })
    haunt(g, action, fx, log)
  }
  if (g.faith) judge(g, action, previous, { log, fx, summon })
  if (g.hp) spread(g, fx, log, summon)
  if (g.road && g.hp) terrainTick(g, elements(fx))
  if (g.status !== 'play') return fx
  if (g.side && offset !== -1 && !distance(g, g.gate)) {
    leaveVault(g)
    villageLife(g)
    return [{ kind: 'town' }]
  }
  if (g.returning && !distance(g, g.gate)) {
    ascend(g, monsters, fx, log)
    if (g.inTown && g.road) {
      report(g, g.hero.name + ' delivers the ' + region(g).relic + '.')
      villageLife(g)
    }
    reveal(g)
    return fx
  }
  if (
    ((!distance(g, g.gate) && (!g.road || offset !== -1)) || g.fall) &&
    !g.side &&
    g.floor < campaignDepth(g) &&
    !g.returning
  ) {
    if (g.key || g.fall) {
      if (g.road) storeFloor(g)
      else remember(g)
      const falling = g.fall
      delete g.fall
      if (g.road && restoreFloor(g, g.floor + 1)) {
        reveal(g)
        return [{ kind: 'descend' }]
      }
      g.floor++
      if (!falling) g.hp = Math.min(s.maxHp, g.hp + 10)
      g.mp = s.maxMp
      makeFloor(g)
      if (falling) log(g, 'Trapdoor! You tumble down a floor.', 'hurt')
      return [{ kind: 'descend' }]
    }
    log(g, 'Portal sealed. Search the north vault.', 'gold')
  }
  if (hasRing(g, 'regen') && g.turn % 5 === 0 && g.food) g.hp = Math.min(s.maxHp, g.hp + 1)
  enemyTurn(g, fx, action === 'take' || action.startsWith('swap-'))
  while (g.sleep && g.status === 'play') {
    g.sleep--
    enemyTurn(g, fx, false)
  }
  for (const k of [
    'blindness',
    'haste',
    'light',
    'sight',
    'shadow',
    'visions',
    'sanctuary',
    'snare',
    'chill',
  ])
    if (g[k]) g[k]--
  reveal(g)
  if (g.status === 'play' && g.xp >= g.next) {
    g.xp -= g.next
    g.next += g.road ? 12 : 5
    g.level++
    g.status = 'level'
    fx.push({ kind: 'level' })
  }
  return fx
}
