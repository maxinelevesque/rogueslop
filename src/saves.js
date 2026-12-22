import { unlocks } from './beyond.js'
import { rememberWorld } from './society.js'
import { completed, deliveries, retireValue } from './roads.js'
import { score } from './expedition.js'
import { provision } from './equipment.js'

// Keep the whole ledger in one atomic localStorage write. A failed write leaves
// the last good save on disk and the new run available in this tab.
export const classes = [
  {
    name: 'Knight',
    hp: 30,
    mp: 12,
    power: 6,
    magic: 9,
    icon: 'vanguard',
    title: 'Balanced blade and spell',
  },
  {
    name: 'Arcanist',
    hp: 24,
    mp: 18,
    power: 4,
    magic: 12,
    icon: 'arcanist',
    title: 'Void magic and deep mana',
  },
  {
    name: 'Reaver',
    hp: 34,
    mp: 8,
    power: 8,
    magic: 7,
    icon: 'reaver',
    title: 'Melee kills restore 2 HP',
  },
  {
    name: 'Ranger',
    hp: 28,
    mp: 11,
    power: 7,
    magic: 8,
    icon: 'ranger',
    title: '16 arrows · +4 bow damage',
  },
  {
    name: 'Oracle',
    hp: 26,
    mp: 16,
    power: 5,
    magic: 10,
    icon: 'oracle',
    title: 'True sight · +1 MP per kill',
  },
]
export const allClasses = [
  ...classes,
  {
    name: 'Ferryman',
    hp: 32,
    mp: 11,
    power: 7,
    magic: 9,
    icon: 'ranger',
    title: 'Oil & ration on first descent',
  },
  { name: 'Seraph', hp: 28, mp: 14, power: 6, magic: 11, icon: 'oracle', title: 'Gain ward on every kill' },
]
export const dyes = [
  ['Crimson', '#ed214b', '#7a0a38'],
  ['Violet', '#a858ff', '#50209c'],
  ['Tide', '#21b9fa', '#075199'],
  ['Jade', '#26d398', '#056151'],
  ['Sunfire', '#ff9c20', '#ab3515'],
  ['Moonlight', '#edecff', '#727aa4'],
]
export function adventurer(input = {}) {
  const role = allClasses.find((c) => c.name === input?.role)?.name || 'Knight'
  const name = typeof input?.name === 'string' ? input.name.trim().slice(0, 16) : ''
  const dye = Number.isInteger(input?.dye) && dyes[input.dye] ? input.dye : 0
  return { name: name || 'Ash', role, dye }
}

export const storage = {
  get(key) {
    try {
      return JSON.parse(localStorage.getItem('undercrypt-1-' + key))
    } catch {
      return null
    }
  },
  set(key, value) {
    try {
      localStorage.setItem('undercrypt-1-' + key, JSON.stringify(value))
      return true
    } catch {
      return false
    }
  },
}
const valid = (g) =>
  g?.tiles &&
  g?.rooms?.length &&
  Array.isArray(g.units) &&
  Array.isArray(g.loot) &&
  Array.isArray(g.messages) &&
  ['play', 'level', 'dead', 'won'].includes(g.status)
export const playable = (g) => g?.status === 'play' || g?.status === 'level'
export function saveBook(store = storage) {
  const saved = store.get('slots')
  const chronicle = store.get('chronicle') || { scores: [], grave: null }
  const slots = Array.from({ length: 3 }, (_, i) => {
    const run = saved?.[i] || (!saved && !i ? store.get('run') : null)
    if (!valid(run)) return null
    return provision({ ...run, hero: adventurer(run.hero) })
  })
  return {
    slots,
    chronicle,
    latest() {
      return slots.reduce(
        (winner, run, i) =>
          playable(run) && (winner < 0 || (run.savedAt || 0) > (slots[winner].savedAt || 0)) ? i : winner,
        -1,
      )
    },
    load(i) {
      return structuredClone(slots[i])
    },
    save(i, g) {
      if (!Number.isInteger(i) || i < 0 || i >= slots.length || !valid(g)) throw Error('Invalid save')
      if (!playable(g) && !g.recorded) {
        const { hero, turn, floor, deepest, x, z, status, level } = g
        const result = {
          hero,
          turn,
          floor,
          deepest,
          x,
          z,
          status,
          level,
          ...(g.road
            ? {
                site: g.road.site,
                relics: completed(g),
                quests: deliveries(g),
                treasure: retireValue(g).total,
              }
            : {}),
          ...(g.challenge ? { seed: g.seed } : {}),
          ...(g.ending ? { ending: g.ending } : {}),
          score: score(g),
          cause: g.messages.at(-1)?.text,
        }
        const next = {
          ...(g.road && !g.challenge
            ? { world: rememberWorld(g, chronicle.world) }
            : { world: chronicle.world }),
          unlocked: g.road && !g.challenge ? unlocks(g, chronicle.unlocked) : chronicle.unlocked,
          grave: status === 'dead' && !g.challenge ? result : chronicle.grave,
          scores: [...chronicle.scores, result]
            .sort((a, b) => b.score - a.score)
            .filter((entry, i) => i < 10 || entry.status === 'won'),
        }
        if (store.set('chronicle', next)) {
          Object.assign(chronicle, next)
          g.recorded = true
        }
      }
      slots[i] = { ...structuredClone(g), savedAt: Date.now() }
      return store.set('slots', slots)
    },
  }
}
