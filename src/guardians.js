import { summon } from './regions.js'
import { breathLine } from './bestiary.js'

export const guardians = [
  ['Grave gaze', 'Twin graves', 'Leave the eye’s mark. Broken tombs raise the dead.'],
  ['Brass press', 'Rolling foundry', 'Step across the molten stripe. Hit the wheel to vent the room.'],
  ['High hymn', 'Last refrain', 'Leave the icy note. The final hymn chills even a narrow escape.'],
  ['Silver cut', 'Broken waltz', 'Dodge the diagonal. Shatter the silver seal to dispel doubles.'],
  ['Starfall', 'Total eclipse', 'Leave the beam. A second ray splits from the heart of the eclipse.'],
]
export const judgments = [
  [
    'King’s tax',
    'The mark consumes 12 gold.',
    (g) => {
      g.gold = Math.max(0, g.gold - 12)
    },
  ],
  [
    'Lean season',
    'The mark consumes 8 food.',
    (g) => {
      g.food = Math.max(0, g.food - 8)
    },
  ],
  [
    'Afterimage',
    'The mark distorts your sight.',
    (g) => {
      g.visions = 4
    },
  ],
  [
    'Foreclosure',
    'The mark breaks your ward.',
    (g) => {
      g.barrier = 0
    },
  ],
  [
    'No exit',
    'The mark binds you for one turn.',
    (g) => {
      g.snare = 2
    },
  ],
  [
    'Unpaid leave',
    'The mark drains 4 mana.',
    (g) => {
      g.mp = Math.max(0, g.mp - 4)
    },
  ],
]
export function judgment(g, u, log) {
  const rite = judgments[u.mortal]
  if (!rite) return
  rite[2](g)
  log(g, rite[1], 'hurt')
}
export const enraged = (u) => !!u.risen || u.hp * 2 <= u.max
export function pattern(g, u) {
  const site = g.road.site,
    second = enraged(u)
  const line = []
  function add(x, z) {
    if (g.tiles[x + ',' + z] && !line.some((c) => c.x === x && c.z === z)) line.push({ x, z })
  }
  const axis = (u.cycles || 0) % 2
  add(g.x, g.z)
  if (site === 0 && second) add(g.x + (axis ? 1 : -1), g.z)
  if (site === 1) for (let i = -3; i <= 3; i++) add(g.x + (axis ? i : 0), g.z + (axis ? 0 : i))
  if (site === 2 && second) for (const s of [-1, 1]) add(g.x + s, g.z)
  if (site === 3)
    for (let i = -2; i <= 2; i++) {
      add(g.x + i, g.z + (axis ? i : -i))
      if (second) add(g.x + i, g.z + (axis ? -i : i))
    }
  if (site === 4) {
    for (const p of breathLine(g, u).line) add(p.x, p.z)
    if (second) for (let i = -2; i <= 2; i++) add(g.x + i, g.z + i)
  }
  // Never cover every walkable cardinal exit, even in a narrow corridor.
  const exits = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]
    .map(([a, b]) => ({ x: g.x + a, z: g.z + b }))
    .filter((p) => g.tiles[p.x + ',' + p.z] && !g.units.some((v) => v.x === p.x && v.z === p.z))
  if (exits.length && exits.every((p) => line.some((q) => q.x === p.x && q.z === p.z)))
    line.splice(
      line.findIndex((p) => p.x === exits[0].x && p.z === exits[0].z),
      1,
    )
  return { x: g.x, z: g.z, line, rite: judgments[u.mortal]?.[0] || guardians[site][Number(second)], second }
}

// A wind-up spends the guardian's action. The normal damage and armor path
// resolves the mark on the following enemy turn. Free rotation never advances it.
export function guardianTurn(g, u, fx, log, canSee) {
  if (!u.boss || !g.road || u.cancelled || u.afraid) return false
  const site = g.road.site
  if (u.mark) {
    const mark = u.mark
    if (site === 0 && g.units.filter((v) => v.conjured).length < 3) summon(g, mark, 'skeleton', fx)
    if (site === 1 && mark.second) u.hp = Math.min(Math.floor(u.max / 2), u.hp + 3)
    if (site === 2 && (mark.second || (g.x === mark.x && g.z === mark.z)))
      g.chill = Math.max(g.chill || 0, 4)
    if (site === 3 && !g.units.some((v) => v.echo)) summon(g, mark, 'skeleton', fx, true)
    if (site === 4 && mark.second) g.mp = Math.max(0, g.mp - 2)
    return false
  }
  if (!canSee) return false
  if (enraged(u) && !u.risen) {
    u.risen = true
    u.cooldown = 0
    log(g, (u.title || 'The Last Iris') + ' enters phase II!', 'hurt')
    fx.push({ kind: 'phase', x: u.x, z: u.z })
  }
  if (u.cooldown > 0) {
    u.cooldown--
    return false
  }
  u.mark = pattern(g, u)
  u.cycles = (u.cycles || 0) + 1
  u.cooldown = enraged(u) ? 1 : 2
  log(g, u.mark.rite + '! Leave the red tiles.', 'hurt')
  fx.push({ kind: 'warning', x: u.x, z: u.z })
  return true
}
