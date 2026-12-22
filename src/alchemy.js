import { id, random } from './generate.js'

export const surfaces = {
  oil: ['Lamp oil', '#c581ed'],
  fire: ['Wildfire', '#ff6829'],
  water: ['Flood', '#31bddd'],
  ice: ['Ice', '#aaffff'],
  gas: ['Venom cloud', '#91de41'],
  cask: ['Oil cask', '#f19a40'],
  spore: ['Blast caps', '#ff4295'],
  crust: ['Thin shale', '#ac8574'],
  pit: ['Sinkhole', '#452737'],
  steam: ['Steam', '#ededff'],
}
const steps = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
]
const key = (p) => id(p.x, p.z)
const shift = (p, i) => ({ x: p.x + steps[i][0], z: p.z + steps[i][1] })
const near = (p) => steps.map((_, i) => shift(p, i))
export const ground = (g) => (g.rooms[0].ground ??= {})
export const material = (g, p) => g.rooms[0].ground?.[key(p)]?.kind
export function lay(g, p, kind, life) {
  if (!g.tiles[key(p)] || key(p) === key(g.gate || { x: 0, z: -4 })) return
  ground(g)[key(p)] = life ? { kind, life } : { kind }
}
// One sparse record per affected tile. The room travels in the ordinary
// floor snapshot, including the remaining lifetime of each reaction.
export function seedTerrain(g, seed) {
  const dice = random(seed ^ 0x1cede)
  const unavailable = new Set(
    [
      ...g.units,
      ...g.loot,
      ...g.traps,
      ...g.rooms.flatMap((r) => (r.landmark ? [r.landmark, ...r.landmark.danger] : [])),
    ].map(key),
  )
  for (const [i, r] of g.rooms.entries()) {
    if (i === 1 || i === 2) continue
    const kind =
      i === 0
        ? 'cask'
        : { spring: 'water', forge: 'cask', crypt: 'spore', cavern: 'crust', roost: 'oil' }[r.kind]
    if (!kind) continue
    const p = { x: r.x + (dice() < 0.5 ? -1 : 1) * Math.max(1, r.w - 1), z: r.z + 1 }
    if (!i) {
      p.x = 2
      p.z = -1
    }
    for (const q of [p, ...(i ? near(p).slice(0, 3) : [])]) {
      if (!unavailable.has(key(q)) && !material(g, q))
        lay(g, q, q === p ? kind : kind === 'cask' ? 'oil' : kind)
    }
  }
}
function cluster(g, p, kinds) {
  const queue = [p],
    found = new Map()
  for (const q of queue) {
    if (found.has(key(q)) || !kinds.includes(material(g, q))) continue
    found.set(key(q), q)
    queue.push(...near(q))
  }
  return found
}
export function react(g, p, element, api, source) {
  const { fx, hurt, log, damage } = api
  const fuel = ['gas', 'oil', 'spore', 'cask']
  const burn = element === 'fire'
  const pool = cluster(g, p, burn ? fuel : ['water'])
  if (!pool.size) {
    if (burn && ['ice', 'water'].includes(material(g, p)))
      lay(g, p, material(g, p) === 'ice' ? 'water' : 'steam', material(g, p) === 'ice' ? undefined : 3)
    return false
  }
  const blast = new Map()
  for (const [k, q] of pool) {
    if (burn) {
      if (['spore', 'gas', 'cask'].includes(material(g, q)))
        for (const a of [q, ...near(q)]) blast.set(key(a), a)
      lay(g, q, 'fire', 4)
    } else if (element === 'ice') lay(g, q, 'ice', 7)
    else blast.set(k, q)
  }
  if (blast.size) {
    for (const u of [...g.units])
      if (blast.has(key(u))) {
        hurt(g, u, burn ? 12 : 9, fx)
        if (source && source !== u && u.hp > 0) u.grudge = source.uid
      }
    if (blast.has(key(g)))
      damage(g, burn ? 6 : 4, fx, { hazard: true, title: burn ? 'Backdraft' : 'Arc flash' })
  }
  fx.push(
    { kind: burn ? 'bomb' : element === 'ice' ? 'frost' : 'cast', x: p.x, z: p.z },
    { kind: 'debris', x: p.x, z: p.z },
  )
  log(
    g,
    burn
      ? 'Flashover! The whole slick catches fire.'
      : element === 'ice'
        ? 'The flood freezes. Skid one extra tile.'
        : 'Lightning arcs through the flood!',
    burn ? 'hurt' : 'ice',
  )
  return true
}
export function fieldTrick(g, action, api) {
  const { fx, log, hurt } = api
  const p = shift(g, g.dir),
    q = shift(p, g.dir),
    u = g.units.find((v) => key(v) === key(p))
  if (!g.tiles[key(p)] || key(p) === key(g.gate)) return 'Face open ground.'
  if (action === 'pour') {
    if (!g.oil || material(g, p)) return 'Face a dry tile with oil in your pack.'
    g.oil--
    for (const a of [p, q, shift(p, (g.dir + 1) % 4)]) if (!material(g, a)) lay(g, a, 'oil')
    log(g, 'Oil spreads ahead. Back away before igniting it.', 'gold')
  } else if (action === 'spark') {
    if (g.mp < 2) return 'Need 2 mana.'
    let target = p
    for (let n = 1; n <= 4 && g.tiles[key(target)]; n++, target = shift(target, g.dir)) {
      if (['oil', 'gas', 'spore', 'cask'].includes(material(g, target)) && react(g, target, 'fire', api)) {
        g.mp -= 2
        return
      }
      if (material(g, target) === 'steam') break
    }
    return 'Aim down a lane at oil, caps or gas within four tiles.'
  } else if (action === 'exchange') {
    if (g.snare || !u || u.boss || g.mp < 4) return 'Face an adjacent ordinary foe with 4 mana while free.'
    Object.assign(u, { x: g.x, z: g.z, awake: true })
    Object.assign(g, p)
    g.mp -= 4
    fx.push({ kind: 'rebuild' })
    log(g, 'You exchange places.', 'violet')
  } else if (u) {
    if (!g.tiles[key(q)] || u.boss || g.units.some((v) => key(v) === key(q))) return 'No room to kick.'
    Object.assign(u, q)
    hurt(g, u, 3, fx)
    if (u.hp > 0) react(g, q, 'fire', api)
    fx.push({ kind: 'swing' })
  } else if (['cask', 'spore'].includes(material(g, p))) {
    const kind = material(g, p) === 'cask' ? 'oil' : 'gas'
    for (const a of [p, ...near(p)])
      if (a === p || !material(g, a)) lay(g, a, kind, kind === 'gas' ? 6 : undefined)
    fx.push({ kind: 'debris', ...p })
    log(g, 'Broken! ' + surfaces[kind][0] + ' spills out.', 'gold')
  } else return 'Face a cask, blast cap or adjacent creature.'
}
export function terrainTick(g, api) {
  const { fx, hurt, damage, log } = api
  for (const a of [g, ...g.units]) {
    if (!g.hp || a.hp <= 0) continue
    const k = material(g, a)
    if (k === 'crust' && ['troll', 'yeti', 'dragon'].includes(a.type)) {
      lay(g, a, 'pit')
      a.frozen = 2
      fx.push({ kind: 'debris', x: a.x, z: a.z })
      log(g, 'The shale collapses.', 'hurt')
    }
    if (k === 'water') a.burning = 0
    if (k === 'fire' || k === 'gas' || k === 'pit') {
      if (a === g) damage(g, k === 'fire' ? 3 : 2, fx, { title: surfaces[k][0], hazard: true })
      else hurt(g, a, k === 'fire' ? 6 : 4, fx)
    }
  }
  for (const [k, a] of Object.entries(ground(g)))
    if (a.life && !--a.life) {
      if (a.kind === 'ice') ground(g)[k] = { kind: 'water' }
      else delete ground(g)[k]
    }
}
export function collateral(g, source, mark, api) {
  for (const u of [...g.units]) {
    if (u === source || u.boss || !api.inBlast(mark, u)) continue
    api.hurt(g, u, 6, api.fx)
    if (u.hp > 0) u.grudge = source.uid
  }
  if (source.type === 'dragon') for (const p of mark.line || [mark]) react(g, p, 'fire', api, source)
}
export function brawl(g, u, api) {
  if (u.grudge == null || u.boss || u.mark) return false
  const target = g.units.find((v) => v.uid === u.grudge)
  if (!target) {
    delete u.grudge
    return false
  }
  const dist = (p) => Math.abs(p.x - target.x) + Math.abs(p.z - target.z)
  if (dist(u) === 1) {
    api.hurt(g, target, 5 + g.road.site, api.fx)
    api.log(g, 'A wounded creature retaliates against its attacker.', 'gold')
    if (!target.boss) target.grudge = u.uid
    return true
  }
  const dest = near(u).find(
    (p) => dist(p) < dist(u) && g.tiles[key(p)] && ![g, ...g.units].some((v) => key(v) === key(p)),
  )
  if (dest) {
    Object.assign(u, dest)
    return true
  }
  return false
}
