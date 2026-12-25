import { installCouch } from './couch.js'
import { point, setOut, trailMenu, walkTrail, worldAction } from './wild.js'
import { ascensionReady, challenge, dailySeed, endRun, endings } from './beyond.js'
import { civil, inherit } from './society.js'
import { pledge, venerate, gods, instruction } from './gods.js'
import { atLandmark, invokeLabel, terrainHint } from './regions.js'
import { place, region, roads, townState, contract } from './roads.js'
import { craft, pacts } from './workshop.js'
import { crossing, travelChoice, respond } from './stories.js'
import { purchase, liftLabel } from './campaign.js'
import { village, street, walk, route, nearby } from './village.js'
import { town, townButton, townPanel, promptStreet } from './town.js'
import { inventory } from './inventory.js'
import { bid } from './legends.js'
import { award, lootDice, stats, points, newGearCount } from './equipment.js'
import { roomAt, chambers } from './generate.js'
import { findName, hunger, underfoot, identify, pouchCount, pouchSize, isDark } from './survival.js'
import { groundArt, fieldPanel, guide } from './field.js'
import { dangerNear, score } from './expedition.js'
import { inBlast } from './bestiary.js'
import {
  act,
  reach,
  log,
  choose,
  newCampaign,
  continueCampaign,
  townAction,
  floors,
  giftsFor,
  dirs,
  distance,
} from './game.js'
import { drawMap } from './map.js'
import { createView } from './view.js'
import { audio } from './audio.js'
import { spriteURL } from './assets.js'

import { storage, saveBook, playable, allClasses as classes, adventurer, dyes } from './saves.js'
const $ = (s) => document.querySelector(s)
const book = saveBook()
const g = {}
let runSeed,
  trailNote = ''
let roadMode = 'walk',
  roadSelection = 0,
  plan,
  walkingTimer
const walking = () => screen === 'town' && roadMode === 'walk'
function drawTown() {
  document.body.classList.toggle('walking', walking())
  $('#hud').hidden = !walking()
  document.body.classList.toggle('onTrail', roadMode === 'trail')
  if (roadMode === 'trail') return trailMenu($('#town'), g, trailNote, townButton)
  town($('#town'), g, roadMode, roadSelection, plan)
}
let screen = 'home',
  slot = -1,
  draft,
  selectingNew = false
const escapeHTML = (text) =>
  String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const roleOf = (hero) => classes.find((c) => c.name === hero.role)
const options = {
  sound: true,
  music: false,
  splendor: true,
  autoHide: true,
  size: 'auto',
  couch: 'auto',
  thirdPerson: true,
  motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  ...storage.get('settings'),
}
const sounds = audio(options, () => (screen === 'town' || screen === 'play' ? g : null))
let view,
  bag,
  panel = '',
  selected = 'strike'
const modal = $('#modal')
const svg = (path) =>
  '<svg aria-hidden="true" viewBox="0 0 16 16"><path fill-rule="evenodd" d="' + path + '"/></svg>'
const icons = {
  search:
    'M4 1H10V2H12V4H13V10H12V11H11L15 15H12L9 12H4V11H2V9H1V4H2V2H4ZM4 4V5H3V8H4V9H5V10H9V9H10V8H11V5H10V4H9V3H5V4Z',
  sound:
    'M1 6H4L8 2H9V14H8L4 10H1ZM11 5H12V6H13V10H12V11H11ZM13 2H14V3H15V5H16V11H15V13H14V14H13V12H14V4H13Z',
  muted: 'M0 6H3L7 2H8V14H7L3 10H0ZM10 5H12V6H14V5H16V7H15V9H16V11H14V10H12V11H10V9H11V7H10Z',
  settings:
    'M6 0H10V2L12 3L14 2L16 5L14 7V9L16 11L14 14L12 13L10 14V16H6V14L4 13L2 14L0 11L2 9V7L0 5L2 2L4 3L6 2ZM6 5H10V6H11V10H10V11H6V10H5V6H6Z',
  expand: 'M1 1H7V3H3V7H1ZM9 1H15V7H13V3H9ZM1 9H3V13H7V15H1ZM13 9H15V15H9V13H13Z',
  left: 'M2 6L8 1V5H11V6H13V8H14V15H11V9H10V8H8V12Z',
  forward: 'M1 8L8 1L15 8H10V15H6V8Z',
}
const skills = [
  ['strike', 'sword', '1', 'Strike', 'Hit within 2 tiles'],
  ['bolt', 'bolt', '2', 'Void Bolt', '3 MP • Range 7'],
  ['frost', 'frost', '3', 'Frost Nova', '5 MP • Freeze nearby foes'],
  ['potion', 'potion', '4', 'Potion', 'Restore 16 HP'],
  ['bag', 'bag', 'I', 'Inventory', 'Gear, supplies and talents'],
]
const picture = (name, alt = '') =>
  '<img draggable="false" alt="' + alt + '" src="' + spriteURL(name) + '">'
const button = (action, text, cls = '') =>
  '<button type="button" class="' + cls + '" data-action="' + action + '">' + text + '</button>'
$('#belt').innerHTML = skills
  .map(
    ([action, img, key, title, tip]) =>
      '<button aria-label="' +
      title +
      ' (' +
      key +
      ')" class="slot" data-action="' +
      action +
      '">' +
      picture(img) +
      '<kbd>' +
      key +
      '</kbd>' +
      (action === 'potion' ? '<em></em>' : '') +
      '<span class="tip"><b>' +
      title +
      '</b>' +
      tip +
      '</span></button>',
  )
  .join('')
$('#settings').innerHTML = svg(icons.settings)
$('#field').innerHTML = svg(icons.search)
$('#expand').innerHTML = svg(icons.expand)
$('#touch').innerHTML = ['left', 'forward', 'right', 'west', 'back', 'east']
  .map(
    (action, i) =>
      '<button aria-label="' +
      ['Turn left', 'Step forward', 'Turn right', 'Strafe left', 'Move back', 'Strafe right'][i] +
      '" class="small ornate" data-action="' +
      action +
      '">' +
      svg(i === 0 || i === 2 ? icons.left : icons.forward) +
      '</button>',
  )
  .join('')
const messages = (n) =>
  g.messages
    .slice(-n)
    .map((m) => '<div class="' + m.tone + '">' + escapeHTML(m.text) + '</div>')
    .join('')

// Turning and moving without a new event shouldn't bring back old notices.
const timers = new Map()
let displayedFloor,
  latestMessage,
  visibleMessages = 0
