import { temple } from './gods.js'
import { wonderHere, glory } from './marvels.js'
import { legendOf } from './legends.js'
import { surfaces, material } from './alchemy.js'
import { domains, atLandmark, invokeLabel, landmarkStory } from './regions.js'
import { guardians, judgments } from './guardians.js'
import { roomAt } from './generate.js'
import { region, carriers, retreatBlock } from './roads.js'
import { icon } from './item-art.js'
import { findIcon, wands, labels, effects } from './catalog.js'
import { gameMeat } from './beyond.js'
import { monsters, targets, nameOf } from './game.js'
import { isDark, underfoot, findName, labelName, pouchCount, pouchSize } from './survival.js'
import { dangerNear } from './expedition.js'
import { describe } from './equipment.js'

export function groundArt(item) {
  if (item.type === 'relic' || item.type === 'errand')
    return icon(item.type === 'relic' ? 'amulet' : 'folio', { color: '#ffef90', shade: '#bf4177' })
  if (item.label) {
    const [, color, shade] = labels[item.label]
    return icon(findIcon(item.label), { color, shade })
  }
  const name =
    item.gear?.slot ||
    {
      band: 'ring',
      sword: 'weapon',
      scroll: 'folio',
      spring: 'ether',
      potion: 'ether',
      quiver: 'quiver',
      ration: 'ration',
    }[item.type] ||
    'coffer'
  return icon(name, { color: '#ffbe58', shade: '#af4931' })
}

