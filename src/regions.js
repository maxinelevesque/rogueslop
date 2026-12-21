import { townState } from './roads.js'
import { chambers, id, random } from './generate.js'

export const domains = [
  {
    name: 'Saint’s cairn',
    action: 'Ring the bell',
    color: '#73ffc3',
    risk: 'Graves wake a Bone Knight.',
    boon: 'Quiet the graves and gain 6 ward.',
    lore: [
      'The dead clutch little brass bells. All their tongues have been cut out.',
      'Five names coat the stone. The sixth is still being carved.',
      'A root has grown through the coffin lid, curled around a silver bell.',
    ],
  },
  {
    name: 'Steam wheel',
    action: 'Turn valve',
    color: '#ff992f',
    risk: 'Orange grates erupt every third turn.',
    boon: 'Vent the room and scorch nearby foes.',
    lore: [
      'Palm prints in solid brass lead away from the throne.',
      'The gauge reads FULL. Someone has welded the needle there.',
      'The last shift signed out eighty years ago. The pistons kept time.',
    ],
  },
  {
    name: 'Choir bell',
    action: 'Sound the bell',
    color: '#5eeaff',
    risk: 'Flooded tiles chill you. Low tide lasts three turns.',
    boon: 'Drain the room and freeze nearby foes.',
    lore: [
      'A ship’s bell tolls under the choir stalls.',
      'The flood line rises exactly one note with each verse.',
      'Every page of the hymnal is dry except the last.',
    ],
  },
  {
    name: 'Silver glass',
    action: 'Shatter glass',
    color: '#ff85b9',
    risk: 'A red shard calls a hostile reflection.',
    boon: 'Dispel reflections and gain true sight.',
    lore: [
      'The dancers in the glass stop when you look away. Except one.',
      'The queen scratched her name backwards into the silver.',
      'A pair of slippers rests here. In the glass they are still dancing.',
    ],
  },
  {
    name: 'Folded arch',
    action: 'Cross the fold',
    color: '#cc91ff',
    risk: 'Violet rifts drain 2 MP. Arches shift every four turns.',
    boon: 'Cross to another arch.',
    lore: [
      'The sundial casts two shadows in a room without a sun.',
      'A staircase ends in a tiny, spinning constellation.',
      'An old map shows this room in three places at once.',
    ],
  },
]
const near = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.z - b.z)
const same = (a, b) => a.x === b.x && a.z === b.z
export const landmarks = (g) => g.rooms.flatMap((r) => (r.landmark ? [r.landmark] : []))
export const atLandmark = (g) => landmarks(g).find((p) => !p.used && same(p, g))
export const active = (g, p, turn = g.floorTurns) =>
  !p.used && (p.site === 1 ? (turn + p.beat) % 3 === 0 : p.site === 2 ? (turn + p.beat) % 6 < 3 : true)

