// The appearance and the effect are dealt separately for each family.
// Never derive the identities of a saved game from a new version of this table.
const glass = {
  amber: ['Amber', '#ffb645', '#c44c18'],
  jade: ['Jade', '#5dffaf', '#05795c'],
  lilac: ['Lilac', '#d990ff', '#7432cc'],
  azure: ['Azure', '#51dfff', '#2b56cd'],
  ruby: ['Ruby', '#ff5b7b', '#a01b41'],
  pearl: ['Pearly', '#fffbef', '#a987b1'],
  ink: ['Inky', '#766598', '#181234'],
  lime: ['Lime', '#daff6a', '#469426'],
  smoky: ['Smoky', '#afbfc6', '#4d4262'],
  coral: ['Coral', '#ff9277', '#ac315b'],
  indigo: ['Indigo', '#8986ff', '#4231ad'],
  honey: ['Golden', '#ffea50', '#cc7a19'],
}
const inks = {
  ash: ['Ash', '#ced7ff', '#555a89'],
  rose: ['Rose', '#ff729b', '#9f1e5e'],
  sun: ['Sun', '#ffd756', '#cc561f'],
  mint: ['Mint', '#77ffca', '#126565'],
  moth: ['Moth', '#ecb9ff', '#7f439c'],
  tide: ['Tide', '#79cfff', '#1e5db0'],
  crow: ['Crow', '#9d93a6', '#352449'],
  leaf: ['Leaf', '#a0e465', '#508020'],
  flame: ['Flame', '#ff6b37', '#981337'],
  bone: ['Bone', '#fffdea', '#bb936b'],
  storm: ['Storm', '#8076ff', '#4039a3'],
  dusk: ['Dusk', '#ba78d6', '#752066'],
}
const rods = {
  copper: ['Copper', '#ff9860', '#a83934'],
  willow: ['Willow', '#b3f979', '#307854'],
  ivory: ['Ivory', '#fffce3', '#b08263'],
  silver: ['Silver', '#ccfaff', '#6893cb'],
  onyx: ['Onyx', '#be89f9', '#271440'],
  oak: ['Oak', '#e6b374', '#914126'],
  brass: ['Brass', '#ffef72', '#cb8526'],
  yew: ['Yew', '#ff697a', '#811339'],
}
export const vials = Object.keys(glass),
  scrolls = Object.keys(inks),
  wands = Object.keys(rods)
export const labels = {}
for (const [family, types] of [
  ['vial', glass],
  ['scroll', inks],
  ['wand', rods],
]) {
  for (const [key, [name, color, shade]] of Object.entries(types))
    labels[key] = [name + ' ' + family, color, shade]
}
export const potions = {
  vitality: ['Vitality', '+2 max HP, heal fully and cure poison.'],
  venom: ['Venom', 'Lose 1 HP for six turns. A blood potion cures it.'],
  strength: ['Strength', 'Gain 1 melee for this run.'],
  nectar: ['Nectar', 'Fill your stomach and restore all mana.'],
  remedy: ['Restoration', 'Restore drained strength, cure poison and clear illusions.'],
  healing: ['Healing', 'Regain 18 HP and clear blindness.'],
  haste: ['Haste', 'Skip the next three enemy phases. You still need food.'],
  sight: ['True sight', 'Reveal phantoms, mimics and hidden traps for 35 turns.'],
  shadow: ['Invisibility', 'Avoid notice and most aimed attacks for 8 turns.'],
  visions: ['Hallucination', 'Distort the dungeon and disguise monsters for 14 turns.'],
  blindness: ['Blindness', 'See only adjacent threats for 8 turns.'],
  insight: ['Experience', 'Gain enough experience to advance a level.'],
}
export const writings = {
  atlas: ['Revelation', 'Map this floor, including hidden dangers and secret doors.'],
  slumber: [
    'Slumber',
    'Read to freeze foes within 6 tiles for 4 turns. Lay as a ward to block melee. Lifting it destroys it.',
  ],
  release: ['Release', 'Lift all curses, mend rust and gain 10 ward.'],
  alarm: ['Alarm', 'Wake every enemy on the floor.'],
  identify: ['Identification', 'Gain three lenses.'],
  enchant: ['Enchant weapon', 'Gain 1 permanent melee and lift any weapon curse.'],
  temper: ['Enchant armor', 'Mend rust and gain 5% permanent armor.'],
  blink: ['Teleportation', 'Blink to a distant, unoccupied tile on this floor.'],
  terror: ['Scare monster', 'Drive nearby foes away for 6 turns.'],
  light: ['Light', 'Illuminate this floor and clear blindness.'],
  banish: ['Banishment', 'Remove every ordinary foe of the nearest visible species. No rewards.'],
  sanctuary: ['Protection', 'Gain an 18-point ward and stop strength drain for 30 turns.'],
}
export const magic = {
  lightning: ['Lightning', 'Deal 16 damage to the target and arc 8 to nearby foes.'],
  frostRay: ['Cold', 'Inflict 8 damage and freeze for 4 turns.'],
  polymorph: ['Polymorph', 'Change a foe into a different species. Bosses resist.'],
  exile: ['Teleport away', 'Send the target to a distant tile. Bosses resist.'],
  slow: ['Slow monster', 'The target misses every other action for 12 turns.'],
  silence: ['Cancellation', 'Strip special attacks and elite defenses. Bosses resist.'],
  siphon: ['Drain life', 'Steal up to 9 HP from the target.'],
  fire: ['Fire', 'Ignite a target for 10 damage and 3 burning turns.'],
}
export const effects = { ...potions, ...writings, ...magic }
export const families = [
  [vials, potions],
  [scrolls, writings],
  [wands, magic],
]
export const findType = (label) =>
  wands.includes(label) ? 'wand' : vials.includes(label) ? 'vial' : 'folio'
export const findIcon = (label) => ({ wand: 'staff', vial: 'ether', folio: 'folio' })[findType(label)]
export const ringPowers = {
  sustain: ['Sustenance', 'Halve total food use.'],
  regen: ['Regeneration', 'Restore 1 HP every 5 turns.'],
  watch: ['Searching', 'Automatically find adjacent doors and traps.'],
  stealth: ['Stealth', 'Approach sleepers to within one tile without waking them.'],
  vision: ['True sight', 'See hidden creatures and traps.'],
  strength: ['Sustain strength', 'Prevent strength drain.'],
}
export const arms = {
  weapon: [
    ['Dagger', 'crit', 12],
    ['Mace', 'power', 3],
    ['Longsword', 'power', 4],
    ['Two-handed sword', 'power', 5],
    ['Spear', 'power', 3],
    ['War staff', 'magic', 3],
  ],
  armor: [
    ['Leather armor', 'armor', 8],
    ['Ring mail', 'armor', 11],
    ['Scale mail', 'armor', 14],
    ['Chain mail', 'armor', 17],
    ['Splint mail', 'armor', 20],
    ['Plate mail', 'armor', 23],
  ],
}
export const weaponType = (item) => (item?.slot === 'weapon' ? arms.weapon[item.pattern]?.[0] : undefined)
export const traps = {
  dart: 'Poison dart',
  pit: 'Trapdoor',
  snare: 'Bear trap',
  warp: 'Teleport trap',
  gas: 'Sleeping gas',
  rune: 'Blood rune',
}
