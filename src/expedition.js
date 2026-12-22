import { region, townState, restoreFloor, storeFloor, completed, deliveries, retireValue } from './roads.js'
import { id, generate, random } from './generate.js'
import { traps } from './catalog.js'
import { hasRing, trueSight } from './survival.js'

const near = (p, q) => Math.max(Math.abs(p.x - q.x), Math.abs(p.z - q.z)) <= 1
export const nearbySecret = (g) => g.secrets.some((s) => near(s.mouth, g) || (s.exit && near(s.exit, g)))
export function dangerNear(g) {
  const trap = g.traps.find((t) => near(t, g) && (!t.hidden || trueSight(g)))
  if (trap) return traps[trap.kind || 'rune'] + ' nearby'
  if (nearbySecret(g)) return 'A draft in the stone'
  if (g.traps.some((t) => t.hidden && near(t, g))) return 'Uneven stone'
  return ''
}

export function search(g, fx, log, { all = false, passive = false } = {}) {
  let count = 0
  for (const t of g.traps)
    if (t.hidden && (all || near(t, g))) {
      t.hidden = false
      count++
      if (!all) log(g, 'Found a ' + traps[t.kind].toLowerCase() + '.', 'gold')
    }
  for (const u of g.units)
    if (u.disguised && (all || Math.hypot(u.x - g.x, u.z - g.z) <= 2)) {
      u.disguised = false
      count++
      log(g, 'Teeth under the lid! Mimic exposed.', 'hurt')
    }
  for (const s of [...g.secrets]) {
    if (!all && !near(s.mouth, g) && !(s.exit && near(s.exit, g))) continue
    g.secrets.splice(g.secrets.indexOf(s), 1)
    for (const p of s.path) g.tiles[id(p.x, p.z)] = g.seen[id(p.x, p.z)] = true
    if (!s.exit) g.loot.push({ ...s.path.at(-1), type: 'cache' })
    log(g, s.exit ? 'Secret passage opened!' : 'A hidden cache behind the wall!', 'gold')
    count++
    fx.push({ kind: 'rebuild' })
  }
  if (!count && !passive && !all) log(g, 'You search the surrounding tiles. Nothing hidden here.')
  if (count && !passive) fx.push({ kind: 'loot' })
}

export function relocate(g, actor, fx) {
  const spots = Object.keys(g.tiles)
    .map((k) => k.split(',').map(Number))
    .filter(
      ([x, z]) =>
        Math.hypot(x - g.x, z - g.z) >= 6 &&
        (x !== g.gate.x || z !== g.gate.z) &&
        ![...g.units, ...g.loot, ...g.traps].some((o) => o.x === x && o.z === z),
    )
  if (!spots.length) return false
  const dice = random(g.seed ^ Math.imul(g.turn + g.floor * 73, 0x7feb352d))
  const [x, z] = spots[Math.floor(dice() * spots.length)]
  Object.assign(actor, { x, z })
  if (actor === g) fx.push({ kind: 'rebuild' })
  else {
    actor.awake = false
    delete actor.mark
  }
  return true
}

const floorFields = [
  'tiles',
  'rooms',
  'loot',
  'units',
  'traps',
  'seen',
  'secrets',
  'visited',
  'floorTurns',
  'lit',
]
export function remember(g) {
  g.past[g.floor] = Object.fromEntries(floorFields.map((k) => [k, g[k] ?? (k === 'lit' ? false : 0)]))
}

