import { bestiary } from './bestiary.js'
import { vials, scrolls, wands } from './catalog.js'
// The entry hall has a hand-built 3D portal. Its two side doors are the
// only fixed connections. Everything beyond them is assembled from a seed.
export const id = (x, z) => x + ',' + z
export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export const chambers = {
  entry: { name: 'Portal Hall' },
  vault: { name: 'North Vault' },
  forge: { name: 'Cinder Forge', item: 'sword', enemies: ['skeleton', 'slime'] },
  library: { name: 'Forbidden Archive', item: 'scroll', enemies: ['eye', 'bat'] },
  spring: { name: 'Moonwell', item: 'spring', enemies: ['slime', 'bat'] },
  treasury: { name: 'Gilded Hoard', item: 'chest', enemies: ['skeleton', 'eye'] },
  crypt: { name: 'Bone Chapel', item: 'potion', enemies: ['skeleton', 'skeleton'] },
  roost: { name: 'Bat Roost', item: 'coin', enemies: ['bat', 'bat'] },
  cavern: { name: 'Amethyst Grotto', item: 'potion', enemies: ['slime', 'eye'] },
}
export function roomAt(g) {
  return g.rooms.find((r) => Math.abs(g.x - r.x) <= r.w && Math.abs(g.z - r.z) <= r.d)
}

