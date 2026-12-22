// Legendary lots are minted once. Their true nature and order are seeded,
// so restoring before an appraisal cannot change what a merchant sold.
export const legends = [
  ['Sword That Hates You', 'weapon', 'Strikes a neighbour on every spent turn. It does not spare allies.'],
  [
    'Bottomless Stomach',
    'armor',
    'Devour spare gear for food and keep one point of its leading attribute.',
  ],
  ['Crown of Cowardice', 'helm', 'Moving away from a nearby foe gives 5 ward and a retaliatory bolt.'],
  [
    'Mortgage of the Damned',
    'amulet',
    'Borrow 10,000 gold once. A collector follows every 80 turns until paid.',
  ],
  ['Second Moon', 'amulet', 'Repeat bolts and frost for free. Incoming aimed spells also strike twice.'],
  [
    'Boots of Historical Revisionism',
    'boots',
    'Retrace an ordinary step without spending a turn. Once per floor.',
  ],
  ['Philosopher’s Egg', 'amulet', 'Wear across ten new descents to hatch a permanent ash phoenix.'],
  ['Ring of More Rings', 'ring', 'Adds a third ring slot. Empty it before removing this ring.'],
]
export const gems = [
  ['Garnet', 'power', 1, '#ff525e'],
  ['Opal', 'magic', 1, '#8ceaff'],
  ['Peridot', 'armor', 4, '#bbf755'],
]
export const legendOf = (g, n) =>
  g.gear.find((i) => i.legend === n && !i.forgery && !i.fake && Object.values(g.worn).includes(i.id))
