import { random, vials, scrolls } from './generate.js'

export const capacity = 120
export const meal = 70
export const pouchSize = 5
export const hunger = (g) =>
  g.food === 0 ? 'Starving' : g.food <= 15 ? 'Weak' : g.food <= 35 ? 'Hungry' : 'Fed'
export const pouchCount = (g) => Object.values(g.journal).reduce((n, item) => n + item.count, 0)
export const bound = (item) => item?.seal === 'cursed'
export const foodRate = (g) => {
  const curses = g.gear.filter((i) => bound(i) && g.worn[i.slot] === i.id).length
  return 100 + (g.worn.ring ? 25 : 0) + curses * 50
}

// A label identifies one effect for the entire expedition, even after its last
// copy is used. Only the journal knows the permutation before discovery.
export const labels = {
  amber: ['Amber vial', '#ffb645', '#c44c18'],
  jade: ['Jade vial', '#5dffaf', '#05795c'],
  lilac: ['Lilac vial', '#d990ff', '#7432cc'],
  azure: ['Azure vial', '#51dfff', '#2b56cd'],
  ash: ['Ash scroll', '#ced7ff', '#555a89'],
  rose: ['Rose scroll', '#ff729b', '#9f1e5e'],
  sun: ['Sun scroll', '#ffd756', '#cc561f'],
  mint: ['Mint scroll', '#77ffca', '#126565'],
}
export const effects = {
  vitality: ['Vitality', '+2 max HP, heal fully and cure poison.'],
  venom: ['Venom', 'Lose 1 HP for six turns. A blood potion cures it.'],
  strength: ['Strength', 'Gain 1 melee for this run.'],
  nectar: ['Nectar', 'Fill your stomach and restore all mana.'],
  atlas: ['Revelation', 'Reveal the whole floor, including runes and treasure.'],
  slumber: [
    'Slumber',
    'Read to freeze foes within 6 tiles for 4 turns. Lay as a ward to block melee on this tile. Lifting it destroys it.',
  ],
  release: ['Release', 'Lift all curses, mend rust and gain 10 ward.'],
  alarm: ['Alarm', 'Wake every enemy on the floor.'],
}

function journal(seed) {
  const roll = random(Math.imul(seed, 0x85ebca6b) ^ 0x4ab5bce1)
  const entries = {}
  function deal(names, pool) {
    for (const name of names) {
      const [effect] = pool.splice(Math.floor(roll() * pool.length), 1)
      entries[name] = { effect, count: 0, known: false }
    }
  }
  deal(vials, ['vitality', 'venom', 'strength', 'nectar'])
  deal(scrolls, ['atlas', 'slumber', 'release', 'alarm'])
  return entries
}

export function provisionSurvival(g) {
  g.food ??= 100
  g.rations ??= 1
  g.digest ??= 0
  g.poison ??= 0
  g.rust ??= 0
  g.lenses ??= 2
  g.journal ??= journal(g.seed)
}

export function findName(g, item) {
  if (item.ward) return 'Slumber ward'
  if (item.type === 'ration') return 'Ration'
  if (item.type === 'coffer') return 'Sealed gear'
  if (!item.label) return
  const entry = g.journal[item.label]
  return entry.known ? labels[item.label][0] + ' · ' + effects[entry.effect][0] : labels[item.label][0]
}

export function underfoot(g) {
  return g.loot.find((o) => o.x === g.x && o.z === g.z && findName(g, o))
}

export function identify(g, label) {
  const entry = g.journal[label]
  if (g.status !== 'play' || !entry?.count || entry.known || !g.lenses) return
  entry.known = true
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
