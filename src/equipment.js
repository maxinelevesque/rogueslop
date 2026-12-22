// Permanent gains (including old saves) stay on the hero. Equipment is always
// calculated from the items currently worn, never added to the saved base twice.
import { gems, duet, legendOf, legends, appraisal } from './legends.js'
import { artifacts, paths, pacts } from './workshop.js'
import { regionSeed, rank } from './roads.js'
import { random } from './generate.js'
import { arms, ringPowers } from './catalog.js'
import { bound, provisionSurvival, wornAt, wearing } from './survival.js'

export const slots = {
  weapon: 'Weapon',
  helm: 'Head',
  armor: 'Body',
  boots: 'Feet',
  ring: 'Ring',
  amulet: 'Neck',
}
export const rarities = ['Common', 'Enchanted', 'Rare', 'Mythic']
export const quality = ['#d1c9e2', '#6cd7ff', '#da98ff', '#ffbe54']
export const attributes = {
  power: 'Melee',
  magic: 'Magic',
  maxHp: 'Max HP',
  maxMp: 'Max MP',
  armor: 'Armor',
  crit: 'Critical chance',
  thorns: 'Retaliation',
  shatter: 'vs frozen',
  leech: 'HP per kill',
  siphon: 'MP per kill',
  bonus: 'Gold per kill',
  medicine: 'Potion healing',
  warding: 'Rune resist',
  freeze: 'Freeze turns',
}
export const explanation = {
  power: 'Damage with strikes and bump attacks.',
  magic: 'Void Bolt damage. Frost Nova deals 56% to each foe.',
  maxHp: 'A larger life pool. Heal to fill it.',
  maxMp: 'A larger mana pool. Rest to fill it.',
  armor: 'Reduces incoming hits, up to 60%. Fractions carry over.',
  crit: 'Chance for double melee or bolt damage, up to 60%.',
  thorns: 'Damage returned to attackers on surviving a hit.',
  shatter: 'Extra melee and bolt damage to frozen foes.',
  leech: 'Health restored for each kill.',
  siphon: 'Mana restored for each kill.',
  bonus: 'Extra coins from every kill.',
  medicine: 'Extra health from red potions.',
  warding: 'Damage prevented on blood runes.',
  freeze: 'Extra enemy phases stopped by Frost Nova.',
}
export const amount = (key, n) => (n > 0 ? '+' : '') + n + (['armor', 'crit'].includes(key) ? '%' : '')

