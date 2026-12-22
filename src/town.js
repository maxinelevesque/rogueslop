import { forecast } from './sky.js'
import { street, nearby } from './village.js'
import { spriteURL } from './assets.js'
import { atlas, skyline, stops } from './landscape.js'
import {
  roads,
  region,
  townState,
  completed,
  deliveries,
  allHome,
  openRoad,
  quest,
  retireValue,
} from './roads.js'
import { herald } from './society.js'
import { auction } from './legends.js'
import { workshop } from './workshop.js'
import { stories, tale, crossing, standing } from './stories.js'
import { market, stock, commission, localPrice } from './campaign.js'
import { stats } from './equipment.js'
import { ascensionReady, endings } from './beyond.js'
import { chambers } from './generate.js'
import { icon } from './item-art.js'
import { score } from './expedition.js'

export const townButton = (action, label, cls = '', disabled = false) =>
  `<button type="button" data-action="${action}" class="${cls}"${action === 'bag' ? ' aria-label="Gear"' : action === 'journal' ? ' aria-label="Quest journal"' : ''}${disabled ? ' disabled' : ''}>${label}</button>`
const b = townButton
const badge = (g, i) => {
  const c = townState(g).contracts[i]
  return c === 'done'
    ? 'Complete'
    : c === 'new'
      ? 'Quest'
      : quest(g, i).ready
        ? 'Claim reward'
        : 'In progress'
}
const image = (name) => `<img alt="" class="townFace" src="${spriteURL(name.toLowerCase())}">`

