// The entry hall has a hand-built 3D portal. Its two side doors are the
// only fixed connections. Everything beyond them is assembled from a seed.
export const id = (x, z) => x + ',' + z
export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export const vials = ['amber', 'jade', 'lilac', 'azure']
export const scrolls = ['ash', 'rose', 'sun', 'mint']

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

export function generate(seed, floor, boss, monsters) {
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
    const shape = ['hall', 'hall', 'octagon', 'cross', 'cloister'][roll(5)]
    const square = shape === 'cloister' || shape === 'cross'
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
  for (const link of shuffle(edges).slice(0, roll(edges.length + 1))) connect(...link)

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
  return { tiles, rooms, units, loot, traps }
}