// Each house has six distinct pieces. The first attribute is the one a smith improves.
export const houses = {
  ember: {
    name: 'Emberguard',
    color: '#ff7849',
    shade: '#992d3e',
    lore: 'Tempered in the breath of a buried sun.',
    pieces: {
      weapon: ['Sunspike', 'power', 2],
      helm: ['Cinder Crown', 'crit', 7],
      armor: ['Kiln Plate', 'armor', 12],
      boots: ['Ash Striders', 'warding', 1],
      ring: ['Duelist’s Seal', 'power', 1],
      amulet: ['Phoenix Heart', 'leech', 1],
    },
    sets: [
      [2, { crit: 10 }],
      [4, { power: 2, leech: 1 }],
    ],
  },
  moon: {
    name: 'Moonveil',
    color: '#75e6ff',
    shade: '#4453c4',
    lore: 'The drowned astronomers wore these to see in dreams.',
    pieces: {
      weapon: ['Astral Spire', 'magic', 2],
      helm: ['Oracle’s Diadem', 'maxMp', 4],
      armor: ['Midnight Mail', 'maxHp', 5],
      boots: ['Mistwalkers', 'maxMp', 3],
      ring: ['Star Signet', 'magic', 1],
      amulet: ['Winter Tear', 'shatter', 3],
    },
    sets: [
      [2, { siphon: 1 }],
      [4, { magic: 2, freeze: 1 }],
    ],
  },
  thorn: {
    name: 'Briarheart',
    color: '#77f0a1',
    shade: '#187865',
    lore: 'Roots still stir beneath the hammered gold.',
    pieces: {
      weapon: ['Briar Fang', 'crit', 10],
      helm: ['Stag Helm', 'maxHp', 4],
      armor: ['Ironbark', 'armor', 15],
      boots: ['Root Greaves', 'armor', 7],
      ring: ['Nettle Band', 'thorns', 1],
      amulet: ['Seed of Life', 'maxHp', 6],
    },
    sets: [
      [2, { maxHp: 5 }],
      [4, { armor: 10, thorns: 2 }],
    ],
  },
}
const heirlooms = {
  Ferryman: ['River oar', 'thorn', 'power', 2],
  Seraph: ['Solar harp', 'moon', 'magic', 2],
  Ranger: ['Kestrel bow', 'thorn', 'crit', 6],
  Oracle: ['Star reliquary', 'moon', 'maxMp', 2],
  Knight: ['Oathkeeper', 'thorn', 'medicine', 3],
  Arcanist: ['Pale Comet', 'moon', 'shatter', 2],
  Reaver: ['Twin Embers', 'ember', 'leech', 1],
}
const affixes = {
  crit: ['Keen', 6],
  power: ['Brutal', 1],
  magic: ['Astral', 1],
  maxHp: ['Stout', 3],
  maxMp: ['Deep', 2],
  thorns: ['Barbed', 1],
  armor: ['Stalwart', 5],
  leech: ['Hungry', 1],
  shatter: ['Glacial', 2],
  bonus: ['Gilded', 2],
  siphon: ['Hollow', 1],
  medicine: ['Blessed', 4],
}
const growth = { crit: 3, armor: 4, maxHp: 2, maxMp: 2, medicine: 2 }
export const talents = {
  duelist: { name: 'Duelist', perk: { crit: 5 }, mastery: { power: 2 }, icon: 'sword' },
  mystic: { name: 'Mystic', perk: { shatter: 2 }, mastery: { freeze: 1 }, icon: 'frost' },
  warden: { name: 'Warden', perk: { armor: 5 }, mastery: { thorns: 2 }, icon: 'knight' },
  alchemist: { name: 'Alchemist', perk: { medicine: 4 }, mastery: { leech: 2 }, icon: 'potion' },
}
export const points = (g) =>
  Math.min(g.level - 1, Object.keys(talents).length * 3) -
  Object.values(g.talents).reduce((sum, rank) => sum + rank, 0)
export const newGearCount = (g) => g.gear.filter((item) => item.fresh).length
export const worn = (g, slot) => g.gear.find((i) => i.id === g.worn[slot])
export const price = (item) => 8 + item.tier * 5 + item.rank * 6
export const cost = (item) => (item.rank >= 2 ? 0 : 20 + item.rank * 20)
export function describe(item) {
  const family = houses[item.house]
  const [base, key, value] = item.heirloom
    ? [heirlooms[item.heirloom][0], ...heirlooms[item.heirloom].slice(2)]
    : item.pattern !== undefined
      ? arms[item.slot][item.pattern]
      : family.pieces[item.slot]
  const stats = { [key]: value + (item.rank + Number(item.floor >= 4)) * (growth[key] ?? 1) }
  for (const mod of item.mods) stats[mod] = affixes[mod][1]
  const prefix = item.mods.length ? affixes[item.mods[0]][0] + ' ' : ''
  const rune = item.ringPower && item.seal !== 'unknown' ? ' of ' + ringPowers[item.ringPower][0] : ''
  for (const j of item.stones || []) {
    const [, attr, n] = gems[j]
    stats[attr] = (stats[attr] || 0) + n
  }
  for (const [attr, n] of Object.entries(duet(item).bonus || {})) stats[attr] = (stats[attr] || 0) + n
  if (item.seal === 'cursed' && item.age >= 40) stats.power = (stats.power || 0) + 2
  const name =
    (item.fake ? 'Counterfeit ' : '') +
    (item.history?.name ? item.history.name + ' · ' : '') +
    (legends[item.legend]?.[0] || prefix + base + rune) +
    (item.rank ? ' +' + item.rank : '')
  return { name, stats, family, key }
}