export function cutStone(g, item, index) {
  if (
    g.status !== 'play' ||
    !g.gear.includes(item) ||
    !Number.isInteger(index) ||
    !g.shards ||
    !gems[index] ||
    item.seal === 'unknown' ||
    item.stones?.length >= 2
  )
    return
  g.shards--
  ;(item.stones ??= []).push(index)
  return (
    gems[index][0] +
    ' set. ' +
    (item.stones.length === 2 ? duet(item).label : 'Set another gem for a resonance.')
  )
}
export function duet(i) {
  const [a, b] = i.stones || []
  if (b == null) return {}
  if (a === b) return { label: 'Twins', bonus: { [gems[a][1]]: gems[a][2] } }
  if (!i.stones.includes(0)) return { label: 'Permafrost', bonus: { shatter: 4 } }
  if (!i.stones.includes(1)) return { label: 'Briar crown', bonus: { thorns: 3 } }
  return { label: 'Vampire sun', bonus: { leech: 1 } }
}
export function lot(g, n, award, dice, market = false) {
  const [, slot] = legends[n]
  const item = award(g, dice, { slot, house: ['ember', 'moon', 'thorn'][n % 3], minTier: 3 })
  item.legend = n
  item.seal = 'unknown'
  item.hexed = dice() < 0.24
  item.forgery = market && dice() < 0.19
  return item
}
export function appraisal(item) {
  if (item.legend == null) return ''
  if (item.forgery) {
    item.fake = true
    item.mods = []
    item.tier = 0
    return 'Counterfeit! The gold leaf peels away. '
  }
  return 'The seal sings. Genuine! '
}
export function auction(g, btn) {
  const buys = g.road.towns[g.road.site].lot
  return (
    '<details class="lots"><summary>Forbidden lots · ' +
    (buys ? 'Sold' : '2 ◆ + 18g') +
    '</summary><p>One per town. Some are counterfeit. Use a lens before wearing.</p>' +
    legends
      .map(([name, , desc], n) =>
        btn(
          'lot-' + n,
          name + '<small>' + desc + '</small>',
          'ware lot',
          !!buys || !(g.shards >= 2 && g.gold >= 18),
        ),
      )
      .join('') +
    '</details>'
  )
}
export function bid(g, n, award, dice) {
  if (
    !g.inTown ||
    g.status !== 'play' ||
    !Number.isInteger(n) ||
    !legends[n] ||
    g.road.towns[g.road.site].lot ||
    !(g.shards >= 2) ||
    g.gold < 18
  )
    return
  const item = lot(g, n, award, dice, true)
  g.shards -= 2
  g.gold -= 18
  g.road.towns[g.road.site].lot = item.id
  return legends[n][0] + ' sealed. Open Gear to inspect it.'
}
export function legacy(g, item, btn) {
  const n = item.legend
  const lore =
    n == null
      ? ''
      : item.seal === 'unknown'
        ? 'A legendary claim. A lens can expose a fake.'
        : item.fake
          ? 'Painted tin. The dealer has left town.'
          : legends[n][2]
  const gemsPanel =
    item.seal === 'unknown'
      ? ''
      : `<details class="inlay"><summary>Gem sockets · ${item.stones?.length || 0}/2 · ${g.shards || 0} ◆</summary>
 ${(item.stones || []).map((i) => gems[i][0]).join(' + ')} ${duet(item).label || ''}
 ${item.stones?.length === 2 ? '' : gems.map(([name, key, value], i) => btn('gem:' + i, name + ' +' + value + ' ' + key + ' · 1 ◆', '', !g.shards)).join('')}
 <small>Permanent. Two stones awaken a bonus.</small></details>`
  return (
    (lore ? '<div class="flavor gold">' + lore + '</div>' : '') +
    (item.history
      ? '<div class="flavor">' +
        item.history.kills +
        ' kills · First blood in ' +
        item.history.first +
        (item.history.name ? ' · “' + item.history.name + '”' : '') +
        '</div>'
      : '') +
    (item.seal === 'cursed'
      ? '<div class="hurt">Curse age ' +
        (item.age || 0) +
        '/40 · At maturity gain 2 power and burn more food.</div>'
      : '') +
    (n === 6 && !item.fake ? '<div class="flavor">Warmth · ' + (item.warmth || 0) + '/10</div>' : '') +
    gemsPanel
  )
}
export function earnedName(g, place, log) {
  const w = g.gear.find((i) => i.id === g.worn.weapon)
  if (!w) return
  const h = (w.history ??= { first: place, kills: 0 })
  h.kills++
  if (h.kills === 20) {
    h.name = ['Widowmaker', 'Saint of Ash', 'Wormwood', 'Last Laugh', 'Supper Bell'][(g.seed >>> 0) % 5]
    log(g, 'Your weapon whispers “Call me ' + h.name + '.”', 'gold')
  }
}
export function legendTurn(g, prev, api) {
  const { log, fx, hurt, summon } = api
  for (const i of g.gear)
    if (i.seal === 'cursed' && Object.values(g.worn).includes(i.id)) i.age = Math.min(40, (i.age || 0) + 1)
  if (g.debt && g.turn >= g.debt.due && !g.units.some((i) => i.collector)) {
    if (summon(g, g, 'wraith', fx)) {
      const u = g.units.at(-1)
      u.collector = true
      u.hp = u.max = 45 + g.level
      u.fury = 5
      delete u.conjured
      g.debt.due = g.turn + 80
      log(g, 'The Auditor has found you.', 'hurt')
    }
  }
  const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)
  const sword = legendOf(g, 0)
  if (sword) {
    const u = g.units.find((u) => dist(u, g) <= 1)
    if (g.companion?.hp && g.turn % 5 === 0) {
      g.companion.hp = Math.max(0, g.companion.hp - 3)
      log(g, 'Your sword bites your companion!', 'hurt')
    } else if (u) hurt(g, u, 5, fx)
  }
  if (prev && legendOf(g, 2)) {
    const u = g.units.find((u) => dist(u, prev) <= 2 && dist(u, g) > dist(u, prev))
    if (u) {
      g.barrier = Math.max(g.barrier, 5)
      hurt(g, u, 5, fx)
      log(g, 'Glorious retreat!', 'gold')
    }
  }
  if (g.phoenix && g.turn % 4 === 0) {
    const u = g.units.find((u) => dist(u, g) <= 2)
    if (u) {
      u.burning = 3
      fx.push({ kind: 'cast' })
    }
  }
}
export function hatch(g) {
  const i = legendOf(g, 6)
  if (i && !g.phoenix) {
    i.warmth = (i.warmth || 0) + 1
    if (i.warmth >= 10) {
      g.phoenix = true
      return true
    }
  }
}
export function undo(g) {
  const r = g.rooms[0],
    p = r.lastStep
  if (
    !legendOf(g, 5) ||
    r.revised ||
    !p ||
    p.turn !== g.turn ||
    g.snare ||
    g.units.some((u) => u.x === p.x && u.z === p.z)
  )
    return false
  r.revised = true
  g.x = p.x
  g.z = p.z
  return true
}
