import { random } from './generate.js'
import { labels, effects, families, wands, findType } from './catalog.js'
export { labels, effects }
export const wornAt = (g, i) =>
  g.worn.thirdRing === i.id
    ? 'thirdRing'
    : i.slot === 'ring' && g.worn.leftRing === i.id
      ? 'leftRing'
      : i.slot
export const wearing = (g, i) => g.worn[wornAt(g, i)] === i.id
export const hasRing = (g, power) => g.gear.some((i) => i.ringPower === power && wearing(g, i))
export const trueSight = (g) =>
  g.hero?.role === 'Oracle' || g.artifact === 3 || g.sight > 0 || hasRing(g, 'vision')
export const obscured = (g, u) =>
  !!(u.disguised || (u.type === 'phantom' && Math.hypot(g.x - u.x, g.z - u.z) > 1.5)) &&
  !u.revealed &&
  !u.cancelled &&
  !trueSight(g)
export const isDark = (g) =>
  !g.lit &&
  !g.light &&
  !!g.rooms.find((r) => r.dark && Math.abs(g.x - r.x) <= r.w && Math.abs(g.z - r.z) <= r.d)
export const visionRange = (g) => (g.blindness ? 1.5 : isDark(g) ? 2.5 : Infinity)

export const capacity = 120
export const meal = 70
export const pouchSize = 8
export const hunger = (g) =>
  g.food === 0 ? 'Starving' : g.food <= 15 ? 'Weak' : g.food <= 35 ? 'Hungry' : 'Fed'
export const pouchCount = (g) => Object.values(g.journal).reduce((n, item) => n + item.count, 0)
export const bound = (item) => item?.seal === 'cursed'
export const foodRate = (g) => {
  const curses = g.gear.filter((i) => bound(i) && wearing(g, i)).length
  const ring = g.road ? 15 : 25
  const rate =
    (g.pact === 1 ? 50 : 0) +
    (g.artifact === 4 ? 35 : 0) +
    (g.road ? 90 : 100) +
    (g.worn.ring ? ring : 0) +
    (g.worn.leftRing ? ring : 0) +
    (g.worn.thirdRing ? ring : 0) +
    g.gear.filter((i) => bound(i) && i.age >= 40 && wearing(g, i)).length * 25 +
    curses * 50
  return hasRing(g, 'sustain') ? Math.ceil(rate / 2) : rate
}

// Extend an old permutation without rerolling any seen or unseen old label.
function journal(seed, entries = {}) {
  const roll = random(Math.imul(seed, 0x85ebca6b) ^ 0x4ab5bce1)
  for (const [names, pool] of families) {
    const assigned = new Set(names.map((name) => entries[name]?.effect))
    const unused = Object.keys(pool).filter((effect) => !assigned.has(effect))
    for (const name of names) {
      if (entries[name]) continue
      const [effect] = unused.splice(Math.floor(roll() * unused.length), 1)
      entries[name] = { effect, count: 0, known: false }
      if (wands.includes(name)) entries[name].charges = []
    }
  }
  return entries
}

const safeNote = (text) =>
  String(text)
    .replace(/[^a-zA-Z0-9 ?!'+.-]/g, '')
    .trim()
    .slice(0, 24)
export function callFind(g, label, text) {
  const entry = g.journal[label]
  if (g.status !== 'play' || !entry?.count || entry.known) return
  // Notes are plain text, including when read back from a local save.
  entry.note = safeNote(text)
  return entry.note ? 'Called ' + entry.note + '.' : 'Note cleared.'
}

export function labelName(g, label) {
  const entry = g.journal[label]
  const suffix = entry.known ? effects[entry.effect][0] : entry.note
  return labels[label][0] + (suffix ? ' · ' + suffix : '')
}
export const ordinary = {
  coin: 'Gold purse',
  key: 'Golden key',
  potion: 'Blood potion',
  chest: 'Treasure chest',
  spring: 'Moonwell',
  sword: 'Forge steel',
  scroll: 'Archive scroll',
}
export const optional = {
  ration: 'Ration',
  coffer: 'Sealed gear',
  quiver: 'Quiver',
  bones: 'Fallen pack',
  cache: 'Hidden cache',
  band: 'Sealed ring',
  gear: 'Equipment',
}

export function provisionSurvival(g) {
  g.food ??= 100
  g.rations ??= 1
  g.digest ??= 0
  g.poison ??= 0
  g.rust ??= 0
  g.lenses ??= 2
  g.journal = journal(g.seed, g.journal)
  for (const e of Object.values(g.journal)) if (e.note) e.note = safeNote(e.note)
  g.arrows ??= 8
  g.oil ??= 2
  g.drain ??= 0
  g.plating ??= 0
  g.past ??= {}
  g.secrets ??= []
  g.visited ??= {}
  g.traps ??= []
  g.manual ??= false
  g.deepest ??= g.floor
  g.encounters ??= {}
  g.returning ??= false
}

export function findName(g, item) {
  if (item.type === 'relic' || item.type === 'errand') return item.name
  if (item.ward) return 'Slumber ward'
  if (item.label) return labelName(g, item.label)
  return optional[item.type] || ordinary[item.type]
}

export function underfoot(g) {
  if (g.inTown) return
  return g.loot.find((o) => o.x === g.x && o.z === g.z)
}

export function canTrade(g, label) {
  const item = underfoot(g)
  const e = g.journal[label]
  return !!(
    item?.label &&
    !item.ward &&
    item.label !== label &&
    e?.count &&
    !(e.known && e.effect === 'slumber')
  )
}
export function setDown(g, label, fx) {
  const item = { type: findType(label), x: g.x, z: g.z, label }
  const e = g.journal[label]
  if (item.type === 'wand') item.charges = e.charges.shift()
  if (e.known && e.effect === 'slumber') item.ward = true
  e.count--
  g.loot.push(item)
  fx.push({ kind: 'drop', item })
  return item
}

export function identify(g, label) {
  const entry = g.journal[label]
  if (
    g.status !== 'play' ||
    !Object.hasOwn(labels, label) ||
    (!entry?.count && underfoot(g)?.label !== label) ||
    entry.known ||
    !g.lenses
  )
    return
  entry.known = true
  delete entry.note
  g.lenses--
  return labels[label][0] + ' of ' + effects[entry.effect][0] + '.'
}

export function purify(g) {
  g.rust = 0
  for (const item of g.gear) if (item.seal) item.seal = 'safe'
}

// Extra drain accrues only while the item is actually worn. Taking a ring
// off on every fourth turn cannot reset the fractional cost.
export function digest(g) {
  g.digest += foodRate(g)
  g.food = Math.max(0, g.food - Math.floor(g.digest / 100))
  g.digest %= 100
}