function revealFor(element, duration) {
  clearTimeout(timers.get(element))
  element.classList.remove('quiet')
  if (options.autoHide) {
    timers.set(
      element,
      setTimeout(() => element.classList.add('quiet'), duration),
    )
  }
}
function notices(reset = false) {
  if (reset || displayedFloor !== g.floor) {
    visibleMessages = 0
    displayedFloor = g.floor
    revealFor($('#location'), 3500)
  }
  if (reset || latestMessage !== g.messages.at(-1)) {
    const feed = $('#feed')
    // A fresh batch after a lull should not replay expired combat messages.
    const recent = g.messages.indexOf(latestMessage)
    if (feed.classList.contains('quiet')) visibleMessages = 0
    visibleMessages = reset
      ? Math.min(3, g.messages.length)
      : Math.min(3, visibleMessages + g.messages.length - recent - 1)
    latestMessage = g.messages.at(-1)
    feed.innerHTML = messages(visibleMessages)
    revealFor(feed, 5200)
  }
}
function fieldNotices() {
  const food = $('#hunger')
  food.hidden = g.food > 35
  food.disabled = !g.rations
  food.textContent = hunger(g) + ' · ' + (g.rations ? 'Eat ×' + g.rations : 'No food')
  const danger = []
  const hint = dangerNear(g)
  const item = underfoot(g)
  $('#field').classList.toggle('alert', !!hint || isDark(g) || !!item)
  document.body.classList.toggle('visions', !!g.visions)
  document.body.classList.toggle('dark', isDark(g) || !!g.blindness)
  if (g.units.some((u) => inBlast(u.mark, g))) danger.push('Marked! Move')
  if (terrainHint(g)) danger.push(terrainHint(g))
  if (g.snare) danger.push('Held ' + g.snare)
  if (g.blindness) danger.push('Blind ' + g.blindness)
  else if (isDark(g)) danger.push('Dark · Light oil')
  if (g.chill) danger.push('Chill ' + g.chill)
  if (g.visions) danger.push('Visions ' + g.visions)
  if (g.poison) danger.push('Poison ' + g.poison)
  if (g.rust) danger.push('Rust −' + g.rust + '%')
  if (hint) danger.push(hint)
  $('#danger').hidden = !danger.length
  $('#danger').textContent = danger.slice(0, 2).join(' · ')
  const take = $('#take')
  const seal = atLandmark(g)
  if (seal && !item) {
    take.hidden = false
    take.dataset.action = 'invoke'
    take.innerHTML =
      '<span>' +
      invokeLabel(g, seal) +
      '<small>1 turn' +
      (seal.harvested ? '' : ' · +1 starshard') +
      '</small></span>'
    return
  }
  take.hidden = !item
  if (!item) return
  const full = item.label && !item.ward && pouchCount(g) >= pouchSize
  take.dataset.action = full ? 'field' : 'take'
  take.innerHTML =
    groundArt(item) +
    '<span>' +
    (item.ward ? 'Break ward' : full ? 'Pouch full · Inspect' : 'Take ' + findName(g, item)) +
    '<small>' +
    (item.ward
      ? 'Destroys scroll · 1 noisy turn'
      : full
        ? 'Swap or use a find'
        : item.label && !g.journal[item.label].known
          ? '1 noisy turn · ' + svg(icons.search) + ' to inspect'
          : '1 turn · wakes nearby foes') +
    '</small></span>'
}

function hud() {
  fieldNotices()
  const s = stats(g)
  const found = newGearCount(g)
  const available = points(g)
  const badge = found ? '+' + found : available ? '!' : ''
  $('#portrait').dataset.badge = badge
  $('#portrait').setAttribute(
    'aria-label',
    'Character and inventory, ' + found + ' new items, ' + available + ' talent points',
  )
  $('#barrier').textContent = g.barrier ? 'Ward ' + g.barrier : ''
  $('#barrier').hidden = !g.barrier
  $('#belt [data-action=strike] .tip').innerHTML =
    '<b>Strike</b>Hit within ' + Math.floor(reach(g)) + ' tiles'
  $('#belt [data-action=potion] .tip').innerHTML =
    '<b>Potion</b>Restore ' + (16 + s.medicine) + ' HP · Cure poison'
  for (const [key, max] of [
    ['hp', 'maxHp'],
    ['mp', 'maxMp'],
  ]) {
    const el = $('#' + key)
    el.textContent = g[key] + ' / ' + s[max]
    el.parentNode.querySelector('div').style.transform = 'scaleX(' + g[key] / s[max] + ')'
  }
  const profile = $('#portrait img')
  if (profile.dataset.role !== g.hero.role) {
    profile.dataset.role = g.hero.role
    profile.src = spriteURL(roleOf(g.hero).icon)
  }
  $('#level').textContent = 'LV ' + g.level
  $('#gold').textContent = g.gold
  $('#stormCue').hidden = g.gold < 30
  $('#wealth').classList.toggle('charged', g.gold >= 30)
  $('#wealth').classList.toggle('no-key', !g.key)
  $('#wealth').classList.toggle('no-gold', g.gold === 0)
  $('#belt [data-action=bolt]').classList.toggle('spent', g.mp < 3)
  $('#belt [data-action=frost]').classList.toggle('spent', g.mp < 5)
  document
    .querySelector('#belt [data-action="potion"]')
    .classList.toggle('needed', (g.hp < s.maxHp || g.poison > 0) && g.potions > 0)
  $('#wealth').dataset.action = g.gold < 30 ? 'bag' : 'goldstorm'
  $('#wealth').setAttribute('aria-label', g.gold < 30 ? 'Gold and keys' : 'Cast Goldstorm for 30 gold')
  $('#keys').textContent = g.returning ? '♥' : Number(g.key)
  $('#floor').textContent = g.side
    ? g.side.slot === 'mirror'
      ? 'MIRROR WORLD'
      : 'WILDERNESS'
    : (g.returning ? 'ESCAPE · F' : 'FLOOR ') +
      (g.road ? g.floor + '/' + region(g).depth : String(g.floor).padStart(2, '0'))
  $('#title').textContent = g.road ? g.side?.name || region(g).dungeon : floors[g.floor - 1]
  $('#sound').innerHTML = svg(options.sound ? icons.sound : icons.muted)
  $('#sound').setAttribute('aria-label', options.sound ? 'Mute sound' : 'Enable sound')
  $('#sound').setAttribute('aria-pressed', String(options.sound))
  notices()
  $('#belt em').textContent = g.potions
  document
    .querySelectorAll('.slot')
    .forEach((b) => b.classList.toggle('chosen', b.dataset.action === selected))
  appearance()
  drawMap($('#mini'), g)
}
const row = (left, right) => '<div class="row"><span>' + left + '</span><span>' + right + '</span></div>'
const tab = (id, label) => button(id, label, 'tab')
const objective = () =>
  screen === 'home'
    ? 'Begin in Briarwick and recover the Iris Pendant on floor 5.'
    : g.road
      ? liftLabel(g)
      : g.returning
        ? 'Carry the Heart to the entry portal. Escape from floor one.'
        : g.boss
          ? 'Defeat the Last Iris in the north vault.'
          : g.key
            ? 'Step onto the portal in the entry hall.'
            : 'Take a side passage to the north vault. Bring the golden key back to the portal.'
