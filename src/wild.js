import { roads, openRoad, allHome } from './roads.js'
import { report } from './society.js'

export const twilight = [
  'Briarwight',
  'The Furnace Below',
  'Choir of Teeth',
  'Rosefang',
  'The Devouring Star',
]
export const names = ['Moss Abbey', 'Ash Quarry', 'Pearl Grotto', 'Thorn Keep', 'The Last Crater']
export const pointX = (i) => i * 6 - 12
export function terrain(g) {
  const points = []
  const outbound = Math.floor(g.turn / 90) % 2 === 0
  for (const [i, r] of roads.entries()) {
    const x = pointX(i),
      sign = i % 2 ? -1 : 1
    points.push({ x, z: 0, i, kind: 'town', name: g.inverted ? twilight[i] : r.town })
    if (!g.inverted) {
      points.push(
        { x: x - 1, z: 2 * sign, i, kind: 'water', name: 'Moonfish pond' },
        { x: x + 1, z: -2 * sign, i, kind: 'vault', name: names[i] },
        { x: x + 2, z: outbound ? sign : -sign, i, kind: 'camp', name: 'Caravan' },
        { x: x - 2, z: -sign, i, kind: 'bandit', name: 'Bandit camp' },
      )
    } else points.push({ x: x + 1, z: -2 * sign, i, kind: 'abyss', name: 'Seal of ' + twilight[i] })
  }
  return points
}
export function setOut(g) {
  const key = g.inverted ? 'below' : 'above'
  g.wild ??= {}
  if (!g.wild[key] || g.wild[key].base !== g.road.site)
    g.wild[key] = { x: pointX(g.road.site), z: 0, base: g.road.site }
  return g.wild[key]
}
export function point(g) {
  const hero = setOut(g)
  return terrain(g).find((p) => p.x === hero.x && p.z === hero.z)
}
export function walkTrail(g, dir) {
  if (!g.inTown || g.status !== 'play' || !Number.isInteger(dir) || dir < 0 || dir > 3) return false
  const p = setOut(g),
    [a, b] = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ][dir]
  const x = p.x + a,
    z = p.z + b
  if (
    Math.abs(x) > 15 ||
    Math.abs(z) > 4 ||
    !openRoad(g, Math.min(4, Math.max(0, Math.floor((x + 15) / 6))))
  )
    return false
  Object.assign(p, { x, z, dir })
  g.skySteps = (g.skySteps || 0) + 1
  return true
}
export function worldAction(g, cmd) {
  if (!g.inTown || g.status !== 'play') return
  const p = point(g),
    s = p && g.road.towns[p.i]
  if (cmd === 'invert' && allHome(g)) {
    g.inverted = !g.inverted
    setOut(g)
    return g.inverted ? 'The sky is beneath your feet.' : 'Back in daylight.'
  }
  if (g.inverted) return
  if (cmd === 'cook' && (g.fish || 0) + (g.parts || 0) >= 2) {
    for (let i = 0; i < 2; i++) {
      if (g.parts) g.parts--
      else g.fish--
    }
    g.rations++
    g.barrier = Math.max(g.barrier, 6)
    return 'Hot stew · +1 ration and 6 ward.'
  }
  if (!p || !openRoad(g, p.i)) return
  if (cmd === 'fish' && p.kind === 'water' && (!s.fished || g.turn >= s.fished)) {
    s.fished = g.turn + 90
    g.fish = (g.fish || 0) + 2
    return 'Caught two moonfish. Ready to cook.'
  }
  if (cmd === 'trade' && p.kind === 'camp' && g.gold >= 9 && !s.traded) {
    s.traded = true
    g.gold -= 9
    g.oil += 2
    g.potions++
    return 'Caravan sells two oil and a potion.'
  }
  if (cmd === 'raid' && p.kind === 'bandit' && !s.raided) {
    const cost = 3 + p.i * 2
    if (g.hp <= cost) return 'Too dangerous at this health.'
    s.raided = true
    g.hp -= cost
    g.shards = (g.shards || 0) + 2
    g.gold += 10
    report(g, 'Bandit camp routed outside ' + roads[p.i].town + '.')
    return 'Recovered 10 gold and two shards.'
  }
}
export function trailMenu(el, g, message, btn) {
  const p = point(g),
    h = setOut(g),
    s = p && g.road.towns[p.i]
  const under = g.inverted
  const loc = p?.name || (under ? 'Night wastes' : 'High road') + ' · ' + h.x + ', ' + h.z
  let use = ''
  if (p?.kind === 'town')
    use = btn(
      'port-' + p.i,
      under ? (s.eclipse ? 'Seal broken' : 'Enter mirror vault') : 'Enter ' + roads[p.i].town,
      'goldButton',
      under && s.eclipse,
    )
  if (p?.kind === 'water') use = btn('wild-fish', 'Fish here', 'goldButton', g.turn < s.fished)
  if (p?.kind === 'camp') use = btn('wild-trade', 'Trade · 9g', 'goldButton', s.traded || g.gold < 9)
  if (p?.kind === 'bandit')
    use = btn(
      'wild-raid',
      'Raid · −' + (3 + p.i * 2) + ' HP',
      'goldButton',
      s.raided || g.hp <= 3 + p.i * 2,
    )
  if (p?.kind === 'vault' || p?.kind === 'abyss')
    use = btn('port-' + p.i, 'Enter vault', 'goldButton', under ? s.eclipse : s.cleared)
  const moves = [
    ['1', '▲'],
    ['4', '◀'],
    ['3', '▼'],
    ['2', '▶'],
  ]
    .map(([n, k]) =>
      btn(
        'stride-' + (n - 1),
        '<span aria-hidden="true">' +
          k +
          '</span><span class="trailWay">' +
          ['North', 'East', 'South', 'West'][n - 1] +
          '</span>',
        'step' + n,
      ),
    )
    .join('')
  el.innerHTML = `<div class="trailTitle"><b>${loc}</b><small>${g.hp} HP · ${g.gold}g · ${g.fish || 0} fish · ${g.parts || 0} cuts</small><span>${message || (under ? 'Break five seals · ' + g.road.towns.filter((t) => t.eclipse).length + '/5' : 'Walk the gold road. Seek ponds, tents and caves.')}</span></div>
 <div class="trailActions"><div class="trailPad">${moves}</div><div>${use}
 ${!under && (g.fish || 0) + (g.parts || 0) >= 2 ? btn('wild-cook', 'Cook stew') : ''}
 ${allHome(g) ? btn('wild-invert', under ? 'Daylight' : 'Invert world') : ''}
 ${btn('roads', 'Atlas')} ${btn('walk', 'Camp')}</div></div>`
}
