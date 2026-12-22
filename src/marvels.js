import { random, id, roomAt } from './generate.js'
import { lay, material } from './alchemy.js'
import { completed } from './roads.js'
export const wonders = [
  ['Velvet Casino', 'Wager 8g', 'The wheel has nine pockets. Eight contain teeth.'],
  ['Parliament of Bones', 'Petition for peace', 'All those in favour, rattle.'],
  ['Chapel of Yesterday', 'Read the epitaph', 'The candles smell of your last expedition.'],
  ['Sunless Sea', 'Pay the ferryman · 5g', 'An oar lifts out of a sea with no shore.'],
  ['City of Moths', 'Feed the colony · 1 ration', 'Each pale moth carries a tiny house.'],
]
export function wonderFloor(floor, seed, n) {
  const roll = random(seed ^ 0x5ac35)
  if (n === 1 || roll() < 0.4) {
    const wings = floor.rooms.slice(3)
    const r = wings[Math.floor(roll() * wings.length)]
    r.wonder = Math.floor(roll() * wonders.length)
    r.lucky = roll() < 0.44
    r.dark = false
  }
}
export const wonderHere = (g) => wonders[roomAt(g)?.wonder]
export function marvel(g, fx, log) {
  const r = roomAt(g)
  if (!wonderHere(g) || r.claimed) return 'There is no bargain here.'
  let msg
  if (r.wonder === 0) {
    if (g.gold < 8) return 'Bring eight gold.'
    g.gold += r.lucky ? 17 : -8
    msg = r.lucky ? 'You win 17 gold!' : 'The house swallows your coins.'
  } else if (r.wonder === 1) {
    for (const u of g.units)
      if (!u.boss && ['skeleton', 'zombie', 'wraith'].includes(u.type)) {
        delete u.mark
        u.afraid = 24
      }
    msg = 'The undead retreat for 24 turns.'
  } else if (r.wonder === 2) {
    g.shards = (g.shards || 0) + 2
    msg = 'Two starshards fall from the headstone.'
  } else if (r.wonder === 3) {
    if (g.gold < 5 || g.snare) return 'The ferry needs 5 gold and free feet.'
    const tile = Object.keys(g.tiles)
      .map((k) => k.split(',').map(Number))
      .filter(
        ([x, z]) =>
          !g.units.some((u) => u.x === x && u.z === z) &&
          !g.traps.some((p) => p.x === x && p.z === z) &&
          !material(g, { x, z }) &&
          z !== -4,
      )
      .sort((a, b) => a[1] - b[1])[0]
    if (!tile) return 'The crossing is blocked.'
    g.gold -= 5
    ;[g.x, g.z] = tile
    fx.push({ kind: 'rebuild' })
    msg = 'A black boat carries you to the north shore.'
  } else {
    if (!g.rations) return 'The moths want bread.'
    g.rations--
    g.lenses += 2
    g.sight = 41
    msg = 'The moths lend you their eyes and two lenses.'
  }
  r.claimed = true
  log(g, msg, 'gold')
  fx.push({ kind: 'level' })
}
// Meter gains come from discoveries, never from spinning in place.
export const glory = (g) =>
  g.road
    ? Math.min(
        100,
        completed(g) * 12 +
          Object.keys(g.paths || {}).length * 6 +
          Math.min(20, g.road.towns.reduce((n, s) => n + (s.seals || 0), 0) * 2) +
          (g.artifacts?.length || 0) * 4 +
          Math.min(10, g.faith?.answered || 0) +
          Number(g.pact != null) * 8,
      )
    : 0
export function spread(g, fx, log, summon) {
  if (!g.road || !g.floorTurns || g.floorTurns % 24) return
  const rooms = g.rooms.slice(3),
    r = rooms[(Math.floor(g.floorTurns / 24) + g.floor) % rooms.length]
  // Unexplored inhabited wings change while you linger. Clearing them
  // secures a stable return route, including after a relic pickup.
  if (
    !r ||
    r.claimed ||
    g.visited[id(r.x, r.z)] ||
    !g.units.some((u) => Math.abs(u.x - r.x) <= r.w && Math.abs(u.z - r.z) <= r.d) ||
    Math.hypot(g.x - r.x, g.z - r.z) < 4
  )
    return
  r.stage = (r.stage || 0) + 1
  const kind = ['spore', 'crust', 'water', 'gas', 'oil'][g.road.site]
  if (r.stage === 2) {
    if (summon(g, r, 'fungus', fx)) log(g, 'An infestation blooms in a distant chamber.', 'violet')
    return
  }
  const radius = Math.min(2, r.stage)
  for (let x = r.x - radius; x <= r.x + radius; x++)
    for (let z = r.z - radius; z <= r.z + radius; z++) {
      if (
        !g.tiles[id(x, z)] ||
        material(g, { x, z }) ||
        g.loot.some((p) => p.x === x && p.z === z) ||
        (r.landmark?.x === x && r.landmark.z === z)
      )
        continue
      if ((x + z + g.floor) % 3 === 0) lay(g, { x, z }, kind, kind === 'gas' ? 12 : undefined)
    }
  log(
    g,
    [
      'Spores drift from the crypt.',
      'Stone cracks in a distant gallery.',
      'A side chamber floods.',
      'Green vapour seeps from a mirror.',
      'The dark wells overflow.',
    ][g.road.site],
    'violet',
  )
}
