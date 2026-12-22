import { openRoad, allHome, townState, storeFloor, restoreFloor } from './roads.js'
import { generate } from './generate.js'
import { decorate } from './regions.js'
import { seedTerrain } from './alchemy.js'
import { report } from './society.js'
import { point, names, twilight } from './wild.js'
import { gods } from './gods.js'

export const dailySeed = (date = new Date()) => Number(date.toISOString().slice(0, 10).replaceAll('-', ''))
export function challenge(value) {
  const s = String(value).trim()
  if (!/^\d{1,10}$/.test(s) || Number(s) > 4294967295) return
  return Number(s)
}
export const ascensionReady = (g) => allHome(g) && g.road.towns.every((s) => s.eclipse)
export const endings = {
  Ascension: 'You take the empty throne. In a future life, someone will call you by name.',
  Dominion:
    'You seal the sun in a lantern and become the next dungeon lord. You will guard the last mirror gate.',
  Liberation: 'You shatter the throne. Your heirs can help stranded travellers without paying their fares.',
}
export function endRun(g, index) {
  const ending = Object.keys(endings)[index]
  if (!g.inTown || g.status !== 'play' || !Number.isInteger(index) || !ending || !ascensionReady(g))
    return false
  g.status = 'won'
  g.ending = ending
  report(g, g.hero.name + ' chose ' + ending + '.')
  return true
}
// Each optional destination owns one independent snapshot in the local lift.
// The campaign landing remains parked until its exact state can be restored.
export function enterVault(g, monsters) {
  if (!g.road || !g.inTown || g.returning || g.side || g.status !== 'play') return false
  const site = g.road.site,
    p = point(g),
    s = townState(g)
  const below = !!g.inverted
  if (!p || p.i !== site || !openRoad(g, site)) return false
  if (
    below
      ? !allHome(g) || s.eclipse || !['town', 'abyss'].includes(p.kind)
      : s.cleared || p.kind !== 'vault'
  )
    return false
  const slot = below ? 'mirror' : 'wild'
  const home = g.floor
  storeFloor(g)
  g.side = { home, slot, name: (below ? twilight : names)[site] }
  if (restoreFloor(g, slot)) {
    g.floor = home
    g.inTown = false
    return true
  }
  const seed = g.seed ^ Math.imul(1 + site, 0x6551d09) ^ (below ? 87793 : 811)
  const map = generate(seed, below ? 5 : Math.min(5, site + 2), true, monsters, site)
  const boss = map.units.find((u) => u.boss)
  const lord = site === 4 && g.world?.lord
  const veteran = below && (lord || g.world?.heroes?.[site])
  // A sworn hero meets their patron at the fifth gate. Assign the pantheon
  // once, even if the hero converts between visits.
  if (below) {
    const pantheon = (g.road.mortals ??= Array.from(
      { length: 5 },
      (_, i) => ((g.faith?.god ?? 4) + gods.length + i - 4) % gods.length,
    ))
    boss.mortal = pantheon[site]
  }
  const deity = gods[boss.mortal]
  const name = veteran?.name?.replace(/[^\p{L}\p{N} -]/gu, '')
  boss.title = below
    ? (name ? (lord ? 'Lord ' : '') + name + ' · ' : '') + deity[0]
    : 'Keeper of ' + names[site]
  boss.type = below
    ? ['wraith', 'troll', 'yeti', 'vampire', 'dragon'][site]
    : ['orc', 'beetle', 'phantom', 'medusa', 'griffin'][site]
  boss.veteran = veteran?.role || null
  boss.hp = boss.max = below ? 230 + site * 26 : 62 + site * 26
  boss.fury = below ? 7 + site : site
  if (below && lord) boss.fury += 2
  for (const u of map.units)
    if (!u.boss) {
      u.hp = u.max += below ? 65 : site * 9
      if (below) u.fury = 4
    }
  decorate(map, site, seed)
  seedTerrain(map, seed)
  Object.assign(g, map, {
    inTown: false,
    x: 0,
    z: 0,
    dir: 0,
    visited: {},
    seen: {},
    floorTurns: 0,
    boss: true,
    key: false,
    lit: false,
    light: 0,
  })
  return true
}
export function leaveVault(g) {
  const { home, slot, name } = g.side,
    s = townState(g),
    below = slot === 'mirror'
  if (g.units.some((u) => u.boss)) {
    g.floor = slot
    storeFloor(g)
    s.last = home
  } else {
    s[below ? 'eclipse' : 'cleared'] = true
    g.shards = (g.shards || 0) + (below ? 5 : 3)
    g.gold += below ? 80 : 35
    g.vaultPrize = name
    report(g, name + ' liberated by ' + g.hero.name + '.')
  }
  if (!restoreFloor(g, home)) throw Error('Missing expedition landing')
  delete g.side
  g.inTown = true
  g.light = 0
}
export const gameMeat = ['griffin', 'yeti', 'emu', 'dragon', 'bat']
export function rewards(g, u) {
  g.hunt ??= {}
  g.hunt[u.type] = (g.hunt[u.type] || 0) + 1
  if (g.side && u.boss) {
    g.key = true
    return
  }
  if (!u.conjured && gameMeat.includes(u.type)) g.parts = Math.min(12, (g.parts || 0) + 1)
}
export function unlocks(g, prior = {}) {
  const rewards = { ...prior }
  if (g.road.towns.some((t) => t.cleared)) rewards.Ferryman = true
  if (g.ending) rewards.Seraph = true
  return rewards
}
