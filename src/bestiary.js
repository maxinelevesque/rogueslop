// Species unlock by depth. Temperament governs when a creature joins a fight.
// The original hallway guards and the four specialists have fixed habitats.
function species(name, depth, hp, power, xp, trait, temper = 'hunter') {
  return { name, depth, hp, power, xp, trait, temper }
}
export const bestiary = {
  ant: species('Giant Ant', 1, 8, 1, 4, 'A sting weakens your sword arm. A moonwell restores strength.'),
  emu: species('Emu', 1, 7, 2, 3, 'Dashes two steps over open ground. Hold a doorway.'),
  kestrel: species('Kestrel', 1, 6, 2, 4, 'Dives from two tiles away and flies over traps.'),
  hobgoblin: species(
    'Hobgoblin',
    1,
    12,
    3,
    5,
    'Hits harder below half health. Finish it quickly.',
    'territorial',
  ),
  orc: species('Orc', 1, 12, 2, 5, 'Guards its hoard. Taking treasure draws its attention.', 'territorial'),
  zombie: species(
    'Zombie',
    1,
    17,
    4,
    5,
    'Moves and strikes on alternate turns. Keep your distance.',
    'sleeping',
  ),
  snake: species('Rattlesnake', 2, 11, 2, 6, 'Bites drain strength. Keep it at spear range.'),
  nymph: species(
    'Nymph',
    2,
    10,
    1,
    6,
    'Snatches a loose supply and flees. Recover it by hunting her down.',
    'sleeping',
  ),
  centaur: species('Centaur', 2, 15, 3, 7, 'Fires arrows every other turn. Break line of sight.'),
  fungus: species(
    'Violet Fungus',
    2,
    17,
    2,
    6,
    'Roots adjacent victims. Strike or cast while held.',
    'territorial',
  ),
  mimic: species(
    'Mimic',
    2,
    17,
    4,
    8,
    'Looks like a chest. Search from two tiles away before approaching.',
    'sleeping',
  ),
  ice: species('Ice Monster', 2, 14, 2, 7, 'Chills you, stopping mana recovery. Shatter it with steel.'),
  troll: species('Troll', 3, 22, 4, 9, 'Regenerates unless burning or frozen. Hit hard.'),
  phantom: species('Phantom', 3, 12, 3, 8, 'Vanishes at a distance. True sight reveals it.'),
  yeti: species('Yeti', 3, 20, 4, 8, 'Its roar rouses nearby sleepers. Approach alone.', 'sleeping'),
  wraith: species('Wraith', 3, 15, 3, 9, 'Drains progress toward your next level. Use a ward.'),
  vampire: species('Vampire', 4, 21, 4, 11, 'Heals by drinking your blood. Avoid trading blows.'),
  griffin: species('Griffin', 4, 22, 3, 11, 'Flies across runes and tears through armor with twin claws.'),
  medusa: species('Medusa', 4, 18, 4, 11, 'A clear line of sight lets her gaze cause hallucinations.'),
  dragon: species(
    'Dragon',
    5,
    32,
    6,
    15,
    'Breathes fire along a marked line. Step sideways or freeze it.',
    'territorial',
  ),
}
export const flying = (type) =>
  ['bat', 'kestrel', 'griffin', 'phantom', 'seer', 'eye', 'wraith'].includes(type)
export function changeSpecies(u, type, floor) {
  const hp = bestiary[type].hp + 2 * (floor - 1)
  Object.assign(u, { type, hp, max: hp, disguised: false, awake: true, cancelled: false })
  delete u.mark
  delete u.roared
}

export function inBlast(mark, g) {
  if (!mark) return false
  return (mark.line || [mark]).some((p) => p.x === g.x && p.z === g.z)
}

export function breathLine(g, u) {
  const line = []
  const dx = g.x - u.x,
    dz = g.z - u.z
  const span = Math.max(Math.abs(dx), Math.abs(dz))
  for (let i = 1; i <= 6; i++) {
    const x = u.x + Math.round((dx * i) / span),
      z = u.z + Math.round((dz * i) / span)
    if (!g.tiles[x + ',' + z]) break
    line.push({ x, z })
  }
  return { x: g.x, z: g.z, line }
}
