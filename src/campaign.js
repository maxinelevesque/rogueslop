import {
  region,
  townState,
  newRoad,
  openRoad,
  rank,
  regionSeed,
  progress,
  restoreFloor,
  storeFloor,
  allHome,
  retreatBlock,
} from './roads.js'
import { levy } from './society.js'
import { discount } from './stories.js'
import { wonderFloor } from './marvels.js'
import { seedTerrain } from './alchemy.js'
import { decorate } from './regions.js'
import { generate } from './generate.js'
import { stats, award, lootDice, describe } from './equipment.js'

const floorSeed = (g) => regionSeed(g) ^ Math.imul(g.floor, 0x239b961b)

// Old landings retain their exact layout, monsters and rewards. Add seals only
// after unpacking the floor, and never re-roll one that has already been used.
export function ensureLandmarks(g) {
  if (g.road && g.rooms?.length >= 3 && !g.rooms.some((r) => r.landmark))
    decorate(g, g.road.site, floorSeed(g))
}

// The five encounter tiers are independent of the lift's floor numbers.
// Distinct seeds prevent the later tiers from repeating the same layout.
export function dungeonFloor(g, monsters) {
  const r = region(g),
    last = g.floor === r.depth
  const seed = floorSeed(g)
  const floor = generate(seed, rank(g), last, monsters, g.road.site)
  const extra =
    g.road.site * 7 +
    g.road.site ** 2 +
    Math.min(g.floor - 1, 6) * 2 +
    Math.max(0, Math.floor((g.floor - 7) * 0.6))
  const patrols = [
    ['slime', 'bat', 'skeleton', 'hobgoblin', 'eye'],
    ['orc', 'skeleton', 'beetle', 'troll', 'centaur'],
    ['ice', 'yeti', 'wraith', 'griffin', 'phantom'],
    ['medusa', 'centaur', 'vampire', 'griffin', 'snake'],
    ['wraith', 'seer', 'griffin', 'vampire', 'dragon'],
  ][g.road.site]
  for (const u of floor.units) {
    if (u.uid === 0) {
      u.type = patrols[(g.floor - 1) % patrols.length]
      u.max = monsters[u.type].hp + 2 * (rank(g) - 1)
    }
    if (u.boss) {
      u.type = r.sentinel
      u.title = r.guardian
      u.max = monsters[u.type].hp + 52
    }
    u.max += extra
    u.hp = u.max
  }
  // Alternate eligible sealed treasure types, with a floor off between them.
  floor.loot = floor.loot.filter((o) =>
    o.type === 'band' ? g.floor % 4 === 3 : o.type === 'coffer' ? g.floor % 4 === 1 : true,
  )
  if (last && !townState(g).secured) {
    const vault = floor.rooms.find((room) => room.kind === 'vault')
    floor.loot.push({ type: 'relic', name: r.relic, x: vault.x, z: vault.z })
  }
  if (g.floor === r.on) addErrand(floor, r)
  decorate(floor, g.road.site, seed)
  seedTerrain(floor, seed)
  wonderFloor(floor, seed, g.floor)
  return floor
}
function addErrand(floor, r) {
  const room = floor.rooms.find((room) => room.kind === r.room) || floor.rooms[1]
  const available = Object.keys(floor.tiles)
    .map((k) => k.split(',').map(Number))
    .filter(
      ([x, z]) => ![...floor.loot, ...floor.units, ...floor.traps].some((p) => x === p.x && z === p.z),
    )
    .sort(([x, z], [a, b]) => Math.hypot(x - room.x, z - room.z) - Math.hypot(a - room.x, b - room.z))
  const [x, z] = available[0]
  floor.loot.push({ type: 'errand', name: r.lost, x, z })
}

// An unfinished five-floor save can join the road while keeping its current
// floor, consumed rewards and any earlier floor snapshots.
export function joinRoad(g, monsters) {
  if (g.road || !['play', 'level'].includes(g.status)) return
  g.road = newRoad()
  const s = townState(g)
  s.deep = g.floor
  s.work = Math.min(g.kills, region(g).amount)
  for (let n = 1; n < g.floor; n++) {
    const f = g.past[n] || {
      ...generate(g.seed, n, false, monsters),
      loot: [],
      seen: {},
      visited: {},
      floorTurns: 0,
      lit: false,
    }
    s.floors[n] = { ...f, boss: false, key: true, x: 0, z: -4, dir: 2 }
  }
  g.past = {}
  const r = region(g)
  if (g.floor >= r.on) addErrand(g.floor === r.on ? g : s.floors[r.on], r)
  if (g.returning) s.guardianSlain = true
  if (g.boss && !g.returning) {
    const v = g.rooms.find((room) => room.kind === 'vault') || g.rooms[1]
    g.loot.push({ x: v.x, z: v.z, type: 'relic', name: r.relic })
  }
}