function show(which, notice) {
  panel = which
  bag = null
  modal.classList.toggle('inventory', which === 'bag')
  if (which === 'bag') {
    modal.setAttribute('aria-label', 'Inventory')
    bag = inventory(g, modal, view, save, input, sounds, escapeHTML(g.hero.name))
    if (!modal.open) modal.showModal()
    return
  }
  modal.removeAttribute('aria-label')
  if (!which) {
    modal.close()
    return
  }
  let title, content
  const head = screen === 'home' || screen === 'create' || g.status === 'play'
  if (which === 'seeds') {
    title = 'Seeded expeditions'
    content =
      '<p>Daily and shared codes start without inherited visitors or estates. These runs earn scores but never change your world.</p>' +
      tab('daily', 'Play today · ' + dailySeed() + ' UTC') +
      '<label for="challengeSeed">Expedition code</label><input id="challengeSeed" type="text" inputmode="numeric" maxlength="10" placeholder="Enter up to 10 digits" value="' +
      (runSeed ?? '') +
      '"><small id="seedError" role="alert"></small>' +
      tab('custom-seed', 'Use this code') +
      tab('random-seed', 'Random · Family legacy')
  } else if (which.startsWith('destiny-')) {
    const name = Object.keys(endings)[Number(which.split('-')[1])]
    title = name
    content =
      '<p>' +
      endings[name] +
      '</p><p>This ends the run and records your score.</p>' +
      tab('fate-' + which.split('-')[1], 'Confirm ' + name) +
      tab('retirement', 'Back')
  } else if (
    which === 'herald' ||
    which === 'workshop' ||
    which.startsWith('pledge-') ||
    which.startsWith('talk-') ||
    which.startsWith('crossing-') ||
    ['journal', 'lift-list', 'homecoming', 'retirement'].includes(which) ||
    (which === 'won' && g.road)
  ) {
    ;[title, content] = townPanel(g, which, notice)
  } else if (which === 'slots') {
    title = selectingNew ? 'Choose a slot' : 'Saved games'
    content =
      '<div class="sub">ON THIS DEVICE</div>' +
      book.slots
        .map((run, i) => {
          const start = selectingNew || !playable(run)
          const mark = '<b class="number">0' + (i + 1) + '</b>'
          if (!run)
            return button(
              'create-' + i,
              mark + '<span>Empty slot<small>Create a hero</small></span><b>+</b>',
              'record empty',
            )
          const hero = run.hero
          const status =
            run.status === 'dead' ? 'Fallen' : run.status === 'won' ? 'Victorious' : 'Level ' + run.level
          return button(
            (start ? 'replace-' : 'load-') + i,
            mark +
              picture(roleOf(hero).icon) +
              '<span>' +
              escapeHTML(hero.name) +
              ' · ' +
              hero.role +
              '<small>' +
              status +
              ' · ' +
              place(run) +
              ' · ' +
              run.turn +
              (run.turn === 1 ? ' turn' : ' turns') +
              '</small></span><b>' +
              (start ? 'Replace' : 'Play') +
              '</b>',
            'record',
          )
        })
        .join('') +
      tab('scores', 'Hall of heroes') +
      tab('close', 'Back')
  } else if (which === 'scores') {
    title = 'Hall of heroes'
    const scores = book.chronicle.scores
    content =
      '<div class="sub">BEST RUNS ON THIS DEVICE</div>' +
      (scores
        .map(
          (r) =>
            '<article class="score">' +
            row(escapeHTML(r.hero.name) + ' · ' + escapeHTML(r.hero.role), r.score + ' pts') +
            '<small>' +
            (r.status === 'won'
              ? r.relics
                ? (r.ending || 'Retired') + ' · ' + r.quests + ' quests'
                : 'Escaped'
              : 'Fell on F' + r.floor + (r.site !== undefined ? ' · ' + roads[r.site].town : '')) +
            (r.seed != null ? ' · Seed ' + r.seed : '') +
            ' · Lv ' +
            r.level +
            ' · ' +
            r.turn +
            ' turns</small><div>' +
            escapeHTML(r.cause || '') +
            '</div></article>',
        )
        .join('') || '<p>Finish an expedition to record your score here.</p>') +
      tab('slots', 'Saved games')
  } else if (which === 'field') {
    title = 'Field actions'
    content = fieldPanel(g)
  } else if (which === 'bestiary') {
    title = 'Bestiary'
    content = guide(g, view) + tab('field', 'Back to field actions')
  } else if (which === 'replace') {
    const prev = book.slots[slot]
    title = 'Replace slot ' + (slot + 1) + '?'
    content =
      '<p>Beginning a journey with a new hero will replace ' +
      escapeHTML(prev.hero.name) +
      '’s saved run on floor ' +
      prev.floor +
      '.</p>' +
      tab('create-' + slot, 'Create a new hero') +
      tab('slots', 'Keep save')
  } else if (which === 'help') {
    title = 'How to Play'
    content =
      '<p>Recover five relics across the Five Roads. Each town has a market, inn, two contracts, a town project and its own dungeon. Bring the relic home to unlock the next road.</p><p>Use the magnifier to return to town when safe. The lift remembers your position on each floor. Taking a relic seals it until you carry the relic back through the portals. Guardians can be evaded. Death ends your run.</p><p>Wander the streets for free. Tap a sign to walk there, step into a resident to talk or press Space to interact. Town guide lists every destination. The north gate leads underground, the south gate to the overworld.</p><p class="gold">' +
      objective() +
      '</p>' +
      '<h3>Controller</h3><p>Press a button to wake your controller. Use the left stick or D-pad to move. Turn with the right stick or bumpers. In menus, move the highlight or cycle controls with the bumpers. The right stick scrolls. Triggers change inventory tabs.</p>' +
      row('Strike / Interact / Select', 'A · ×') +
      row('Field / Town guide / Back', 'B · ○') +
      row('Take, use seal or search / Quests in town', 'X · □') +
      row('Inventory', 'Y · △') +
      row('Frost Nova / Void Bolt', 'LT / RT') +
      row('Potion / Camera', 'L3 / R3') +
      row('Map / Settings', 'View / Menu') +
      '<p>On the wilderness trail, use the bumpers to choose an action. Select a text field to open the controller keyboard.</p><h3>Keyboard</h3>' +
      row('Field actions / search', 'X / C') +
      row('Use a glowing seal', 'U') +
      row('Return to town / journal', 'T / J') +
      row('Shoot an arrow / light oil', 'B / O') +
      row('Move / strafe', 'W A S D') +
      row('Switch camera', 'V') +
      row('Turn 90° for free', 'Q / E or ← / →') +
      row('Strike within ' + Math.floor(g.gear ? reach(g) : 2) + ' tiles', 'Space or 1') +
      row('Void Bolt / Frost Nova', '2 / 3') +
      row('Goldstorm • 30 gold', 'G') +
      row('Drink potion', '4 or H') +
      row('Take a find / eat', ', / F') +
      row('Wait • recover 3 MP', '. or R') +
      row('Inventory / map / log', 'I / M / L') +
      '<p>On touchscreens, move and turn on the left. Attack or drink a potion on the right. Tap your portrait for inventory, Goldstorm and resting.</p><p>Step into an enemy to strike. Click a foe to hit it or cast a bolt at range. Tap the magnifier for Field actions. Search when you notice a draft or uneven stone. Switch Pickup to Always ask to walk past ordinary loot. Step onto a find to inspect it or choose Take. Walk away to leave it. Tap the ground to advance, or swipe sideways to turn.</p><p class="violet">Moving and fighting cost a turn. Ordinary actions recover 1 MP. Frost Nova freezes ordinary foes for two turns. Guardians thaw after one. Recently thawed enemies resist another freeze for two turns.</p>' +
      '<p>Stand on a glowing seal and use the action prompt. Each new seal gives a starshard. Talk to the merchant about a town project or spend shards in the Workshop. Oaths and rank-three talent paths last for the run.</p>' +
      '<p>Guardians change tactics at half health. Red tiles mark the next attack. Step clear before it lands.</p>' +
      '<p>Tap your portrait or press I. Equip matching gear for set bonuses, spend gold to forge it, or sell unlocked spares. Gear changes are free. Supplies take a turn. Each level grants a relic and a talent point.</p>' +
      '<p class="gold">Every turn costs food. In a campaign each ring adds 15% and each bound item adds 50%. Eat a ration at 50 food or less. At 15 food you lose 2 melee. At zero, you lose 1 HP per turn.</p>' +
      '<p>Keys include food. Bats, emus, orcs and griffins drop rations. Buy more in town. Taking optional loot wakes foes within six steps. Linger too long and distant foes start hunting.</p>' +
      '<p>In Supplies, use a lens to identify a find or try it blind. Labels change each run. Archives replenish lenses. A sealed item can bind when worn. Remove curses at a moonwell, with a Release scroll or for 30 gold.</p>' +
      '<p>Use the magnifier to identify a find before picking it up. Throw vials or zap a wand at the closest foe ahead. Each wand has its own charges. A thrown spare weapon can be recovered near the impact.</p>' +
      '<p>Search around suspicious chests for mimics. Dark rooms limit sight until you light oil. Sleeping enemies may ignore you until disturbed. See the Bestiary under Field actions for the ones you have met.</p>' +
      '<p>Elite treasure guards can drop rare gear. Ironclad resists melee, Hexproof resists spells and Hollow drains mana on hit.</p>' +
      '<p>Orange diamonds mark traps. Blood runes are visible without searching. They shatter on contact, costing you 4 HP or an enemy 12 HP. Lure pursuing monsters across them.</p>' +
      tab('close', 'Back')
  } else if (which === 'map') {
    title = g.road ? region(g).dungeon : floors[g.floor - 1]
    const room = roomAt(g)
    const here = room ? chambers[room.kind]?.name || 'Chamber' : 'Passage'
    content =
      '<div class="sub">Floor ' +
      g.floor +
      ' · ' +
      here +
      ' · ' +
      Math.round((100 * Object.keys(g.seen).length) / Object.keys(g.tiles).length) +
      '% charted' +
      '</div>' +
      '<canvas id="atlas" width="650" height="494"></canvas><div class="legend"><span class="ice">You</span><span class="hurt">Enemy</span><span class="gold">Treasure</span><span style="color:#9fff69">Food</span><span style="color:#efa7ff">Find</span><span class="violet">Portal</span><span class="trap">Trap</span></div><p>' +
      objective() +
      '</p>' +
      tab('close', 'Close map')
  } else if (which === 'settings') {
    title = 'Settings'
    content =
      '<fieldset class="sizes"><legend>Interface size</legend>' +
      ['Compact', 'Auto', 'Large']
        .map((label) => {
          const size = label.toLowerCase()
          return `<button data-action="size-${size}" aria-pressed="${options.size === size}">${label}</button>`
        })
        .join('') +
      '</fieldset><fieldset class="sizes"><legend>Couch mode · TV sizing</legend>' +
      ['Auto', 'On', 'Off']
        .map((label) => {
          const mode = label.toLowerCase()
          return `<button data-action="couch-${mode}" aria-pressed="${options.couch === mode}">${label}</button>`
        })
        .join('') +
      '</fieldset>' +
      [
        ['thirdPerson', 'Third-person camera'],
        ['sound', 'Sound effects'],
        ['music', 'Dungeon music'],
        ['splendor', 'Reflections & dense particles'],
        ['motion', 'Motion effects'],
        ['autoHide', 'Fade titles and messages'],
      ]
        .map(([k, label]) => button('toggle-' + k, row(label, options[k] ? 'On' : 'Off'), 'switch'))
        .join('') +
      '<div class="settingsActions">' +
      tab('help', 'How to play') +
      (['play', 'town'].includes(screen)
        ? tab('log', 'Adventure log') + tab('leave', 'Save &amp; return to title') + tab('close', 'Resume')
        : tab('close', 'Back')) +
      '</div>'
  } else if (which === 'log') {
    title = 'Adventure Log'
    content =
      '<div id="history">' +
      messages(40) +
      '</div>' +
      row('Floor ' + g.floor, 'Turn ' + g.turn) +
      tab('close', 'Close log')
  } else if (which === 'level') {
    title = 'Level ' + g.level
    content =
      '<p class="gold">Choose a relic for this run.</p>' +
      (points(g) ? '<p>Spend your talent points in Inventory → Talents.</p>' : '') +
      giftsFor(g)
        .map(([img, name, desc], i) =>
          button('pick-' + i, picture(img) + '<span><b>' + name + '</b>' + desc + '</span>', 'gift'),
        )
        .join('')
  } else {
    title = which === 'won' ? 'You Escaped' : 'You Died'
    content =
      picture(which === 'won' ? roleOf(g.hero).icon : 'bones') +
      '<p>' +
      (which === 'won'
        ? 'You broke the curse of the Undercrypt.'
        : escapeHTML(g.messages.at(-1)?.text || 'The crypt claims another soul.')) +
      '</p>' +
      row('Score', score(g)) +
      row('Deepest floor', g.deepest) +
      row('Turns', g.turn) +
      row('Enemies slain', g.kills) +
      row('Gold', g.gold) +
      tab('retry', 'Create another hero') +
      tab('home', 'Title screen')
  }
  modal.innerHTML = (head ? button('close', '×', 'exit') : '') + '<h2>' + title + '</h2>' + content
  if (g.road) {
    modal.style.setProperty('--local', region(g).color)
  }
  if (!modal.open) modal.showModal()
  if (which === 'map') drawMap($('#atlas'), g, true)
  if (which === 'log') $('#history').scrollTop = $('#history').scrollHeight
  modal.scrollTop = 0
}
function save() {
  if (screen === 'town' && g.vaultPrize) {
    fanfare('Vault liberated', g.vaultPrize)
    delete g.vaultPrize
  }
  $('#unsaved').hidden = book.save(slot, g)
  if (screen === 'town') drawTown()
  else hud()
  if (g.status !== 'play') show(g.status)
}
function flash(color) {
  const layer = $('#flash')
  layer.style.background = 'radial-gradient(transparent 22%,' + color + ')'
  layer.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 390, fill: 'forwards' })
}
function fanfare(caption, title) {
  const banner = document.createElement('aside')
  banner.className = 'fanfare'
  const label = document.createElement('small')
  label.textContent = '✦ ' + caption + ' ✦'
  banner.append(label, document.createTextNode(title))
  document.querySelector('.fanfare')?.remove()
  $('#game').append(banner)
  setTimeout(() => banner.remove(), options.motion ? 2100 : 1350)
}
function animate(list) {
  if (g.faith && g.faith.deadline - g.turn === 8)
    fanfare('Eight turns remain', g.faith.heretic ? 'Vengeance' : instruction(g))
  const boss = g.units.find((u) => u.boss && u.awake)
  if (boss && !boss.announced && g.road) {
    boss.announced = true
    fanfare(g.side?.name || 'Guardian of ' + region(g).relic, boss.title || region(g).guardian)
  } else if (list.some((e) => e.kind === 'descend') && g.road)
    fanfare(g.returning ? 'Ascent' : 'Descent', region(g).dungeon + ' · ' + g.floor)
  view.effects(list)
  for (const e of list) {
    sounds.play(e.kind, e)
    if (e.kind === 'swing' && options.motion && !options.thirdPerson)
      $('#rightHand img').animate(
        [
          { transform: 'none' },
          { transform: 'translate(-63%,-6%) rotate(-66deg)', offset: 0.4 },
          { transform: 'none' },
        ],
        { duration: 320, easing: 'ease-in-out' },
      )
    if (['cast', 'frost'].includes(e.kind) && options.motion && !options.thirdPerson)
      $('#leftHand img').animate(
        [
          { transform: 'none' },
          { transform: 'translate(18%,-7%) scale(1.24)', filter: 'brightness(2)' },
          { transform: 'none' },
        ],
        { duration: 360 },
      )
    const color = {
      bomb: '#ff5319',
      goldstorm: '#ffb800',
      frost: '#3ee6ff',
      ouch: '#fe1133',
      heal: '#32ff8a',
      cast: '#ca59ff',
      descend: '#ffddff',
    }[e.kind]
    if (color && options.motion) flash(color)
  }
}
function appearance() {
  document.documentElement.dataset.size = options.size
  document.documentElement.dataset.couch = options.couch
  document.body.classList.toggle('still', !options.motion)
  document.body.classList.toggle('third', options.thirdPerson)
}
function menu() {
  const last = book.latest(),
    hero = book.slots[last]?.hero
  const entry = (id, label, icon, extra = '') =>
    button(id, '<span>' + icon + label + '</span>' + extra, 'command')
  $('#menu').innerHTML =
    (hero
      ? entry(
          'load-' + last,
          'Continue',
          picture(roleOf(hero).icon),
          '<small>' + escapeHTML(hero.name) + ' · ' + place(book.slots[last]) + '</small>',
        )
      : '') +
    entry(
      'new',
      challenge(location.hash.slice(6)) != null && location.hash.startsWith('#seed=')
        ? 'New challenge'
        : 'New game',
      picture('sword'),
    ) +
    entry('records', 'Saved games', picture('scroll')) +
    entry('settings', 'Settings', svg(icons.settings))
}
function changeScreen(next) {
  show('')
  clearTimeout(walkingTimer)
  document.body.classList.remove('walking', 'onTrail')
  screen = next
  for (const mode of ['home', 'create', 'play', 'town']) document.body.classList.toggle(mode, mode === next)
  $('#town').hidden = next !== 'town'
  if (next === 'town') {
    plan = village(g.road.site)
    view.village(plan, street(g))
    roadSelection = g.road.site
    roadMode = 'walk'
    $('#town').scrollTop = 0
  }
  $('#cover').hidden = next !== 'home'
  $('#creator').hidden = next !== 'create'
  $('#hud').hidden = next !== 'play'
  down = null
  if (next === 'home') {
    view.stop()
    menu()
  }
}
function preview() {
  const c = roleOf(draft)
  if (!$('#roles').childElementCount)
    $('#roles').innerHTML = classes
      .map((item, i) =>
        i < 5 || book.chronicle.unlocked?.[item.name]
          ? button('role-' + i, picture(item.icon) + '<span>' + item.name + '</span>', 'role')
          : '',
      )
      .join('')
  if (!$('#dyes').childElementCount)
    $('#dyes').innerHTML = dyes
      .map(
        ([name, color], i) =>
          '<button type="button" style="--tone:' +
          color +
          '" data-action="dye-' +
          i +
          '" aria-label="' +
          name +
          '" title="' +
          name +
          '"></button>',
      )
      .join('')
  for (const [id, active] of [
    ['roles', classes.indexOf(c)],
    ['dyes', draft.dye],
  ]) {
    Array.from($('#' + id).children).forEach((b, i) =>
      b.setAttribute(
        'aria-pressed',
        String((id === 'roles' ? Number(b.dataset.action.split('-')[1]) : i) === active),
      ),
    )
  }
  $('#specialty').textContent = c.name + ' · ' + c.title
  $('#attributes').innerHTML = [
    ['HP', c.hp],
    ['MP', c.mp],
    ['Blade', c.power],
    ['Magic', c.magic],
  ]
    .map(([text, val]) => '<span>' + text + ' <b>' + val + '</b></span>')
    .join('')
  view.preview(draft, $('#stage'))
}
function selectSeed(seed) {
  runSeed = seed
  $('#slotName').textContent = 'Slot 0' + (slot + 1) + ' · ' + (seed == null ? 'Random' : seed) + ' ▾'
}
function create(i) {
  slot = i
  draft = adventurer()
  $('#heroName').value = ''
  $('#roles').replaceChildren()
  selectSeed(location.hash.startsWith('#seed=') ? challenge(location.hash.slice(6)) : undefined)
  changeScreen('create')
  preview()
}
function launch(run) {
  for (const k of Object.keys(g)) delete g[k]
  Object.assign(g, continueCampaign(run))
  resume()
}
function resume(arriving = false) {
  selected = 'strike'
  changeScreen(g.inTown ? 'town' : 'play')
  if (!g.inTown) {
    view.floor(arriving)
    notices(true)
  }
  save()
}
$('#identity').addEventListener('submit', (e) => {
  e.preventDefault()
  if (screen !== 'create') return
  sounds.play('descend')
  $('#heroName').blur()
  const run = newCampaign(
    runSeed,
    { ...draft, name: $('#heroName').value },
    runSeed == null ? book.chronicle.grave : null,
  )
  if (runSeed != null) run.challenge = true
  launch(run.challenge ? run : inherit(run, book.chronicle.world))
})
function streetStep(action) {
  const p = street(g),
    result = walk(plan, p, action)
  if (result?.moved) {
    if (action !== 'left' && action !== 'right') g.skySteps = (g.skySteps || 0) + 1
    view.walk(p)
    promptStreet($('#town'), g, plan)
    $('#unsaved').hidden = book.save(slot, g)
    sounds.play(action === 'left' || action === 'right' ? 'turn' : 'step')
  }
  if (result?.action) input(result.action)
  return result
}
function approach(i) {
  const path = route(plan, street(g), i)
  if (!path) return
  function advance() {
    if (!walking() || panel || g.status !== 'play') return
    if (!path.length) return input(plan.stops[i].action)
    const action = path.shift()
    streetStep(action)
    walkingTimer = setTimeout(
      advance,
      options.motion ? (action === 'left' || action === 'right' ? 285 : 195) : 45,
    )
  }
  advance()
}
function input(action, uid) {
  if (!view || !action) return
  clearTimeout(walkingTimer)
  sounds.start()
  if (screen === 'create') {
    if (action === 'seeds') return show('seeds')
    if (panel === 'seeds' && ['custom-seed', 'daily', 'random-seed'].includes(action)) {
      const seed =
        action === 'daily'
          ? dailySeed()
          : action === 'custom-seed'
            ? challenge($('#challengeSeed').value)
            : undefined
      if (action === 'custom-seed' && seed == null) {
        $('#seedError').textContent = 'Use a whole number from 0 to 4294967295.'
        return
      }
      selectSeed(seed)
      return show('')
    }
  }
  if (action.startsWith('inv:')) return bag?.handle(action)
  if (action === 'honors') {
    changeScreen('home')
    selectingNew = false
    return show('scores')
  }
  if (action === 'leave' || action === 'home') {
    if (action === 'leave') save()
    changeScreen('home')
    return
  }
  if (action === 'retry') {
    const free = book.slots.indexOf(null)
    if (free === -1) {
      changeScreen('home')
      selectingNew = true
      show('replace')
    } else create(free)
    return
  }
  if (panel === 'journal' && action === 'copy-challenge') {
    const text =
      location.protocol === 'file:'
        ? String(g.seed)
        : location.origin + location.pathname + '#seed=' + g.seed
    const target = $('[data-action="copy-challenge"]')
    const fallback = () => {
      const code = document.createElement('input')
      code.readOnly = true
      code.value = text
      target.replaceWith(code)
      code.select()
    }
    if (!navigator.clipboard) return fallback()
    return navigator.clipboard.writeText(text).then(() => (target.textContent = 'Copied'), fallback)
  }
  if (g.status === 'play' && action === 'journal') return show('journal')
  if (screen === 'town' && g.status === 'play') {
    const [cmd, param] = action.split('-'),
      n = Number(param)
    if (panel === 'retirement' && cmd === 'destiny' && ascensionReady(g)) return show(action)
    if (panel === 'destiny-' + n && cmd === 'fate' && endRun(g, n)) return save()
    if (action === 'explore') {
      if (panel === 'retirement' && !g.inverted) worldAction(g, 'invert')
      show('')
      roadMode = 'trail'
      trailNote = ''
      setOut(g)
      view.explore()
      return save()
    }
    if (roadMode === 'trail') {
      if (cmd === 'stride') {
        trailNote = walkTrail(g, n) ? '' : 'The way is sealed.'
        return save()
      }
      if (cmd === 'wild') {
        trailNote = worldAction(g, param) || 'Nothing here for now.'
        if (param === 'invert') view.explore()
        return save()
      }
      if (cmd === 'port') {
        const p = point(g)
        if (!p || p.i !== n) return
        if (!g.inverted && p.kind === 'town') return input(g.road.site === n ? 'walk' : 'travel-' + n)
        if (n !== g.road.site) {
          if (crossing(g, n)) return show('crossing-' + n)
          const cursor = setOut(g)
          if (!townAction(g, 'travel', n)) return
          cursor.base = n
        }
        if (!townAction(g, 'outpost')) return resume()
        sounds.play('descend')
        return resume(true)
      }
      if (['walk', 'town', 'roads'].includes(action)) view.village(plan, street(g))
    }
    if (walking() && !panel) {
      if (cmd === 'approach') return approach(n)
      if (action === 'interact') {
        const i = nearby(plan, street(g))
        return i < 0 ? approach(3) : input(plan.stops[i].action)
      }
      if (streetStep(action)) return
    }
    if (action === 'herald') return show('herald')
    if (cmd === 'civic' && panel === 'herald') {
      const msg = civil(g, param, Number(action.split('-')[2]))
      if (msg) {
        log(g, msg, 'gold')
        save()
        view.village(plan, street(g))
        show('herald')
      }
      return
    }
    if (action === 'gate') return townState(g).deep > 1 ? show('lift-list') : input('enter-1')
    if (action === 'walk' || action === 'town' || action === 'roads' || cmd === 'inspect') {
      show('')
      if (cmd === 'inspect') roadSelection = n
      else {
        roadMode = action
        roadSelection =
          action === 'roads' && townState(g).secured && roads[g.road.site + 1]
            ? g.road.site + 1
            : g.road.site
        $('#town').scrollTop = 0
      }
      sounds.play('click')
      return drawTown()
    }
    if (cmd === 'travel' && crossing(g, n)) return show('crossing-' + n)
    if (cmd === 'pass') {
      if (panel !== 'crossing-' + n || !travelChoice(g, n, action.split('-')[2])) return
      const portal = roadMode === 'trail' && point(g)?.i === n && (g.inverted || point(g)?.kind === 'vault')
      const cursor = portal ? setOut(g) : null
      if (townAction(g, 'travel', n)) {
        if (portal) {
          cursor.base = n
          if (townAction(g, 'outpost')) return resume(true)
        }
        sounds.play('level')
        return resume()
      }
      return
    }
    if (['enter', 'travel', 'retire'].includes(cmd)) {
      if (!townAction(g, cmd, n)) return
      sounds.play(cmd === 'enter' ? 'descend' : 'level')
      return resume(cmd === 'enter')
    }
    if (cmd === 'talk' || action === 'lift-list' || action === 'retirement') {
      sounds.play('click')
      return show(action)
    }
    if (action === 'workshop' || (cmd === 'pledge' && g.pact == null && pacts[n])) return show(action)
    if (['mix', 'attune', 'oath'].includes(cmd)) {
      if (cmd === 'oath' ? panel !== 'pledge-' + n : panel !== 'workshop') return
      const result = craft(g, cmd, n)
      if (!result) return
      log(g, result, 'gold')
      save()
      sounds.play('level')
      const top = modal.scrollTop
      show('workshop', result)
      modal.scrollTop = top
      return
    }
    if (panel === 'talk-0' && (cmd === 'lot' || action === 'repay')) {
      let msg
      if (action === 'repay' && g.debt && g.gold >= 11000) {
        g.gold -= 11000
        delete g.debt
        msg = 'The account is closed.'
      }
      if (cmd === 'lot') msg = bid(g, n, award, lootDice(g, g.road.site, n, 1123))
      if (msg) {
        log(g, msg, 'gold')
        save()
        sounds.play('level')
        show(panel, msg)
      }
      return
    }
    if (cmd === 'reply' && panel === 'talk-' + n) {
      const result = respond(g, n, action.split('-')[2])
      if (result) {
        log(g, result, 'gold')
        if (townState(g).choice === 'town') view.village(plan, street(g))
        save()
        sounds.play('loot')
        show(panel, '◆ ' + result)
      }
      return
    }
    if (cmd === 'buy' || cmd === 'contract') {
      const message = cmd === 'buy' ? purchase(g, param) : contract(g, n)
      if (!message) return
      const y = modal.scrollTop
      log(g, message, 'gold')
      save()
      sounds.play('loot')
      show(panel, message)
      modal.scrollTop = y
      return
    }
  }
  if (screen !== 'play' && screen !== 'town') {
    if (!panel && action !== 'settings') sounds.play('click')
    const [cmd, num] = action.split('-')
    const i = Number(num)
    if (action === 'new') {
      const free = book.slots.indexOf(null)
      selectingNew = true
      return free < 0 ? show('slots') : create(free)
    }
    if (action === 'records') {
      selectingNew = false
      return show('slots')
    }
    if (action === 'slots' || action === 'scores') return show(action)
    if (cmd === 'replace') {
      slot = i
      return show('replace')
    }
    if (cmd === 'load') {
      slot = i
      return launch(book.load(i))
    }
    if (cmd === 'create') return create(i)
    if (cmd === 'spin') return view.spin(num === 'left' ? -1 : 1)
    if (cmd === 'role' || cmd === 'dye') {
      if (cmd === 'role') {
        draft.role = classes[i].name
        if (!draft.customDye) draft.dye = [0, 1, 0, 3, 5, 2, 4][i]
      } else {
        draft.dye = i
        draft.customDye = true
      }
      return preview()
    }
  }
  if (['play', 'town'].includes(screen) && g.status !== 'play') {
    if (action.startsWith('pick-')) {
      choose(g, +action.slice(-1))
      show('')
      sounds.play('level')
      save()
    }
    return
  }
  if (panel === 'field' && action === 'venerate' && venerate(g)) {
    log(g, 'The Ascended · ' + instruction(g), 'gold')
    save()
    show('')
    sounds.play('level')
    return
  }
  if (panel === 'field' && action.startsWith('faith-')) {
    const n = Number(action.split('-')[1])
    if (pledge(g, n)) {
      log(g, gods[n][0] + ' · ' + instruction(g), 'gold')
      save()
      show('')
      fanfare('A covenant sealed', gods[n][0])
      sounds.play('level')
    }
    return
  }
  if (panel === 'field' && (action === 'pickup-mode' || action === 'inspect-find')) {
    if (action === 'pickup-mode') g.manual = !g.manual
    else {
      const message = identify(g, underfoot(g)?.label)
      if (!message) return
      log(g, message, 'ice')
    }
    save()
    return show('field')
  }
  if (action === 'supplies') {
    show('bag')
    return bag.handle('inv:page:supplies')
  }
  if (['field', 'bestiary', 'map', 'bag', 'settings', 'help', 'log', 'close'].includes(action)) {
    sounds.play('click')
    show(panel === action || action === 'close' ? '' : action)
    return
  }
  if (action.startsWith('size-') || action.startsWith('couch-')) {
    const [setting, value] = action.split('-')
    options[setting] = value
    storage.set('settings', options)
    appearance()
    sounds.play('click')
    for (const choice of modal.querySelectorAll('.sizes [data-action^="' + setting + '-"]'))
      choice.setAttribute('aria-pressed', String(choice.dataset.action === action))
    return
  }
  if (action === 'sound' || action.startsWith('toggle-')) {
    const prop = action === 'sound' ? 'sound' : action.slice(7)
    options[prop] = !options[prop]
    if (prop === 'autoHide' && screen === 'play') notices(true)
    if (prop === 'thirdPerson') view.resize()
    if (prop === 'music' && options.music) options.sound = true
    storage.set('settings', options)
    sounds.start()
    sounds.play('click')
    appearance()
    if (screen === 'play') hud()
    if (panel) show(panel)
    return
  }
  if (screen !== 'play') return
  if (panel && panel !== 'bag' && panel !== 'field') return
  if (panel) show('')
  const list = act(g, action, uid)
  if (g.inTown) {
    resume()
    if (list.some((f) => f.kind === 'homecoming')) {
      sounds.play('level')
      show('homecoming')
    } else sounds.play('descend')
    return
  }
  if (['strike', 'bolt', 'frost'].includes(action) && list[0]?.kind !== 'miss') selected = action
  animate(list)
  save()
}
const keys = {
  x: 'field',
  u: 'invoke',
  j: 'journal',
  t: 'lift',
  c: 'search',
  b: 'shoot',
  o: 'lantern',
  v: 'toggle-thirdPerson',
  w: 'forward',
  s: 'back',
  a: 'west',
  d: 'east',
  q: 'left',
  e: 'right',
  arrowup: 'forward',
  arrowdown: 'back',
  arrowleft: 'left',
  arrowright: 'right',
  ' ': 'strike',
  1: 'strike',
  2: 'bolt',
  3: 'frost',
  4: 'potion',
  h: 'potion',
  g: 'goldstorm',
  f: 'eat',
  ',': 'take',
  '.': 'wait',
  r: 'wait',
  i: 'bag',
  m: 'map',
  l: 'log',
  '?': 'help',
  escape: 'settings',
}
let previous = 0
window.addEventListener('keydown', (event) => {
  if (event.metaKey || event.altKey || event.ctrlKey || event.target.matches?.('select,input')) return
  const k = event.key.toLowerCase()
  if (screen === 'town' && roadMode === 'trail' && !panel) {
    const dir = ['w', 'd', 's', 'a', 'arrowup', 'arrowright', 'arrowdown', 'arrowleft'].indexOf(k)
    if (dir >= 0) {
      event.preventDefault()
      if (event.repeat && performance.now() - previous < 150) return
      previous = performance.now()
      return input('stride-' + (dir % 4))
    }
    if ((k === ' ' || k === 'enter') && !event.target.matches('button:focus-visible')) {
      event.preventDefault()
      if (!event.repeat) input($('.trailActions .goldButton:not(:disabled)')?.dataset.action)
      return
    }
  }
  if (
    walking() &&
    !panel &&
    g.status === 'play' &&
    [
      'w',
      'a',
      's',
      'd',
      'arrowup',
      'arrowdown',
      'arrowleft',
      'arrowright',
      'q',
      'e',
      ' ',
      'enter',
      'v',
      '?',
    ].includes(k)
  ) {
    if ((k === ' ' || k === 'enter') && event.target.matches('button:focus-visible')) return
    event.preventDefault()
    const now = performance.now()
    if (event.repeat && ([' ', 'enter', 'v', '?'].includes(k) || now - previous < 205)) return
    previous = now
    input(k === ' ' || k === 'enter' ? 'interact' : keys[k])
    return
  }
  if (screen === 'town' && !panel && !event.repeat && ['i', 'j', 'm', 'escape'].includes(k)) {
    event.preventDefault()
    input(
      k === 'm'
        ? roadMode === 'roads'
          ? 'walk'
          : 'roads'
        : k === 'escape' && !walking()
          ? 'walk'
          : keys[k],
    )
    return
  }
  if (screen !== 'play') {
    if (k === 'escape' && view) {
      event.preventDefault()
      if (panel) input('close')
      else if (screen === 'create') input('home')
    }
    return
  }
  if (event.key === ' ' && event.target.matches('button:focus-visible')) return
  if (!keys[k]) return
  event.preventDefault()
  if (panel) {
    if (!event.repeat && (k === 'escape' || keys[k] === panel)) {
      if (k === 'escape' && bag?.back()) return
      input('close')
    }
    return
  }
  const now = performance.now()
  if (event.repeat && (!['w', 'a', 's', 'd', 'arrowup', 'arrowdown'].includes(k) || now - previous < 205))
    return
  previous = now
  input(keys[k])
})
modal.addEventListener('cancel', (e) => {
  e.preventDefault()
  if (!bag?.back()) input('close')
})
document.addEventListener('click', (e) => {
  const button = e.target.closest('button')
  if (button) {
    if (e.detail) button.blur()
    input(button.dataset.action)
  } else if (e.target === modal) {
    const b = modal.getBoundingClientRect()
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
      input('close')
  }
})
const world = $('#world')
let down
world.addEventListener('pointerdown', (e) => {
  if (screen !== 'play' && !walking()) return
  down = [e.clientX, e.clientY]
  world.setPointerCapture(e.pointerId)
})
world.addEventListener('pointercancel', () => {
  down = null
})
world.addEventListener('pointermove', (e) => {
  if (screen === 'play' && view && e.pointerType === 'mouse') view.hover(e.clientX, e.clientY)
})
world.addEventListener('pointerup', (e) => {
  if ((screen !== 'play' && !walking()) || !view || !down || panel) return
  const dx = e.clientX - down[0],
    dy = e.clientY - down[1]
  down = null
  if (Math.abs(dx) > 42 || Math.abs(dy) > 42) {
    input(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'back' : 'forward')
    return
  }
  const target = view.pick(e.clientX, e.clientY)
  if (walking()) return input(target >= 0 ? 'approach-' + target : 'forward')
  if (target?.unit) input(distance(g, target.unit) > reach(g) ? 'bolt' : 'strike', target.unit.uid)
  else if (target?.item) {
    const u = target.item
    const [x, z] = dirs[g.dir]
    const forward = (u.x - g.x) * x + (u.z - g.z) * z
    const right = -(u.x - g.x) * z + (u.z - g.z) * x
    input(
      Math.abs(right) > Math.abs(forward)
        ? right > 0
          ? 'east'
          : 'west'
        : forward < 0
          ? 'back'
          : 'forward',
    )
  } else input('forward')
})
appearance()
menu()
$('#sparks').innerHTML = Array.from(
  { length: 42 },
  () =>
    '<i style="left:' +
    Math.random() * 100 +
    '%;animation-duration:' +
    (5 + Math.random() * 7) +
    's;animation-delay:-' +
    Math.random() * 12 +
    's"></i>',
).join('')
try {
  view = await createView(world, g, options)
  $('#curtain').hidden = true
  installCouch({
    scene: () => panel || (screen === 'town' ? roadMode : screen),
    send: input,
    back() {
      if (bag?.back()) return
      if (panel) input('close')
      else if (screen === 'create') input('home')
      else if (screen === 'town') input('walk')
    },
  })
} catch (err) {
  console.error(err)
  $('#curtain p').textContent = 'The crypt needs WebGL 2. Enable hardware acceleration and reload.'
}