// Each province favours a different floor plan. Classic seeds keep the
// original chamber distribution when no province is supplied.
const plans = [
  ['hall', 'octagon', 'cross', 'cloister', 'cloister'],
  ['hall', 'hall', 'hall', 'cross', 'octagon'],
  ['cross', 'octagon', 'octagon', 'hall', 'octagon'],
  ['cloister', 'cross', 'cloister', 'cross', 'hall'],
  ['cross', 'cross', 'cross', 'octagon', 'cloister'],
]
export function generate(seed, floor, boss, monsters, site) {
  const rand = random(Math.imul(seed, 0x9e3779b1) ^ Math.imul(floor, 0x85ebca6b))
  const roll = (n) => Math.floor(rand() * n)
  const shuffle = (list) => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = roll(i + 1)
      ;[list[i], list[j]] = [list[j], list[i]]
    }
    return list
  }
  const tiles = {},
    rooms = [],
    units = [],
    loot = [],
    traps = []
  // Isolate population rolls from map carving. Extra supplies and guard types
  // must never change the shape of an existing seed.
  const stock = random(Math.imul(seed, 0x27d4eb2d) ^ Math.imul(floor, 0x7feb352d))
  const pick = (pool) => pool[Math.floor(stock() * pool.length)]
  const routes = new Set()
  const carve = (x, z) => {
    tiles[id(x, z)] = true
  }
  const foe = (type, x, z, boss = false) => {
    const hp = monsters[type].hp + 2 * (floor - 1) + (boss ? 48 : 0)
    units.push({ type, x, z, hp, max: hp, boss, frozen: 0, awake: false, uid: units.length })
  }
  function room(kind, x, z, w, d, shape = 'hall') {
    const r = { kind, x, z, w, d, shape }
    rooms.push(r)
    for (let a = -w; a <= w; a++)
      for (let b = -d; b <= d; b++) {
        const ax = Math.abs(a),
          az = Math.abs(b)
        if (shape === 'octagon' && ax === w && az === d) continue
        if (shape === 'cross' && ax && az && (ax === w || az === d)) continue
        if (shape === 'cloister' && ax === 1 && az === 1) continue
        carve(x + a, z + b)
      }
    return r
  }

  // Put bends between room boundaries. Each corridor enters on a clear
  // axis, including in cruciform rooms and around the cloister's four piers.
  function connect(a, b, axis) {
    const other = axis === 'x' ? 'z' : 'x'
    const radius = axis === 'x' ? 'w' : 'd'
    const direction = Math.sign(b[axis] - a[axis])
    const gap = Math.abs(b[axis] - a[axis]) - a[radius] - b[radius] - 1
    const bend = a[axis] + direction * (a[radius] + 1 + roll(Math.max(1, gap)))
    const p = { ...a }
    function walk(key, to) {
      while (p[key] !== to) {
        p[key] += Math.sign(to - p[key])
        carve(p.x, p.z)
        routes.add(id(p.x, p.z))
      }
    }
    walk(axis, bend)
    walk(other, b[other])
    walk(axis, b[axis])
  }

  const entry = room('entry', 0, -2, 2, 2)
  for (let x = -2; x <= 2; x++) carve(x, 1)
  const vault = room('vault', roll(3) - 1, -17 + roll(3) - 1, 2, 2)
  const kinds = shuffle(['spring', 'forge', 'treasury', 'library', 'crypt', 'roost', 'cavern'])
  function chamber(x, z) {
    const kind = kinds.shift() || ['treasury', 'roost', 'crypt', 'cavern'][roll(4)]
    const shape = (plans[site] ?? ['hall', 'hall', 'octagon', 'cross', 'cloister'])[roll(5)]
    const square = site === 1 || shape === 'cloister' || shape === 'cross'
    const w = square ? 2 : 1 + roll(2)
    const d = square || w === 1 ? 2 : 1 + roll(2)
    return room(kind, x + roll(3) - 1, z + roll(3) - 1, w, d, shape)
  }

  const center = chamber(0, -9)
  const edges = [[center, vault, 'z']]
  const missingCorner = [0, 0, 1, -1][roll(4)]
  const bonusSide = roll(2) ? 1 : -1
  for (const s of [-1, 1]) {
    const near = chamber(s * 8, -1)
    const mid = chamber(s * 8, -9)
    connect({ ...entry, z: roll(2) ? -3 : 0 }, near, 'x')
    edges.push([near, mid, 'z'], [mid, center, 'x'])
    const wing = [near, mid]
    if (missingCorner !== s) {
      const north = chamber(s * 8, -17)
      wing.push(north)
      edges.push([mid, north, 'z'], [north, vault, 'x'])
    }
    if (s === bonusSide || rand() < 0.45) {
      const root = wing[roll(wing.length)]
      const annex = chamber(s * 16, root.z + roll(3) - 1)
      edges.push([root, annex, 'x'])
    }
  }
  // Grow a spanning tree from the vault, then restore a variable number
  // of unused links. The way out need not be the way in.
  const joined = new Set([vault])
  while (joined.size < rooms.length - 1) {
    const choices = edges.filter(([a, b]) => joined.has(a) !== joined.has(b))
    const link = choices[roll(choices.length)]
    connect(...link)
    joined.add(link[0])
    joined.add(link[1])
    edges.splice(edges.indexOf(link), 1)
  }
  shuffle(edges)
  const extraLinks = site === 1 ? edges.length : site === 3 ? 0 : roll(edges.length + 1)
  for (const link of edges.slice(0, extraLinks)) connect(...link)

  const flank = floor % 2 ? 1 : -1
  foe(['slime', 'bat', 'skeleton', 'eye', 'eye'][floor - 1], 0, -2)
  foe(floor > 2 ? 'slime' : 'bat', -flank, -3)
  foe(floor === 5 ? 'eye' : 'skeleton', flank, -3)
  loot.push({ type: 'chest', x: -flank, z: -2 })
  // A first, optional experiment in sight of the entrance.
  loot.push({ type: 'vial', label: pick(vials), x: flank, z: -2 })
  foe(boss ? 'eye' : 'skeleton', vault.x, vault.z + 1, boss)
  if (floor > 1) foe('eye', vault.x - 1, vault.z)
  if (!boss) loot.push({ type: 'key', x: vault.x, z: vault.z })

  for (const r of rooms.slice(2)) {
    const { item, enemies } = chambers[r.kind]
    const cells = []
    for (let x = r.x - r.w; x <= r.x + r.w; x++)
      for (let z = r.z - r.d; z <= r.z + r.d; z++) {
        if (tiles[id(x, z)] && (x !== r.x || z !== r.z)) cells.push({ x, z })
      }
    shuffle(cells)
    loot.push({ type: item, x: r.x, z: r.z })
    const guards = r.kind === 'roost' || (floor > 1 && rand() < 0.16 * floor) ? 2 : 1
    for (let i = 0; i < guards; i++) {
      const index = cells.findIndex((p) => Math.hypot(p.x, p.z) > 6)
      const [{ x, z }] = cells.splice(index, 1)
      let type = enemies[i]
      if (!i && r.kind === 'roost') type = 'thief'
      if (!i && r.kind === 'cavern') type = 'adder'
      if (!i && floor >= 2 && r.kind === 'forge') type = 'beetle'
      if (!i && floor >= 3 && r.kind === 'library') type = 'seer'
      if (i && floor >= 3 && r.kind !== 'roost') type = pick(['adder', 'beetle', 'bat', 'eye'])
      if (i && floor >= 4 && r.kind === 'treasury') type = 'seer'
      foe(type, x, z)
      if (r.kind === 'treasury' && !i) {
        // Leave the layout's random stream untouched when promoting a guard.
        const guard = units.at(-1)
        guard.elite = ['Ironclad', 'Hexproof', 'Hollow'][((seed + floor + guard.uid) >>> 0) % 3]
        guard.max += 5 + floor
        guard.hp = guard.max
      }
    }
    // Red pressure runes never occupy a one-tile passage. There is always
    // room to evade them or turn them against the inhabitants.
    if (['treasury', 'forge', 'crypt'].includes(r.kind)) {
      const places = cells.filter((p) => p.x !== r.x && p.z !== r.z && !routes.has(id(p.x, p.z)))
      traps.push(...places.slice(0, 1 + Number(floor > 2)))
    }
    if (r.kind === 'treasury') {
      const extra = cells.find((p) => !traps.includes(p))
      if (extra) loot.push({ ...extra, type: 'coin' })
    }
    const spot = cells.find((p) => !traps.includes(p) && !loot.some((o) => o.x === p.x && o.z === p.z))
    if (spot) {
      if (r.kind === 'treasury') loot.push({ ...spot, type: 'coffer' })
      else if (r.kind === 'spring' || r.kind === 'roost') loot.push({ ...spot, type: 'ration' })
      else if (r.kind === 'library' || r.kind === 'crypt')
        loot.push({ ...spot, type: 'folio', label: pick(scrolls) })
      else loot.push({ ...spot, type: 'vial', label: pick(vials) })
    }
  }
  const occupied = new Set(
    [...loot, ...traps, ...units, { x: 0, z: 0 }, { x: 0, z: -4 }].map((p) => id(p.x, p.z)),
  )
  const available = Object.keys(bestiary).filter((k) => bestiary[k].depth <= floor)
  const pool = []
  const drawSpecies = () => {
    if (!pool.length) pool.push(...available)
    return pool.splice(Math.floor(stock() * pool.length), 1)[0]
  }
  const annex = rooms.find((r) => Math.abs(r.x) >= 14)
  let supplyIndex = 0
  for (const r of rooms.slice(2)) {
    const inside = (p) => Math.abs(p.x - r.x) <= r.w && Math.abs(p.z - r.z) <= r.d
    const cells = []
    for (let x = r.x - r.w; x <= r.x + r.w; x++)
      for (let z = r.z - r.d; z <= r.z + r.d; z++)
        if (tiles[id(x, z)] && !occupied.has(id(x, z))) cells.push({ x, z })
    function place() {
      if (!cells.length) return
      const [p] = cells.splice(Math.floor(stock() * cells.length), 1)
      occupied.add(id(p.x, p.z))
      return p
    }
    const special = r === annex
    r.den = special
    r.dark = r.kind === 'crypt' || (special && floor > 1)
    // Replace generic room guards, leaving elite and signature encounters intact.
    for (const u of units.filter(inside)) {
      if (u.elite || !['bat', 'slime', 'skeleton', 'eye'].includes(u.type)) continue
      const type = drawSpecies()
      const hp = monsters[type].hp + 2 * (floor - 1)
      Object.assign(u, { type, hp, max: hp, disguised: type === 'mimic' })
    }
    const stockpile = place()
    if (stockpile) {
      const type = ['wand', 'quiver', 'band', 'vial', 'wand', 'folio', 'quiver'][supplyIndex++ % 7]
      const item = { ...stockpile, type }
      if (type === 'wand') Object.assign(item, { label: pick(wands), charges: 2 + Math.floor(stock() * 4) })
      if (type === 'vial') item.label = pick(vials)
      if (type === 'folio') item.label = pick(scrolls)
      loot.push(item)
    }
    if (special) {
      const treasure = place()
      if (treasure) loot.push({ ...treasure, type: 'cache' })
      for (let i = 0; i < 3; i++) {
        const p = place()
        if (!p) break
        const type = i === 0 && floor === 5 ? 'dragon' : drawSpecies()
        foe(type, p.x, p.z)
        Object.assign(units.at(-1), { sleeping: true, disguised: type === 'mimic' })
      }
    }
  }
  for (const [i, t] of traps.entries())
    if (i % 2 || (floor >= 3 && i > 0)) {
      t.kind = pick(boss ? ['snare', 'gas', 'warp', 'dart'] : ['snare', 'gas', 'warp', 'dart', 'pit'])
      t.hidden = true
    }
  const secrets = secretPassages(rooms, tiles, stock)
  return { tiles, rooms, units, loot, traps, secrets }
}

// Connect two already reachable chambers or carve a blind cache. Neither
// the key nor the return route ever requires a successful search.
function secretPassages(rooms, tiles, roll) {
  const found = []
  for (const r of rooms.slice(2)) {
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const mouth = { x: r.x + dx * r.w, z: r.z + dz * r.d }
      const path = []
      for (let i = 1; i <= 6; i++) {
        const x = mouth.x + i * dx,
          z = mouth.z + i * dz
        if (Math.abs(x) <= 3 && z >= -5) break
        if (tiles[id(x, z)]) {
          if (path.length) found.push({ path, mouth, exit: { x, z } })
          break
        }
        path.push({ x, z })
      }
      if (path.length === 6) found.push({ path: path.slice(0, 2), mouth })
    }
  }
  const out = []
  for (const shortcut of [true, false]) {
    const choices = found.filter(
      (s) =>
        !!s.exit === shortcut &&
        !out.some((o) =>
          o.path.some((p) => s.path.some((q) => Math.abs(p.x - q.x) + Math.abs(p.z - q.z) < 2)),
        ),
    )
    if (choices.length) out.push(choices[Math.floor(roll() * choices.length)])
  }
  return out
}