export function startVisit(g, n) {
  if (
    !g.inTown ||
    g.status !== 'play' ||
    g.returning ||
    !Number.isInteger(n) ||
    n < 1 ||
    n > townState(g).deep
  )
    return false
  if (n !== g.floor) {
    if (!townState(g).floors[n]) return false
    storeFloor(g)
    restoreFloor(g, n)
  }
  g.inTown = false
  return true
}
export function callLift(g) {
  if (!g.road || g.inTown || g.status !== 'play' || retreatBlock(g)) return false
  g.inTown = true
  return true
}
export function changeTown(g, n, makeFloor) {
  if (!g.inTown || g.returning || g.status !== 'play' || g.road.site === n || !openRoad(g, n)) return false
  storeFloor(g)
  g.road.site = n
  const s = townState(g)
  if (!restoreFloor(g, s.last || 1)) {
    g.floor = 1
    makeFloor(g)
  }
  return true
}
export function registerFloor(g) {
  if (g.road.towns[0].choice === 'self') g.barrier = Math.max(g.barrier, 5)
  const s = townState(g)
  if (g.hero.role === 'Ferryman' && g.floor > 1 && g.floor > s.deep) {
    g.oil++
    g.rations++
  }
  if (s.council === 1) g.barrier = Math.max(5, g.barrier)
  if (g.hero.role === 'Ranger' && g.floor > 1 && g.floor > s.deep) g.arrows += 2
  s.deep = Math.max(s.deep, g.floor)
  progress(g, 'depth', s.deep)
}
export function retire(g, log) {
  if (!g.inTown || g.status !== 'play' || !allHome(g)) return false
  g.status = 'won'
  log(g, 'Retired with the Amulet of Daybreak. The sun rises over all five towns.', 'gold')
  return true
}
export const market = {
  rations: ['Trail ration', 8, 1, 'ration', 'Restores 70 food when eaten.'],
  potions: ['Blood potion', 16, 1, 'ether', 'Heal and clear poison.'],
  arrows: ['Six arrows', 9, 6, 'quiver', 'For your shortbow.'],
  oil: ['Lantern oil', 7, 1, 'folio', 'Light a dark room for 30 turns.'],
  lenses: ['Lens', 18, 1, 'ring', 'Identify one unknown item.'],
  ether: ['Moon ether', 12, 1, 'ether', 'Refill your mana.'],
  bomb: ['Cinder bomb', 15, 1, 'bomb', 'Blast nearby creatures.'],
  aegis: ['Aegis salt', 14, 1, 'aegis', 'Block 8 damage.'],
  rest: ['Bed & supper', 12, 0, 'ration', 'Restore HP, mana and food. Clear poison and chill.'],
  kit: ['Guild commission', 65, 1, 'weapon', 'A rare piece made for this town. One per hero.'],
}
export const stock = (g) => [
  'rations',
  'potions',
  'arrows',
  'oil',
  'lenses',
  region(g).specialty,
  ...(townState(g).event === 2 ? [] : ['kit']),
]
export const commission = (g) => ['weapon', 'armor', 'ring', 'helm', 'amulet'][g.road.site]
export function localPrice(g, key) {
  return Math.ceil((market[key][1] * (100 - discount(townState(g)) - levy(g))) / 100)
}
export function purchase(g, key) {
  if (!g.inTown || g.status !== 'play' || !['rest', ...stock(g)].includes(key)) return
  const [name, , amount] = market[key]
  const price = localPrice(g, key)
  const s = townState(g)
  if (g.gold < price || (key === 'kit' && s.sold)) return
  if (key === 'rest') {
    const hero = stats(g)
    if (g.hp === hero.maxHp && g.mp === hero.maxMp && g.food === 120 && !g.poison && !g.chill) return
    g.hp = hero.maxHp
    g.mp = hero.maxMp
    g.food = 120
    g.skySteps = (g.skySteps || 0) + 80
    g.poison = g.chill = 0
  } else if (key === 'kit') {
    const gear = award(g, lootDice(g, g.road.site, 0, 655), {
      slot: commission(g),
      house: ['ember', 'thorn', 'moon', 'ember', 'moon'][g.road.site],
      minTier: 2,
    })
    s.sold = describe(gear).name
  } else if (Object.hasOwn(g.supplies, key)) g.supplies[key] += amount
  else g[key] += amount
  g.gold -= price
  return key === 'rest' ? 'You wake rested and well fed.' : (key === 'kit' ? s.sold : name) + ' packed.'
}
export function liftLabel(g) {
  if (g.side)
    return (
      g.side.name +
      (g.key ? ' · Cleared. Return by lift or portal.' : ' · Defeat the keeper in the north vault.')
    )
  return g.returning
    ? 'Carry ' + region(g).relic + ' to the entry portal.'
    : g.floor === region(g).depth
      ? townState(g).secured
        ? 'Vault cleared. Call the lift to return to town.'
        : 'Take the ' +
          region(g).relic +
          ' in the north vault. You can slip past ' +
          region(g).guardian +
          '.'
      : g.key
        ? 'Return to the entry portal to descend.'
        : 'Find the golden key in the north vault.'
}