export function promptStreet(el, g, plan) {
  const p = street(g),
    r = region(g)
  const i = nearby(plan, p)
  const key = el.querySelector('.streetAction')
  key.textContent =
    i < 0
      ? 'Dungeon'
      : i === 3
        ? townState(g).deep > 1
          ? 'Dungeon lift'
          : 'Enter F1'
        : i === 4
          ? 'Overworld'
          : 'Talk to ' + r.folk[i]
  el.querySelector('.heading').textContent = ['N', 'E', 'S', 'W'][p.dir]
}
export function town(el, g, mode, selected, plan) {
  const r = region(g),
    s = townState(g),
    site = g.road.site,
    hero = stats(g)
  const map = mode === 'roads'
  const top = `<header class="roadTop"><div>${b('bag', icon('armor', r) + '<span>Gear</span>')}<span>${g.hp}/${hero.maxHp} HP</span><span>${g.food} food</span><span class="gold">${g.gold}g</span></div><div>${b('journal', icon('folio', r) + '<span>Quests</span>')}${b('settings', '<span class="roadGear" aria-label="Settings">⚙</span>')}</div></header>`
  const actions = [
    ['Shop', r.trade],
    ['Inn', r.inn],
    ['Talk', r.office],
  ]
  el.style.setProperty('--local', r.color)
  if (mode === 'walk') {
    const markers = ['Shop', 'Inn', badge(g, 0), 'Dungeon', 'Overworld']
    el.innerHTML =
      top +
      '<div class="streetTitle"><span class="heading"></span>' +
      r.town +
      '</div>' +
      markers
        .map(
          (name, i) =>
            '<button hidden class="streetSign ' +
            (i === 2 && s.contracts[0] === 'done' ? 'done' : '') +
            '" aria-label="' +
            (i < 3 ? r.folk[i] + ' · ' : '') +
            name +
            '" data-stop="' +
            i +
            '" data-action="approach-' +
            i +
            '">' +
            (i < 3 ? '<b>' + r.folk[i] + '</b>' : '') +
            '<span>' +
            name +
            '</span></button>',
        )
        .join('') +
      '<div class="streetDock">' +
      b('interact', 'Dungeon', 'streetAction') +
      b('town', 'Town guide') +
      b('roads', 'Overworld') +
      '</div>' +
      '<div class="streetHint">WASD · Move &nbsp; Q E · Turn &nbsp; Space · Interact</div>'
    promptStreet(el, g, plan)
    return
  }
  el.innerHTML =
    top +
    (map
      ? roadMap(g, selected)
      : `<div class="townBody">
    <div class="village"><canvas aria-hidden="true"></canvas>${b('walk', '← Walk around', 'walkAgain')}
      <div><span class="roadLabel">${s.secured ? 'RESTORED' : 'TOWN 0' + (site + 1)}  ·  ${completed(g)} / 5 RELICS</span><h1>${r.town}</h1></div>
    </div>
    <div class="townFoot">
      <div class="residents">${actions
        .map(([job, shop], i) =>
          b(
            'talk-' + i,
            image(r.folk[i]) +
              '<span><b>' +
              r.folk[i] +
              '</b><small>' +
              shop +
              '</small></span><em>' +
              (i === 0
                ? job
                : i === 1 && badge(g, 1) !== 'Claim reward'
                  ? 'Inn · ' + badge(g, 1)
                  : badge(g, 2 - i)) +
              '</em>',
            'resident',
          ),
        )
        .join('')}</div>
      <div class="depart">
        <div class="roadTitle">${icon('amulet', r)}<div><h2>${r.dungeon}</h2><span>${s.secured ? r.relic + ' recovered' : 'Find the ' + r.relic + ' on floor ' + r.depth}</span></div></div>
        <div class="roadButtons">${b('enter-' + g.floor, (s.deep > 1 || g.floorTurns ? 'Return' : 'Enter') + ' · F' + g.floor, 'goldButton')}${s.deep > 1 ? b('lift-list', 'Lift · ' + s.deep) : ''}${b('roads', 'Overworld', 'roadButton')}</div>
        ${allHome(g) ? b('retirement', 'Retire your hero', 'retireButton') : s.secured ? '<span class="roadHint">' + roads[site + 1].town + ' is open on the overworld.</span>' : '<span class="roadHint">Use the magnifier to return to town between fights.</span>'}
      </div>
    </div></div>`)
  if (map) atlas(el.querySelector('.atlasArt'), site, completed(g))
  else skyline(el.querySelector('.village canvas'), site)
}
function roadMap(g, i) {
  const r = roads[i],
    s = g.road.towns[i],
    here = g.road.site === i,
    open = openRoad(g, i)
  return `<div class="roadMap"><div class="roadHeading"><span class="roadLabel">${completed(g)} / 5 RELICS RECOVERED</span><h1>The Five Roads</h1></div>
    <div class="mapStage"><canvas class="atlasArt" aria-label="The road from Briarwick to Starhollow"></canvas>
      ${stops.map(([x, y], n) => `<button class="roadPin ${n === i ? 'chosenPin' : ''} ${openRoad(g, n) ? '' : 'lockedPin'}" style="left:${x}%;top:${y}%" data-action="inspect-${n}" aria-label="${roads[n].town}${n === g.road.site ? ', here' : openRoad(g, n) ? '' : ', locked'}" aria-pressed="${n === i}"><span>${n === g.road.site ? '◆ ' : ''}${roads[n].town}</span></button>`).join('')}
    </div>
    <div class="mapDetail" style="--local:${r.color}">
      ${icon('amulet', r)}<div><h2>${r.town}</h2><span>${r.dungeon} · ${r.depth} floors</span></div>
      <p>${!open ? 'Bring the ' + roads[i - 1].relic + ' back to ' + roads[i - 1].town + ' to open this road.' : s.secured ? r.relic + ' recovered.' : r.greeting}</p>
      <div class="trailEntry">${b('explore', 'Explore in 3D')}</div>
      <div class="roadButtons">${b('walk', 'Back to town')}${b('travel-' + i, here ? 'You are here' : open ? 'Travel to ' + r.town : 'Road locked', 'goldButton', here || !open)}</div>
    </div></div>`
}