// Saves made before the return journey only have their current floor. Regenerate
// missing maps from the seed, without replenishing already claimed rewards.
export function ascend(g, monsters, fx, log) {
  if (g.road && g.floor === 1) {
    const s = townState(g)
    s.secured = true
    s.stolen = !s.guardianSlain
    g.returning = false
    g.inTown = true
    g.poison = g.chill = g.snare = 0
    log(g, region(g).relic + ' returned to ' + region(g).town + '!', 'gold')
    fx.push({ kind: 'homecoming' })
    return
  }
  if (g.floor === 1) {
    g.status = 'won'
    log(g, 'You carry the Heart of the Iris into daylight!', 'gold')
    fx.push({ kind: 'level' })
    return
  }
  if (g.road) {
    storeFloor(g)
    restoreFloor(g, g.floor - 1)
    g.key = true
    g.dir = 2
    g.rust = 0
    if (g.floor % 2 === 0) g.rations++
  } else {
    g.floor--
    const saved = g.past[g.floor]
    delete g.past[g.floor]
    const floor = saved || {
      ...generate(g.seed, g.floor, false, monsters),
      loot: [],
      seen: {},
      visited: {},
      floorTurns: 0,
      lit: false,
    }
    Object.assign(g, floor, { boss: false, key: true, dir: 2, rust: 0 })
  }
  const vault = g.rooms.find((r) => r.kind === 'vault') || g.rooms[1]
  const candidates = Object.keys(g.tiles)
    .map((k) => k.split(',').map(Number))
    .filter(([x, z]) => ![...g.units, ...g.loot, ...g.traps, g.gate].some((o) => o.x === x && o.z === z))
    .sort(([x, z], [a, b]) => Math.hypot(x - vault.x, z - vault.z) - Math.hypot(a - vault.x, b - vault.z))
  const [x, z] = candidates.shift() || [vault.x, vault.z]
  Object.assign(g, { x, z })
  // The curse wakes the floor and opens shortcuts. New sentries start far
  // enough away to give the player a choice of routes.
  search(g, fx, log, { all: true, passive: true })
  for (const u of g.units) {
    u.awake = true
    delete u.mark
  }
  let next = Math.max(0, ...g.units.map((u) => u.uid)) + 1
  for (const type of ['wraith', 'griffin', 'vampire'].slice(0, g.floor < 3 ? 3 : 2)) {
    const pos = candidates.findIndex(([a, b]) => Math.hypot(a - x, b - z) > 8)
    if (pos < 0) break
    const [[a, b]] = candidates.splice(pos, 1)
    const hp = monsters[type].hp + 8 + (g.road ? g.road.site * 9 + Math.min(g.floor, 8) : 0)
    g.units.push({ x: a, z: b, type, uid: next++, hp, max: hp, awake: true, frozen: 0 })
  }
  log(
    g,
    'Reach the entry portal on floor ' + g.floor + '.' + (g.road && g.floor % 2 === 0 ? ' +1 ration.' : ''),
    'violet',
  )
  fx.push({ kind: 'descend' })
}

export function startEscape(g, fx, log) {
  g.returning = true
  g.key = true
  g.boss = false
  g.rations += 3
  g.food = Math.max(g.food, 85)
  g.poison = 0
  g.drain = 0
  for (const u of g.units) u.awake = true
  log(
    g,
    (g.road ? region(g).relic : 'Heart of the Iris') +
      ' recovered! +3 rations. Escape through the entry portal.',
    'gold',
  )
  fx.push({ kind: 'loot' })
}

export function score(g) {
  if (g.road) {
    const depths = g.road.towns.reduce((n, s) => n + s.deep, 0)
    return (
      (g.status === 'won' ? retireValue(g).total + 5000 : g.gold) +
      g.kills * 12 +
      depths * 150 +
      completed(g) * 1000 +
      g.road.towns.reduce((n, t) => n + (t.cleared ? 300 : 0) + (t.eclipse ? 1500 : 0), 0) +
      deliveries(g) * 250
    )
  }
  return (
    g.gold + g.kills * 12 + g.deepest * 150 + (g.returning ? 1000 : 0) + (g.status === 'won' ? 2500 : 0)
  )
}

export function leaveBones(g) {
  const grave = g.grave
  if (!grave || (grave.site ?? 0) !== (g.road?.site ?? 0) || grave.floor !== g.floor || g.returning) return
  const cells = Object.keys(g.tiles)
    .map((k) => k.split(',').map(Number))
    .filter(([x, z]) => ![g.gate, g, ...g.loot, ...g.traps, ...g.units].some((o) => o.x === x && o.z === z))
  cells.sort(
    ([a, b], [x, z]) => Math.hypot(a - grave.x, b - grave.z) - Math.hypot(x - grave.x, z - grave.z),
  )
  if (cells.length && grave.hero && g.road) g.rooms[0].ghost = { x: cells[0][0], z: cells[0][1] }
  if (cells.length) g.loot.push({ type: 'bones', x: cells[0][0], z: cells[0][1] })
}

export function drainStrength(g, log) {
  if (g.sanctuary || hasRing(g, 'strength')) return log(g, 'Your strength holds.', 'ice')
  g.drain = Math.min(4, g.drain + 1)
  log(g, 'Weakened! −' + g.drain + ' melee until restored.', 'hurt')
}