// Attach the moving parts to rooms so lifts, travel and the return trip keep
// the exact state, including the phase of a tide.
export function decorate(floor, site, seed) {
  const dice = random(seed ^ 0x114faa)
  const free = (p) =>
    floor.tiles[id(p.x, p.z)] &&
    !same(p, floor) &&
    ![...floor.loot, ...(floor.traps || []), ...floor.units].some((q) => same(p, q))
  const choices = [floor.rooms[1], floor.rooms[2]]
  for (const sign of [-1, 1]) {
    const wing = floor.rooms.slice(3).filter((r) => Math.sign(r.x) === sign)
    if (wing.length) choices.push(wing[Math.floor(dice() * wing.length)])
  }
  for (const r of choices) {
    const cells = []
    for (let x = r.x - r.w; x <= r.x + r.w; x++)
      for (let z = r.z - r.d; z <= r.z + r.d; z++) if (free({ x, z })) cells.push({ x, z })
    if (!cells.length) continue
    const [point] = cells.splice(Math.floor(dice() * cells.length), 1)
    const axis = dice() < 0.5 ? 'x' : 'z'
    const danger = cells.filter((p) =>
      site === 1 ? p[axis] === r[axis] : site === 2 ? p.z >= r.z : near(p, r) === 1,
    )
    if (!danger.length && cells.length) danger.push(cells[0])
    r.landmark = {
      ...point,
      site,
      room: r.kind,
      beat: Math.floor(dice() * 6),
      lore: Math.floor(dice() * 3),
      danger: danger.slice(0, site === 2 ? 7 : site === 1 ? 5 : 2),
    }
  }
}
export function destination(g, p) {
  const exits = landmarks(g).filter((q) => q !== p && !q.used && !g.units.some((u) => same(u, q)))
  return exits[Math.floor(g.floorTurns / 4) % exits.length]
}
export function invokeLabel(g, p) {
  if (p.site !== 4) return domains[p.site].action
  const target = destination(g, p)
  return target ? 'Fold to ' + chambers[target.room].name : 'Arch blocked'
}
export function invoke(g, fx, log, hurt) {
  const p = atLandmark(g)
  if (!p) return 'Stand on a glowing seal.'
  const site = p.site
  if (site === 4) {
    const q = destination(g, p)
    if (!q || g.snare) return 'The fold is blocked.'
    g.x = q.x
    g.z = q.z
    fx.push({ kind: 'rebuild' })
    log(g, 'Space folds into the ' + chambers[q.room].name + '.', 'violet')
  } else {
    p.used = true
    if (site === 0) g.barrier += 6
    if (site === 3) g.sight = Math.max(g.sight || 0, 21)
    for (const u of [...g.units]) {
      if (site === 3 && u.echo) {
        hurt(g, u, u.hp, fx)
        continue
      }
      if (near(p, u) > 5) continue
      if (site === 1) hurt(g, u, 12, fx)
      if (site === 2 || u.boss) u.frozen = Math.max(u.frozen || 0, 2)
    }
    fx.push({ kind: ['aegis', 'bomb', 'frost', 'cast'][site] })
    log(g, domains[site].boon, 'ice')
  }
  if (!p.harvested) {
    p.harvested = true
    const town = townState(g)
    town.seals = (town.seals || 0) + 1
    g.shards = (g.shards || 0) + 1
    log(g, '+1 starshard for the town workshop.', 'gold')
  }
}
export function summon(g, source, type, fx, echo = false) {
  const candidates = [
    [-1, 0],
    [0, 1],
    [1, 0],
    [0, -1],
    [1, 1],
    [-1, -1],
    [1, -1],
    [-1, 1],
  ]
  for (const [dx, dz] of candidates) {
    const x = source.x + dx,
      z = source.z + dz
    if (!g.tiles[id(x, z)] || [g, g.gate, ...g.units, ...g.loot, ...g.traps].some((q) => same(q, { x, z })))
      continue
    const hp = echo ? Math.max(6, Math.ceil(g.maxHp / 3)) : 10 + g.road.site * 3
    const unit = {
      type,
      x,
      z,
      hp,
      max: hp,
      frozen: 0,
      awake: true,
      uid: (g.nextSummon = Math.max(g.nextSummon || 0, ...g.units.map((u) => u.uid)) + 1),
      echo,
      conjured: true,
    }
    g.units.push(unit)
    fx.push({ kind: 'summon', uid: unit.uid, x, z })
    return true
  }
  return false
}
export function groundTurn(g, fx, log, damage) {
  if (!g.road || !g.hp) return
  const stepped = fx.some((e) => e.kind === 'step')
  for (const p of landmarks(g)) {
    if (spent(p) || !active(g, p) || !p.danger.some((q) => same(g, q))) continue
    if (p.site === 1) {
      log(g, 'The grate erupts!', 'hurt')
      damage(g, 4, fx, { type: 'fire', title: 'Molten brass', hazard: true })
    } else if (stepped) {
      if (p.site === 2) {
        g.chill = Math.max(g.chill || 0, 4)
        log(g, 'High tide! The water chills you.', 'ice')
      } else if (p.site === 4) {
        g.mp = Math.max(0, g.mp - 2)
        log(g, 'The rift drinks 2 MP.', 'violet')
      } else if (!p.sprung && summon(g, g, 'skeleton', fx, p.site === 3)) {
        p.sprung = true
        log(
          g,
          p.site === 3 ? 'Your reflection steps out of the glass!' : 'A grave splits. Bones rise!',
          'hurt',
        )
      }
    }
  }
}
export const spent = (p) => p.used || p.sprung
export function terrainHint(g) {
  if (!g.road) return ''
  for (const p of landmarks(g)) {
    if (spent(p) || !p.danger.some((q) => same(g, q))) continue
    if (p.site === 1 && active(g, p, g.floorTurns + 1)) return 'Grate! Move'
    if (p.site === 2) return active(g, p) ? 'High tide' : 'Low tide'
  }
  return ''
}
export function landmarkStory(r) {
  const p = r?.landmark
  return p ? domains[p.site].lore[p.lore] : ''
}