function contractCard(g, i, talk = false) {
  const q = quest(g, i),
    s = townState(g),
    r = region(g)
  const state = s.contracts[i]
  return `<article class="errand"><strong>${q.title}</strong>
  ${talk ? '<p>“' + q.story + '”</p>' : '<p>' + r.folk[2 - i] + ' · ' + badge(g, i) + '</p>'}
  <div class="ice">${q.goal}${i === 0 ? ' · ' + chambers[r.room].name : ''}</div>
  <div>${state === 'done' ? 'Received' : 'Reward'} · ${q.reward}</div>
  ${talk ? (state === 'done' ? '<p class="heal">Thank you, traveller.</p>' : b('contract-' + i, state === 'new' ? 'Accept quest' : q.ready ? 'Claim reward' : 'In progress', 'tab', state === 'active' && !q.ready)) : ''}</article>`
}
function wares(g, key) {
  const [name, , , art, info] = market[key]
  const price = localPrice(g, key)
  const s = townState(g),
    sold = key === 'kit' && s.sold
  const owned = key in g.supplies ? g.supplies[key] : g[key]
  const rested =
    key === 'rest' &&
    g.hp === stats(g).maxHp &&
    g.mp === stats(g).maxMp &&
    g.food === 120 &&
    !g.poison &&
    !g.chill
  return b(
    'buy-' + key,
    icon(key === 'kit' ? commission(g) : art, region(g)) +
      '<span><b>' +
      (key === 'kit' ? 'Rare ' + commission(g) : name) +
      '</b><small>' +
      (sold || info) +
      (Number.isInteger(owned) ? ' · ' + owned + ' held' : '') +
      '</small></span><em>' +
      (sold ? 'Sold' : rested ? 'Rested' : price + 'g') +
      '</em>',
    'ware',
    !!sold || rested || g.gold < price,
  )
}
export function townPanel(g, which, notice = '') {
  const r = region(g),
    s = townState(g),
    site = g.road.site
  if (which === 'herald') return herald(g, b)
  if (which === 'workshop' || which.startsWith('pledge-'))
    return workshop(g, b, notice, which === 'workshop' ? undefined : Number(which.split('-')[1]))
  if (which.startsWith('crossing-')) {
    const n = Number(which.split('-')[1])
    const { name, text, offer } = crossing(g, n)
    return [
      name,
      `<section class="waystop"><div class="roadLabel">ON THE ROAD TO ${roads[n].town.toUpperCase()}</div>${icon('coffer', roads[n])}<p>${text}</p>
    ${b('pass-' + n + '-accept', offer[0], 'tab', g[offer[1]] < offer[2])}
    ${b('pass-' + n + '-pass', 'Keep travelling', 'tab')}</section>`,
    ]
  }
  const ledger = `<div class="roadLedger" role="status"><span>${notice}</span><b>${g.gold}g</b></div>`
  if (which.startsWith('talk-')) {
    const i = Number(which.at(-1))
    if (i === 2 && s.missing)
      return [
        'Missing person',
        '<p>Search ' +
          s.missing +
          ' different dungeon chambers to rescue ' +
          r.folk[2] +
          '.</p>' +
          b('close', 'Return', 'tab'),
      ]
    const content = `<div class="speaker">${image(r.folk[i])}<div><b>${r.folk[i]}</b><small>${[r.trade, r.inn, r.office][i]}</small></div></div>`
    return [
      [r.trade, r.inn, r.office][i],
      content +
        ledger +
        (i === 1 ? b('herald', 'Herald · Recruit & settle', 'tab') : '') +
        (i === 0 ? b('workshop', 'Workshop · ' + (g.shards || 0) + ' shards', 'tab') : '') +
        '<details class="hearth" ' +
        (notice && notice.startsWith('◆') ? 'open' : '') +
        '><summary>Conversation · ' +
        standing(s) +
        '</summary>' +
        tale(g, i, b) +
        '</details>' +
        (i === 0
          ? '<p>“' +
            (s.secured ? stories[site].dawn : r.greeting) +
            '”</p>' +
            (g.debt ? b('repay', 'Clear debt · 11,000g', 'tab', g.gold < 11000) : '') +
            auction(g, b) +
            stock(g)
              .map((k) => wares(g, k))
              .join('') +
            '<p>Sell unlocked spares from Gear.</p>'
          : (i === 1 ? wares(g, 'rest') : '') + contractCard(g, 2 - i, true)) +
        b('close', 'Back to town', 'tab'),
    ]
  }
  if (which === 'journal')
    return [
      'Quest journal',
      `<p class="gold">${r.town} · ${r.dungeon}</p><p>${forecast(g)}</p><p>Expedition code · ${g.seed}${g.challenge ? ' · Challenge' : ''}</p>${b('copy-challenge', globalThis.location?.protocol === 'file:' ? 'Copy expedition code' : 'Copy challenge link', 'tab')}
    <p>${s.secured ? r.relic + ' recovered.' : g.returning ? 'Bring the ' + r.relic + ' to the first portal.' : 'Take the ' + r.relic + ' from the north vault on floor ' + r.depth + '. Evade or defeat ' + r.guardian + '.'}</p>
    ${g.inTown ? b('herald', 'Read the Herald · Company & council', 'tab') : ''}
    ${tale(g, 0, b, true)}${g.inTown ? b('talk-0', 'Speak to ' + r.folk[0], 'tab') : ''}
    ${[0, 1].map((i) => contractCard(g, i) + (g.inTown ? b('talk-' + (2 - i), 'Speak to ' + r.folk[2 - i], 'tab') : '')).join('')}
    <p class="gold">Treasury · ${completed(g)}/5</p>
    ${roads.map((p, i) => '<div class="row"><span>' + p.relic + '</span><span>' + (g.road.towns[i].secured ? 'Home' : i === site && g.returning ? 'Carrying' : p.town) + '</span></div>').join('')}`,
    ]
  if (which === 'lift-list')
    return [
      'Dungeon lift',
      '<p>Resume a visited floor where you left it. Loot, discoveries and surviving enemies stay put.</p><div class="landings">' +
        Array.from({ length: s.deep }, (_, i) => b('enter-' + (i + 1), 'F' + (i + 1), 'tab')).join('') +
        '</div>',
    ]
  if (which === 'homecoming')
    return [
      'Relic recovered',
      `<div class="relicPrize">${icon('amulet', r)}</div><p class="gold">${r.relic} · ${r.town}</p><p>${stories[site].dawn}</p>
    <p>${s.stolen ? 'You slipped away with the relic while ' + r.guardian + ' still lived.' : r.guardian + ' has fallen.'} ${allHome(g) ? 'Dawn breaks over the Five Roads. Settle any last debts or retire in glory.' : 'The road to ' + roads[site + 1].town + ' is open.'}</p>` +
        b(allHome(g) ? 'retirement' : 'roads', allHome(g) ? 'See your legacy' : 'View the road', 'tab') +
        b('close', 'Visit town', 'tab'),
    ]
  const v = retireValue(g)
  return [
    which === 'won' ? g.ending || 'Dawn returns' : 'Retire your hero?',
    `<div class="relicPrize">${icon('amulet', roads.at(-1))}</div><p class="gold">Amulet of Daybreak · All five relics home</p>
    <p>${which === 'won' ? endings[g.ending] || 'Daylight floods the valley. The bells of Briarwick ring out as your name enters the Hall of Heroes.' : 'Retiring ends this run and records your treasure in the Hall of Heroes.'}</p>` +
      [
        ['Quests', deliveries(g) + ' / 10'],
        ['Gold', g.gold],
        ['Equipment', v.gear],
        ['Provisions', v.supplies],
        ['Treasure value', v.total + 'g'],
        ['Final score', score({ ...g, status: 'won' })],
      ]
        .map(([a, c]) => '<div class="row"><span>' + a + '</span><span>' + c + '</span></div>')
        .join('') +
      (which === 'won'
        ? b('honors', 'Hall of heroes', 'tab') + b('home', 'Title screen', 'tab')
        : (ascensionReady(g)
            ? Object.keys(endings)
                .map((e, i) => b('destiny-' + i, e, 'tab'))
                .join('')
            : '<p>Walk the inverted roads and defeat five mortal gods to unlock three new endings.</p>' +
              b('explore', 'Walk the inverted roads', 'tab')) +
          b('retire', 'Retire and record score', 'tab') +
          b('close', 'Keep adventuring', 'tab')),
  ]
}
