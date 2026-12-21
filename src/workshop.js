import { region, roads } from './roads.js'
import { icon } from './item-art.js'

// Paths are permanent choices. Artifact bonuses are derived from the single
// attuned item so switching never rewrites a save's base attributes.
export const paths = {
  duelist: [
    ['Riposte', { thorns: 3 }],
    ['Deadeye', { crit: 10 }],
  ],
  mystic: [
    ['Glass cannon', { magic: 3, armor: -8 }],
    ['Winter thorn', { shatter: 4 }],
  ],
  warden: [
    ['Oak heart', { maxHp: 9 }],
    ['Rampart', { armor: 8 }],
  ],
  alchemist: [
    ['Distiller', { medicine: 6 }],
    ['Soul draught', { siphon: 2 }],
  ],
}
export function specialise(g, path) {
  const [key, branch] = path.split('.')
  if (
    g.status !== 'play' ||
    g.talents[key] !== 3 ||
    g.paths?.[key] !== undefined ||
    !['0', '1'].includes(branch)
  )
    return
  g.paths ??= {}
  g.paths[key] = Number(branch)
  return paths[key][branch][0] + ' chosen for this run.'
}
export const artifacts = [
  ['Mourning bell', '+3 retaliation. Slaying a foe restores 1 HP.', { thorns: 3, leech: 1 }, 'amulet'],
  ['Cinder teeth', '+4 melee. Strikes burn for two turns. −2 magic.', { power: 4, magic: -2 }, 'weapon'],
  ['Choir prism', '+3 shatter. Frozen kills restore 3 MP.', { shatter: 3 }, 'ether'],
  ['False dawn', '+14% critical chance and true sight. −8% armor.', { crit: 14, armor: -8 }, 'ring'],
  [
    'Orrery of hunger',
    '+5 magic and +2 MP per kill. Burns 0.35 extra food per turn.',
    { magic: 5, siphon: 2 },
    'folio',
  ],
]
export const recipes = [
  ['Hearth tonic', 'Distil 2 blood potions', 'ether', 1, 6, 'potions', 2],
  ['Moon ink', 'Brew 2 moon ethers', 'folio', 1, 5, 'ether', 2],
  ['Cinder charge', 'Craft 2 bombs', 'bomb', 2, 4, 'bomb', 2],
  ['Mirror salt', 'Refine 2 aegis salts', 'aegis', 2, 6, 'aegis', 2],
  ['Silver fletching', 'Craft 12 arrows', 'quiver', 1, 2, 'arrows', 12],
  ['Trueglass', 'Grind 2 identifying lenses', 'ring', 1, 4, 'lenses', 2],
]
export const pacts = [
  ['The red oath', '+4 melee, −6 current and maximum HP.', { power: 4, maxHp: -6 }],
  ['The hollow star', '+4 magic. Hunger rises by 0.5 food every turn.', { magic: 4 }],
  ['Gilded bones', '+3 gold per kill, −15% armor.', { bonus: 3, armor: -15 }],
]
export function craft(g, kind, n) {
  if (!g.road || !g.inTown || g.status !== 'play' || !Number.isInteger(n) || n < 0) return
  if (kind === 'oath') {
    if (g.pact != null || !pacts[n] || g.maxHp + (pacts[n][2].maxHp || 0) < 1) return
    g.pact = n
    if (n === 0) g.hp = Math.max(1, g.hp - 6)
    return pacts[n][0] + ' is sealed.'
  }
  if (kind === 'mix') {
    if (!recipes[n]) return
    const [, label, , shards, gold, key, count] = recipes[n]
    if ((g.shards || 0) < shards || g.gold < gold) return
    g.gold -= gold
    g.shards -= shards
    if (key in g.supplies) g.supplies[key] += count
    else g[key] += count
    return label + ' · Packed.'
  }
  if (kind === 'attune' && artifacts[n]) {
    if (!g.artifacts?.includes(n)) {
      if (g.road.site !== n || (g.shards || 0) < 3 || g.gold < 12) return
      g.shards -= 3
      g.gold -= 12
      g.artifacts ??= []
      g.artifacts.push(n)
    }
    if (g.artifact === n) {
      delete g.artifact
      return 'Artifact put away.'
    }
    g.artifact = n
    return artifacts[n][0] + ' attuned.'
  }
}

export function workshop(g, btn, notice, confirm) {
  const shards = g.shards || 0,
    site = g.road.site
  const row = (name, detail, img, road, action, price, disabled = false) =>
    btn(
      action,
      icon(img, road) +
        '<span><b>' +
        name +
        '</b><small>' +
        detail +
        '</small></span><em>' +
        price +
        '</em>',
      'ware',
      disabled,
    )
  if (confirm !== undefined) {
    const [name, desc] = pacts[confirm]
    return [
      name,
      `<p class="gold">This oath lasts until death or retirement. You cannot take another.</p><p>${desc}</p>${btn('oath-' + confirm, 'Seal the oath', 'tab')}${btn('workshop', 'Walk away', 'tab')}`,
    ]
  }
  const owned = g.artifacts || []
  const collection = [site, ...owned.filter((i) => i !== site)]
    .map((i) => {
      const [name, desc, , img] = artifacts[i]
      const have = owned.includes(i)
      return row(
        name,
        desc,
        img,
        roads[i],
        'attune-' + i,
        have ? (g.artifact === i ? 'Remove' : 'Attune') : '3 ◆ + 12g',
        !have && (shards < 3 || g.gold < 12),
      )
    })
    .join('')
  return [
    'Workshop',
    `<div class="roadLedger"><span>${notice || region(g).town}</span><b>${shards} ◆ · ${g.gold}g</b></div>
  <section class="bench">
  <p>Awaken dungeon seals for starshards ◆. Each town makes a different artifact. Only one can be active.</p>
  <h3>Artifacts</h3>${collection}
  <h3>Alchemy &amp; craft</h3>${recipes.map(([name, detail, art, count, gold], i) => row(name, detail, art, region(g), 'mix-' + i, count + ' ◆ + ' + gold + 'g', count > shards || g.gold < gold)).join('')}
  <h3>Blood bargains</h3>
  ${g.pact == null ? '<p>Choose one oath for this run. Its price is permanent.</p>' + pacts.map(([name, desc], i) => row(name, desc, 'amulet', roads[3], 'pledge-' + i, 'Review')).join('') : '<p>' + pacts[g.pact][0] + ' · ' + pacts[g.pact][1] + '</p>'}
  </section>${btn('talk-0', 'Back to market', 'tab')}`,
  ]
}
