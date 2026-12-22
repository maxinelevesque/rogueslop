import { roads, region, townState, completed } from './roads.js'

const jobs = ['Herbalist', 'Brawler', 'Chorister', 'Smuggler', 'Astronomer']
const names = ['Thimble', 'Boiler Jack', 'Petrel', 'Belladonna', 'Ix']
const temper = [
  'Nervous. Tends wounds at half health.',
  'Brash. Hits hard, gets hurt.',
  'Pious. Chills a nearby foe.',
  'Greedy. Picks pockets.',
  'Patient. Strikes at range.',
]
const escape = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
export function report(g, text) {
  const news = (g.newspaper ??= [])
  if (news[0]?.text === text) return
  news.unshift({ turn: g.turn, text, site: g.road.site })
  news.length = Math.min(news.length, 14)
}
export function rememberWorld(g, prior = {}) {
  const world = structuredClone(prior)
  world.monuments ??= []
  for (const [i, t] of g.road.towns.entries()) {
    if (t.choice === 'town') world.monuments[i] = true
  }
  world.heroes ??= []
  if (g.status === 'won') {
    world.heroes.unshift({
      name: g.hero.name,
      role: g.hero.role,
      site: g.road.site,
      ending: g.ending || 'Retired',
    })
    world.heroes.length = Math.min(5, world.heroes.length)
  }
  if (g.slayer) world.rival = g.slayer
  else if (g.avenged && world.rival?.name === g.avenged) delete world.rival
  world.headlines = [
    {
      text:
        g.status === 'dead'
          ? g.hero.name + ' fell in ' + region(g).dungeon + ' · ' + g.messages.at(-1)?.text
          : g.hero.name + ' brought daylight to the Five Roads.',
      site: g.road.site,
      turn: g.turn,
    },
    ...(g.newspaper || []).slice(0, 4),
  ]
  if (g.estate) world.estate = true
  if (g.ending === 'Dominion') world.lord = { role: g.hero.role, name: g.hero.name }
  if (g.ending === 'Liberation') {
    delete world.lord
    world.freePassage = true
  }
  if (g.ending === 'Ascension') world.patron = g.hero.name
  return world
}
export function inherit(g, world) {
  if (!world || !g.road) return g
  g.world = structuredClone(world)
  g.newspaper = structuredClone(world.headlines || [])
  if (world.estate) g.estate = { harvest: 0 }
  meetRival(g)
  return g
}
export function meetRival(g) {
  const r = g.world?.rival
  if (!r || g.avenged || r.site !== g.road.site || r.floor !== g.floor) return
  const u = g.units.find((q) => q.type === r.type && !q.boss) || g.units.find((q) => !q.boss && q.uid !== 0)
  if (!u) return
  Object.assign(u, {
    type: r.type,
    rival: r.name,
    promotions: r.rank,
    awake: true,
    disguised: false,
    hp: r.hp,
    max: r.hp,
    fury: 2 + r.rank,
  })
  report(g, r.name + ' spotted on floor ' + g.floor + '. Bounty offered.')
}
export function killer(g, u) {
  if (!g.road || !u || u.hazard || !u.type) return
  const name =
    u.rival ||
    ['Gristle', 'Rue', 'Thrice-Drowned', 'Brindle', 'Bishop Salt'][(g.seed >>> 0) % 5] + ' the Usurper'
  g.slayer = {
    type: u.type,
    rank: (u.promotions || 0) + 1,
    name,
    site: g.road.site,
    floor: g.floor,
    hp: Math.min(120, u.max + 8),
  }
}
export function villageLife(g) {
  const s = townState(g),
    r = region(g)
  const era = Math.floor(g.turn / 160)
  if (s.era === era || !era) return
  s.era = era
  s.event = (era + g.road.site + (g.seed >>> 0)) % 5
  const [m, i, k] = r.folk
  report(
    g,
    [
      m + ' funds the lantern festival. All provisions discounted.',
      i + ' and ' + k + ' marry at dawn. Guests eat free.',
      m + ' caught selling fake dragon eggs. No commission today.',
      k + ' goes missing in the dungeon. Search two rooms to bring them back.',
      i + ' joins the adventurers’ guild. Recruiting fees waived.',
    ][s.event],
  )
  if (s.event === 3) {
    s.missing = 2
    s.rescued = false
  }
  if (s.event === 1) g.rations++
}
export const levy = (g) => (townState(g).event === 0 ? 10 : 0) + (townState(g).council === 0 ? 10 : 0)
export function civil(g, cmd, i) {
  if (!g.inTown || g.status !== 'play') return
  const s = townState(g),
    r = region(g),
    site = g.road.site
  let msg
  if (cmd === 'vote' && !s.voted && [0, 1].includes(i)) {
    s.voted = true
    s.council = i
    msg = i
      ? 'Wardens win the election. Five ward on new descents.'
      : 'Guild wins the election. Prices fall by ten percent.'
  } else if (cmd === 'hire' && !g.companion && g.gold >= (s.event === 4 ? 0 : 20)) {
    if (s.event !== 4) g.gold -= 20
    g.companion = { name: names[site], site, hp: 24, kit: 0 }
    msg = names[site] + ' signs on as your ' + jobs[site].toLowerCase() + '.'
  } else if (cmd === 'dismiss' && g.companion) {
    msg = g.companion.name + ' leaves the company.'
    delete g.companion
  } else if (cmd === 'kit' && g.companion && g.gold >= 16 && [1, 2].includes(i) && g.companion.kit !== i) {
    g.gold -= 16
    g.companion.kit = i
    msg = g.companion.name + ' equips ' + (i === 1 ? 'a serrated spear.' : 'a sun shield.')
  } else if (cmd === 'healcrew' && g.companion && g.companion.hp < 24 && g.gold >= 6) {
    g.gold -= 6
    g.companion.hp = 24
    msg = 'Your companion is back on their feet.'
  } else if (cmd === 'house' && !g.estate && g.gold >= 65) {
    g.gold -= 65
    g.estate = { harvest: g.turn }
    msg = 'A new cottage stands by the south gate.'
  } else if (cmd === 'garden' && g.estate && g.turn >= g.estate.harvest) {
    g.rations += 2
    g.estate.harvest = g.turn + 150
    msg = 'Two rations harvested from the garden.'
  } else if (cmd === 'mentor' && !s.mentored && g.world?.heroes?.some((h) => h.site === site)) {
    s.mentored = true
    g.lenses += 2
    msg = 'A retired adventurer shares two lenses.'
  }
  if (msg) report(g, msg)
  return msg
}
export function crewTurn(g, { hurt, fx, log, stats }) {
  const c = g.companion
  if (!c?.hp || !g.hp || g.turn % 3) return
  const u = g.units.find((u) => u.awake && Math.hypot(u.x - g.x, u.z - g.z) <= (c.site === 4 ? 5 : 2))
  if (c.site === 0 && g.hp < stats(g).maxHp / 2) {
    g.hp = Math.min(stats(g).maxHp, g.hp + 3)
    log(g, c.name + ' bandages you.', 'heal')
    return
  }
  if (!u) return
  if (c.site === 2 && !u.boss && !u.thaw) u.frozen = 1
  if (c.site === 3) g.gold += 2
  hurt(g, u, (c.site === 1 ? 6 : 3) + (c.kit === 1 ? 3 : 0), fx)
  if (u.hp > 0 && c.kit !== 2) c.hp = Math.max(0, c.hp - (c.site === 1 ? 2 : 1))
  if (!c.hp) {
    log(g, c.name + ' falls. Seek help at the inn.', 'hurt')
    report(g, 'Infirmary receives ' + c.name + '.')
  }
}
export function herald(g, b) {
  const r = region(g),
    s = townState(g),
    site = g.road.site,
    c = g.companion
  const heroes = (g.world?.heroes || []).filter((h) => h.site === site)
  return [
    'The ' + r.town + ' Herald',
    `<div class="herald"><div>VOL. ${1 + (s.era || 0)} ✦ TURN ${g.turn}</div>
 ${
   (g.newspaper || [])
     .slice(0, 6)
     .map(
       (a) =>
         '<article><small>' +
         roads[a.site].town +
         ' · ' +
         a.turn +
         '</small><br>' +
         escape(a.text) +
         '</article>',
     )
     .join('') || '<article>New arrival in town. Local rats cautiously optimistic.</article>'
 }
 </div><h3>Town council</h3>` +
      (s.voted
        ? s.council
          ? 'Wardens · +5 departure ward'
          : 'Guild · 10% off'
        : b('civic-vote-0', 'Elect the Guild · 10% off', 'tab') +
          b('civic-vote-1', 'Elect the Wardens · 5 ward', 'tab')) +
      (s.missing ? '<p>Missing resident · Search ' + s.missing + ' more distinct chambers.</p>' : '') +
      '<h3>Company</h3>' +
      (c
        ? '<p>' +
          c.name +
          ' · ' +
          c.hp +
          '/24 HP · ' +
          jobs[c.site] +
          '<br>' +
          temper[c.site] +
          '</p>' +
          b('civic-kit-1', 'Spear · +3 damage · 16g', 'tab', g.gold < 16 || c.kit === 1) +
          b('civic-kit-2', 'Shield · Prevent attrition · 16g', 'tab', g.gold < 16 || c.kit === 2) +
          b('civic-healcrew', 'Heal companion · 6g', 'tab', c.hp === 24 || g.gold < 6) +
          b('civic-dismiss', 'Part ways', 'tab')
        : '<p>' +
          names[site] +
          ' · ' +
          jobs[site] +
          '<br>' +
          temper[site] +
          '</p>' +
          b(
            'civic-hire',
            'Hire · ' + (s.event === 4 ? 'Free' : '20g'),
            'tab',
            s.event !== 4 && g.gold < 20,
          )) +
      '<h3>Homestead</h3>' +
      (g.estate
        ? '<p>Trophy room · ' +
          completed(g) +
          ' relics</p>' +
          g.road.towns.map((t, i) => (t.secured ? '<p>✦ ' + roads[i].relic + '</p>' : '')).join('') +
          b(
            'civic-garden',
            g.turn >= g.estate.harvest
              ? 'Harvest two rations'
              : 'Harvest in ' + (g.estate.harvest - g.turn) + ' turns',
            'tab',
            g.turn < g.estate.harvest,
          )
        : b('civic-house', 'Buy cottage & garden · 65g', 'tab', g.gold < 65)) +
      heroes.map((h) => '<p>' + escape(h.name) + ' · retired ' + escape(h.role) + '</p>').join('') +
      (heroes.length && !s.mentored ? b('civic-mentor', 'Ask a veteran for advice', 'tab') : '') +
      b('close', 'Back to town', 'tab'),
  ]
}