// Give pre-armory saves the same starting choices without resetting their room,
// relics, gold or permanent attributes. Running this on a current save is a no-op.
export function provision(g) {
  provisionSurvival(g)
  if (Array.isArray(g.gear)) return g
  const role = g.hero.role
  if (role === 'Ranger') g.arrows = 16
  const house = heirlooms[role][1]
  const other = { ember: 'moon', moon: 'thorn', thorn: 'ember' }[house]
  const initial = (id, slot, house) => ({ id, slot, house, floor: 1, rank: 0, tier: 0, mods: [] })
  return Object.assign(g, {
    gear: [
      { ...initial(1, 'weapon', house), heirloom: role, pinned: true },
      { ...initial(2, 'ring', house), fresh: true },
      { ...initial(3, 'ring', other), fresh: true },
    ],
    worn: { weapon: 1 },
    nextItem: 4,
    talents: { duelist: 0, mystic: 0, warden: 0, alchemist: 0 },
    supplies: { ether: 1, bomb: 1, aegis: 1 },
    barrier: 0,
  })
}

// Loot has an independent stream keyed to the source. Opening a chest early,
// or reloading before a kill, cannot reroll it or disturb the dungeon layout.
export function lootDice(g, x, z, salt) {
  let seed =
    regionSeed(g) ^
    Math.imul(g.floor, 0x9e3779b1) ^
    Math.imul(x + 73 * z, 0x85ebca6b) ^
    Math.imul(salt, 0x27d4eb2d)
  seed = Math.imul(seed ^ (seed >>> 16), 0x7feb352d)
  return random(seed ^ (seed >>> 15))
}
export function award(g, dice, { slot, house, minTier = 0 } = {}) {
  const pick = (list) => list[Math.floor(dice() * list.length)]
  const rolled = !house
  house ??= pick(Object.keys(houses))
  slot ??= pick(Object.keys(slots))
  const roll = dice() + 0.065 * (rank(g) - 1)
  const tier = Math.max(minTier, roll < 0.42 ? 0 : roll < 0.8 ? 1 : roll < 0.98 ? 2 : 3)
  const pattern = rolled && arms[slot] && dice() < 0.6 ? Math.floor(dice() * arms[slot].length) : undefined
  const primary = pattern !== undefined ? arms[slot][pattern][1] : houses[house].pieces[slot][1]
  const keys = Object.keys(affixes).filter((key) => key !== primary)
  const mods = []
  while (mods.length < tier) mods.push(keys.splice(Math.floor(dice() * keys.length), 1)[0])
  const item = { id: g.nextItem++, slot, house, floor: g.floor, tier, rank: 0, mods, fresh: true }
  if (pattern !== undefined) item.pattern = pattern
  if (rolled && slot === 'ring') {
    item.ringPower = pick(Object.keys(ringPowers))
    item.seal = 'unknown'
    item.hexed = dice() < 1 / 3
  }
  g.gear.push(item)
  return item
}

function add(target, bonuses, factor = 1) {
  for (const [key, n] of Object.entries(bonuses)) target[key] += n * factor
}
export function stats(g, equipment = g.worn) {
  const result = Object.fromEntries(Object.keys(attributes).map((k) => [k, 0]))
  if (g.hero?.role === 'Oracle') result.siphon = 1
  const pieces = { ember: 0, moon: 0, thorn: 0 }
  const { power, magic, maxHp, maxMp } = g
  Object.assign(result, { power, magic, maxHp, maxMp, pieces })
  if (g.digested) add(result, g.digested)
  for (const item of g.gear) {
    if (
      equipment.thirdRing !== item.id &&
      equipment[item.slot] !== item.id &&
      !(item.slot === 'ring' && equipment.leftRing === item.id)
    )
      continue
    add(result, describe(item).stats)
    pieces[item.house]++
  }
  for (const [key, count] of Object.entries(pieces)) {
    for (const [need, bonus] of houses[key].sets) if (count >= need) add(result, bonus)
  }
  for (const [key, { perk, mastery }] of Object.entries(talents)) {
    add(result, perk, g.talents[key])
    if (g.talents[key] === 3) add(result, mastery)
  }
  for (const [tree, index] of Object.entries(g.paths || {})) add(result, paths[tree][index][1])
  if (g.artifact != null) add(result, artifacts[g.artifact][2])
  if (g.pact != null) add(result, pacts[g.pact][2])
  if (g.road) {
    if (g.road.towns[1].choice === 'self') result.power += 2
    if (g.road.towns[2].choice === 'self') result.magic += 2
    if (g.road.towns[3].choice === 'self') result.crit += 9
  }
  result.armor = Math.max(0, Math.min(60, result.armor + g.plating) - g.rust)
  result.power = Math.max(1, result.power - g.drain)
  if (g.food <= 15) result.power = Math.max(1, result.power - 2)
  result.crit = Math.min(60, result.crit)
  result.warding = Math.min(4, result.warding)
  return result
}
export const swap = (g, item, slot = wornAt(g, item)) => ({
  ...g.worn,
  [slot]: g.worn[slot] === item.id ? undefined : item.id,
})

