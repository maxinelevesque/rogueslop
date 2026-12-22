import { id, random, roomAt } from './generate.js'
import { icon } from './item-art.js'
import { roads } from './roads.js'
export const gods = [
  [
    'The Golden Maw',
    'coffer',
    'Pay a growing tithe.',
    'Gilding',
    'Turn every nearby wound into gold and gain 15 ward.',
  ],
  ['Saint Crumb', 'ration', 'Feed the sacred rats.', 'Feast', 'Fill your stomach and restore 12 health.'],
  [
    'The Unblinking Eye',
    'ring',
    'Identify an unknown label.',
    'Revelation',
    'Reveal the floor, traps and hidden creatures.',
  ],
  [
    'The Red Accountant',
    'weapon',
    'Meet a rising kill quota.',
    'Liquidation',
    'Deal 16 damage to all foes within four tiles.',
  ],
  [
    'Mother of Doors',
    'boots',
    'Leave rooms by different doors.',
    'Sanctuary',
    'Gain 15 turns of sanctuary and break snares.',
  ],
  [
    'The Nameless Intern',
    'folio',
    'Perform three tasks in order.',
    'Paid leave',
    'Stop enemy actions for four turns and restore all mana.',
  ],
]
const tasks = {
  search: 'Search',
  wait: 'Wait',
  forward: 'Advance',
  east: 'Strafe right',
  west: 'Strafe left',
  back: 'Back up',
}
const known = (g) => Object.values(g.journal).filter((i) => i.known).length
function decree(g) {
  const f = g.faith,
    r = random((g.seed ^ Math.imul(f.round + 1, 98537) ^ (f.god * 97)) >>> 0)
  f.deadline = g.turn + 42 + Math.floor(r() * 19)
  f.count = 0
  f.proof = known(g)
  f.slain = g.kills
  f.order = Array.from({ length: 3 }, () => Object.keys(tasks)[Math.floor(r() * 6)])
  f.need = [
    6 + Math.min(60, 3 * f.round) + Math.floor(r() * 4),
    1,
    1,
    2 + Math.min(6, Math.floor(f.round / 3)) + Math.floor(r() * 2),
    1 + Math.floor(r() * 2),
    3,
  ][f.god]
}
export function pledge(g, n) {
  if (!g.road || g.inTown || g.status !== 'play' || g.faith || !Number.isInteger(n) || !gods[n])
    return false
  g.faith = { god: n, favor: 0, round: 0, answered: 0, strikes: 0 }
  decree(g)
  return true
}
function progress(g) {
  const f = g.faith
  if (f.god === 2) return Math.max(f.count, known(g) - f.proof)
  if (f.god === 3) return g.kills - f.slain
  return f.count
}
export function instruction(g) {
  const f = g.faith
  if (f.god === 5) return f.order.map((k, i) => (i < f.count ? '✓ ' : '') + tasks[k]).join(' → ')
  return [
    `Offer ${f.need} gold`,
    'Share one ration',
    known(g) === Object.keys(g.journal).length ? 'Offer a lens' : 'Identify a label or offer a lens',
    `Slay ${f.need} creatures`,
    `Cross ${f.need} rooms by different doors`,
  ][f.god]
}
export function prayer(g, cmd, api) {
  const f = g.faith
  if (!f) return 'Choose a patron in Field actions.'
  const { fx, hurt, log, stats } = api
  if (f.heretic) return 'Your patron no longer listens.'
  if (cmd === 'offer') {
    const key = ['gold', 'rations', 'lenses'][f.god]
    if (!key || g[key] < f.need || f.count) return 'The offering is incomplete.'
    g[key] -= f.need
    f.count = f.need
    if (f.god === 1) {
      g.rats = (g.rats || 0) + 1
      log(g, 'A tiny procession carries away the bread.', 'gold')
    }
  } else if (cmd === 'abjure') {
    if (f.heretic) return 'Already exiled.'
    f.heretic = true
    f.favor = 0
    g.barrier += 15
    g.gold += 50
    log(g, 'Apostasy! +50 gold and 15 ward. Expect a visit every 60 turns.', 'hurt')
    f.deadline = g.turn + 60
  } else {
    if (f.favor < 2 || f.heretic) return 'A miracle costs two favor.'
    f.favor -= 2
    const s = stats(g)
    const nearby = g.units.filter((u) => Math.hypot(u.x - g.x, u.z - g.z) <= 4)
    if (f.god === 0) {
      g.barrier += 15
      g.gold += nearby.reduce((n, u) => n + Math.min(15, u.max - u.hp), 0)
    }
    if (f.god === 1) {
      g.food = 120
      g.hp = Math.min(s.maxHp, g.hp + 12)
    }
    if (f.god === 2) {
      g.seen = { ...g.tiles }
      g.sight = 51
      for (const trap of g.traps) trap.hidden = false
      fx.push({ kind: 'rebuild' })
    }
    if (f.god === 3) for (const u of nearby) hurt(g, u, 16, fx)
    if (f.god === 4) {
      g.snare = 0
      g.sanctuary = 16
    }
    if (f.god === 5) {
      g.haste = 4
      g.mp = s.maxMp
    }
    log(g, gods[f.god][3] + '!', 'gold')
    fx.push({ kind: 'goldstorm' })
  }
}
export function judge(g, cmd, prev, api) {
  const f = g.faith
  if (!f || !g.hp) return
  const { log, summon, fx } = api
  if (!f.heretic) {
    if (f.god === 5 && cmd === f.order[f.count]) f.count++
    if (f.god === 4 && fx.some((e) => e.kind === 'step')) {
      const old = roomAt({ rooms: g.rooms, ...prev }),
        r = roomAt(g)
      if (old !== r) {
        if (old?.entryDoor && old.entryDoor !== id(prev.x, prev.z)) f.count++
        if (r) r.entryDoor = id(g.x, g.z)
      }
    }
    if (progress(g) >= f.need) {
      f.answered++
      f.favor = Math.min(8, f.favor + 1)
      f.round++
      log(g, gods[f.god][0] + ' approves. Favor ' + f.favor + '/8.', 'gold')
      fx.push({ kind: 'aegis' })
      decree(g)
      return
    }
  }
  if (g.turn < f.deadline) return
  f.strikes++
  f.favor = Math.max(0, f.favor - 1)
  if (f.heretic || f.strikes % 3 === 0) {
    if (summon(g, g, 'wraith', fx)) {
      const u = g.units.at(-1)
      u.avenger = gods[f.god][0]
      u.fury = Math.min(6, f.strikes)
      u.hp = u.max = 15 + g.level
    }
    log(g, 'The sky tears open. A divine collector hunts you.', 'hurt')
  } else {
    g.chill = 4
    g.mp = Math.max(0, g.mp - 3)
    log(g, 'Divine censure! −3 mana and three turns of chill.', 'hurt')
  }
  fx.push({ kind: 'phase', x: g.x, z: g.z })
  f.round++
  if (f.heretic) f.deadline = g.turn + 60
  else decree(g)
}
const ancestor = (g) => String(g.world?.patron || '').replace(/[^\p{L}\p{N} -]/gu, '')
export function venerate(g) {
  if (!ancestor(g) || !pledge(g, 4)) return false
  g.faith.ancestor = ancestor(g)
  g.faith.favor = 2
  g.barrier += 8
  return true
}
export function temple(g, btn) {
  const f = g.faith
  if (!f)
    return (
      '<details class="pantheon"><summary>Choose a patron · Optional</summary><p>One faith for this run. Fulfil timed commands or face divine censure. Two favor buys a miracle.</p>' +
      (ancestor(g)
        ? '<article><b>' +
          ancestor(g) +
          ' · Ascended</b><p>Keep the covenant of Doors with two favor and eight ward.</p>' +
          btn('venerate', 'Venerate ' + ancestor(g)) +
          '</article>'
        : '') +
      gods
        .map(
          ([name, img, order, spell, desc], n) =>
            '<article>' +
            icon(img, roads[n % 5]) +
            '<b>' +
            name +
            '</b><p>' +
            order +
            ' ' +
            spell +
            ' · ' +
            desc +
            '</p>' +
            btn('faith-' + n, 'Swear to ' + name) +
            '</article>',
        )
        .join('') +
      '</details>'
    )
  const [name, img, , spell, desc] = gods[f.god]
  const title = f.heretic ? 'Heretic' : f.answered >= 12 ? 'Demigod' : f.answered >= 5 ? 'Saint' : 'Acolyte'
  return (
    '<details class="pantheon"><summary>' +
    title +
    ' · ' +
    (f.ancestor ? ancestor(g) : name) +
    ' · ' +
    (f.deadline - g.turn) +
    ' turns</summary>' +
    icon(img, roads[f.god % 5]) +
    (f.heretic
      ? 'A collector will arrive at the deadline.'
      : '<p>' +
        instruction(g) +
        ' · ' +
        progress(g) +
        ' / ' +
        f.need +
        '</p><p>Favor ' +
        f.favor +
        '/8 · ' +
        desc +
        '</p>' +
        (f.god < 3 ? btn('offer', ['Tithe', 'Feed rats', 'Offer lens'][f.god]) : '') +
        btn('miracle', spell + ' · 2 favor', f.favor < 2) +
        '<details><summary>Renounce this god</summary><p>Permanent exile. Gain 50 gold and 15 ward. An avenger hunts you every 60 turns.</p>' +
        btn('abjure', 'Become a heretic') +
        '</details>') +
    '</details>'
  )
}