export function fieldPanel(g) {
  const item = underfoot(g)
  const e = g.journal[item?.label]
  const full = e && !item.ward && pouchCount(g) >= pouchSize
  const foe = targets(g, 7)[0]
  const danger = dangerNear(g)
  const btn = (action, label, disabled = false) =>
    '<button class="tab" data-action="' +
    action +
    '"' +
    (disabled ? ' disabled' : '') +
    '>' +
    label +
    '</button>'
  const ground = item
    ? `<section class="onGround">
    <div>${groundArt(item)}<span>${item.gear ? describe(item.gear).name : findName(g, item)}</span></div>
    ${e?.known && !item.ward ? '<small>' + effects[e.effect][1] + (item.charges ? ' · ' + item.charges + ' charges' : '') + '</small>' : ''}
    <div>${e && !e.known ? btn('inspect-find', 'Identify · 1 lens', !g.lenses) : ''}
    ${full ? btn('supplies', 'Swap in Supplies') : btn('take', item.ward ? 'Break ward' : 'Take · 1 turn')}</div>
    <small>${e && !e.known ? g.lenses + ' lenses left. ' : ''}Taking makes noise. Walk away to leave it.</small></section>`
    : ''
  const status = Object.entries({
    light: 'Lantern',
    sight: 'True sight',
    haste: 'Haste',
    shadow: 'Invisible',
    sanctuary: 'Protection',
    visions: 'Visions',
    blindness: 'Blind',
    chill: 'Chill',
    snare: 'Held',
    poison: 'Poison',
  })
    .filter(([key]) => g[key])
    .map(([key, title]) => title + ' ' + g[key])
    .join(' · ')
  const rods = wands
    .filter((k) => g.journal[k].count)
    .map((k) => {
      const entry = g.journal[k]
      return btn(
        'zap-' + k,
        'Zap · ' + labelName(g, k) + (entry.known ? ' (' + entry.charges[0] + ')' : ''),
        !foe,
      )
    })
    .join('')
  const seal = atLandmark(g),
    domain = domains[g.road?.site]
  const boss = g.road && g.units.find((u) => u.boss && u.awake)
  return `<div class="fieldPanel">${ground}
    ${g.companion ? '<div class="gold">Companion · ' + g.companion.name + ' · ' + g.companion.hp + '/24 HP</div>' : ''}
    ${g.rooms[0].ghost && !g.rooms[0].ghost.released ? '<small>Restless ghost · Search beside the spirit to release it.</small>' : ''}
    ${wonderHere(g) ? '<section class="domainNote"><b>' + wonderHere(g)[0] + '</b> · ' + wonderHere(g)[2] + btn('marvel', roomAt(g).claimed ? 'Settled' : wonderHere(g)[1], !!roomAt(g).claimed) + '</section>' : ''}
    ${seal ? btn('invoke', invokeLabel(g, seal) + ' · 1 turn') : ''}
    ${boss ? '<div class="gold">' + (boss.title || region(g).guardian) + ' · ' + guardians[g.road.site][2] + ' ' + (judgments[boss.mortal]?.[1] || '') + '</div>' : ''}
    ${danger ? '<div class="gold">' + danger + '</div>' : ''}
    ${isDark(g) ? '<div class="violet">Dark chamber · Visibility reduced</div>' : ''}
    ${status ? '<div class="ice">' + status + '</div>' : ''}
    <div class="fieldGrid">
      ${btn('search', 'Search')}
      ${btn('lantern', g.lit ? 'Floor lit' : g.light ? 'Lit · ' + g.light : 'Light oil ×' + g.oil, !g.oil || g.lit || g.light)}
      ${btn('shoot', 'Shoot ×' + g.arrows, !foe || !g.arrows)}
      ${btn('wait', 'Rest')}
    </div>
    <small>${foe ? 'Aimed at ' + (g.visions ? '???' : nameOf(foe)) + ' · ' + foe.hp + ' HP' : 'Face an enemy to shoot or zap.'} Each action takes a turn.</small>
    ${g.road ? `<div class="fieldGrid">${btn('lift', 'Return to town', !!retreatBlock(g))}${btn('journal', 'Quests')}</div><small>${retreatBlock(g) || 'Return to ' + region(g).town + '. The lift remembers this tile.'}</small>` : ''}
    ${legendOf(g, 5) ? btn('rewind', 'Retrace step · Free', g.rooms[0].revised || g.rooms[0].lastStep?.turn !== g.turn) : ''}
    ${g.road ? '<section class="divinity">Apotheosis · ' + glory(g) + ' / 100<meter min="0" max="100" value="' + glory(g) + '"></meter><small>Seals, relics, paths, artifacts and oaths transform your aura.</small></section>' : ''}
    ${g.road ? temple(g, btn) : ''}
    ${rods}
    ${g.road ? `<details class="domainNote"><summary>Alchemy · ${surfaces[material(g, g)]?.[0] || 'Terrain'}</summary><small>Face a cask or creature to kick it. Ignite oil and gas up to four tiles ahead. Frost freezes floods. Lightning travels through water.</small><div class="fieldGrid">${btn('kick', 'Kick / break')}${btn('pour', 'Pour oil ×' + g.oil, !g.oil)}${btn('spark', 'Spark · 2 MP', g.mp < 2)}${btn('exchange', 'Exchange · 4 MP', g.mp < 4)}</div></details>` : ''}
    <div class="fieldGrid">${btn('supplies', 'Supplies')}${btn('bestiary', 'Bestiary')}</div>
    ${domain ? '<section class="domainNote"><b>' + domain.name + '</b> · ' + domain.risk + ' ' + domain.boon + '<small>' + landmarkStory(roomAt(g)) + '</small></section>' : ''}
    ${btn('pickup-mode', 'Pickup · ' + (g.manual ? 'Always ask' : 'Auto for basics'))}
    <small>${g.manual ? 'Choose Take for every find, including keys and gold.' : 'Walk over keys, gold and room rewards. Other finds wait for you to choose Take.'}</small>
  </div>`
}

export function guide(g, view) {
  const list = Object.keys(monsters).filter((type) => g.encounters[type])
  return (
    '<div class="sub">' +
    list.length +
    ' / ' +
    Object.keys(monsters).length +
    ' ENCOUNTERED</div>' +
    list
      .map((type) => {
        const m = monsters[type]
        return `<article class="guide"><img alt="" src="${view.creatureImage(type)}"><div><b>${m.name}</b><small>${m.depth ? 'Depth ' + m.depth + ' · ' + m.temper : 'Dungeon denizen'}<br>Base HP ${m.hp} · Power ${m.power} · ${m.xp} XP · ${g.hunt?.[type] || 0} slain${gameMeat.includes(type) ? ' · Meat for stew' : ''}${carriers.includes(type) ? ' · Drops a ration' : ''}</small>${m.trait || 'Close in for a strike or pick it off from range.'}</div></article>`
      })
      .join('')
  )
}