// All inventory mutations are turn-free. Consuming supplies goes through act()
// instead, so monsters always get their response. Return a message only on success.
export function manage(g, action, id) {
  if (g.status !== 'play') return
  if (action === 'learn') {
    if (!Object.hasOwn(talents, id) || points(g) < 1 || g.talents[id] >= 3) return
    g.talents[id]++
    return talents[id].name + ' trained to rank ' + g.talents[id] + '.'
  }
  const item = g.gear.find((i) => i.id === id)
  if (!item) return
  const equipped = wearing(g, item)
  const slot = action === 'third' ? 'thirdRing' : action === 'offhand' ? 'leftRing' : wornAt(g, item)
  if (action === 'third' && (!legendOf(g, 7) || item.slot !== 'ring' || equipped || item.legend === 7))
    return
  if (action === 'digest') {
    if (equipped || item.pinned || item.seal === 'unknown' || !legendOf(g, 1) || g.food > 90) return
    const { name, key } = describe(item)
    const pool = (g.digested ??= {})
    if (pool[key] >= 4) return 'Already absorbed four points of this attribute.'
    pool[key] = (pool[key] || 0) + 1
    g.gear.splice(g.gear.indexOf(item), 1)
    g.food += 30
    return 'Devoured ' + name + '. +30 food, +1 ' + attributes[key] + '.'
  }
  if (action === 'offhand' && (item.slot !== 'ring' || equipped)) return
  const { name } = describe(item)
  if (action === 'appraise') {
    if (!g.lenses || item.seal !== 'unknown') return
    g.lenses--
    item.seal = item.hexed ? 'cursed' : 'safe'
    return appraisal(item) + describe(item).name + (bound(item) ? ' is cursed!' : ' is safe.')
  }
  if (action === 'cleanse') {
    if (!bound(item) || g.gold < 30) return
    g.gold -= 30
    item.seal = 'safe'
    return 'Curse lifted from ' + name + '.'
  }
  if (action === 'pin') {
    item.pinned = !item.pinned
    return name + (item.pinned ? ' locked.' : ' unlocked.')
  }
  if (action === 'sell') {
    if (equipped || item.pinned) return
    g.gear.splice(g.gear.indexOf(item), 1)
    g.gold += price(item)
    return name + ' sold for ' + price(item) + ' gold.'
  }
  if (action === 'forge') {
    const due = cost(item)
    if (!due || g.gold < due) return
    g.gold -= due
    item.rank++
    return 'Forged ' + describe(item).name + ' for ' + due + ' gold.'
  }
  if (g.worn.thirdRing && worn(g, slot)?.legend === 7 && ['equip', 'offhand'].includes(action))
    return 'Remove the third ring first.'
  if (!['equip', 'third', 'offhand'].includes(action) || bound(worn(g, slot))) return
  let notice = ''
  if (item.seal === 'unknown') {
    item.seal = item.hexed ? 'cursed' : 'safe'
    notice = appraisal(item)
  }
  if (equipped) delete g.worn[slot]
  else g.worn[slot] = id
  if (legendOf(g, 3) && !g.mortgaged) {
    g.mortgaged = true
    g.gold += 10000
    g.debt = { due: g.turn + 80 }
    notice += '10,000 gold advanced. Repay 11,000 at the market. '
  }
  const s = stats(g)
  g.hp = Math.min(g.hp, s.maxHp)
  g.mp = Math.min(g.mp, s.maxMp)
  if (bound(item)) return notice + describe(item).name + ' binds to you! Hunger quickens.'
  return notice + (equipped ? 'Removed ' : 'Equipped ') + describe(item).name + '.'
}