export function haunt(g, cmd, fx, log) {
  const s = townState(g)
  if (cmd === 'search' && s.missing) {
    const r = g.rooms.find((a) => Math.abs(a.x - g.x) <= a.w && Math.abs(a.z - g.z) <= a.d)
    if (r && r.kind !== 'entry' && !r.searchedFor) {
      r.searchedFor = true
      s.missing--
      if (!s.missing) {
        s.rescued = true
        g.gold += 30
        const msg = region(g).folk[2] + ' returns safely. The town pays 30 gold.'
        report(g, msg)
        log(g, msg, 'gold')
      } else log(g, 'Fresh footprints. Search one more chamber.', 'gold')
    }
  }
  const spirit = g.rooms[0].ghost
  if (!spirit || spirit.released) return
  if (Math.hypot(g.x - spirit.x, g.z - spirit.z) <= 1.5 && cmd === 'search') {
    spirit.released = true
    g.barrier += 8
    log(g, 'The ghost gives you its last ward. +8.', 'gold')
    report(g, 'The ghost of ' + g.grave.hero.name + ' finally rests.')
    return
  }
  if (g.turn % 2 === 0)
    for (const [x, z] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const a = spirit.x + x,
        b = spirit.z + z
      if (
        g.tiles[a + ',' + b] &&
        Math.hypot(a - g.x, b - g.z) < Math.hypot(spirit.x - g.x, spirit.z - g.z)
      ) {
        spirit.x = a
        spirit.z = b
        break
      }
    }
}
export function community(g, box, cone, light) {
  const s = townState(g)
  if (g.world?.monuments?.[g.road.site] || s.choice === 'town') {
    for (const sign of [-1, 1]) {
      const a = sign * 5.6
      for (let j = 0; j < 5; j++)
        box(a, 0.26 + 0.58 * j, -11.2, 1.7 - j * 0.22, 0.57, 1.7 - j * 0.22, j % 2 ? '#efb357' : '#664f83')
      cone(a, 3.55, -11.2, 1.27, 1.6, 1.27, region(g).color)
      light(a, 3.3, -11, region(g).color)
    }
  }
  if (g.estate) {
    for (let j = 0; j < 7; j++) {
      const x = -13 + j * 0.7
      box(x, 1.44, 8.04, 0.54, 1.5, 0.09, '#774666')
      box(x, 1.53, 7.97, 0.35, 0.67, 0.05, '#ffdf77')
      box(x, 0.3, 7.83, 0.39, 0.55, 0.25, '#348958')
      cone(x, 0.67, 7.83, 0.55, 0.58, 0.55, '#ff6393')
    }
  }
}
