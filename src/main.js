import { inventory } from './inventory.js'
import { stats, points, newGearCount } from './equipment.js'
import { roomAt, chambers } from './generate.js'
import { findName, hunger, underfoot, identify, pouchCount, pouchSize, isDark } from './survival.js'
import { groundArt, fieldPanel, guide } from './field.js'
import { dangerNear, score } from './expedition.js'
import { inBlast } from './bestiary.js'
import { act, reach, log, choose, newGame, floors, gifts, dirs, distance } from './game.js'
import { drawMap } from './map.js'
import { createView } from './view.js'
import { audio } from './audio.js'
import { spriteURL } from './assets.js'

import { storage, saveBook, playable, classes, adventurer, dyes } from './saves.js'
const $ = (s) => document.querySelector(s)
const book = saveBook()
const g = {}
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
  autoHide: true,
  size: 'auto',
  thirdPerson: true,
  motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  ...storage.get('settings'),
}
const sounds = audio(options)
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
  $('#floor').textContent = (g.returning ? 'ESCAPE · F' : 'FLOOR ') + String(g.floor).padStart(2, '0')
  $('#title').textContent = floors[g.floor - 1]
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
  g.returning
    ? 'Carry the Heart to the entry portal. Escape from floor one.'
    : g.boss
      ? 'Defeat the Last Iris in the north vault.'
      : g.key
        ? 'Step onto the portal in the entry hall.'
        : 'Take a side passage to the north vault. Bring the golden key back to the portal.'
function show(which) {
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
  const head = screen === 'home' || g.status === 'play'
  if (which === 'slots') {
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
              ' · Floor ' +
              run.floor +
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
            (r.status === 'won' ? 'Escaped' : 'Fell on F' + r.floor) +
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
      '<p>Entering the crypt with a new hero will replace ' +
      escapeHTML(prev.hero.name) +
      '’s saved run on floor ' +
      prev.floor +
      '.</p>' +
      tab('create-' + slot, 'Create a new hero') +
      tab('slots', 'Keep save')
  } else if (which === 'help') {
    title = 'How to Play'
    content =
      '<p>Defeat the Last Iris on floor five, then carry its Heart back up through the entry portals. The dead start over. Your run saves after every action.</p><p class="gold">' +
      objective() +
      '</p>' +
      row('Field actions / search', 'X / C') +
      row('Shoot an arrow / light oil', 'B / O') +
      row('Move / strafe', 'W A S D') +
      row('Switch camera', 'V') +
      row('Turn 90° for free', 'Q / E or ← / →') +
      row('Strike within ' + Math.floor(reach(g)) + ' tiles', 'Space or 1') +
      row('Void Bolt / Frost Nova', '2 / 3') +
      row('Goldstorm • 30 gold', 'G') +
      row('Drink potion', '4 or H') +
      row('Take a find / eat', ', / F') +
      row('Wait • recover 3 MP', '. or R') +
      row('Inventory / map / log', 'I / M / L') +
      '<p>On touchscreens, move and turn on the left. Attack or drink a potion on the right. Tap your portrait for inventory, Goldstorm and resting.</p><p>Step into an enemy to strike. Click a foe to hit it or cast a bolt at range. Tap the magnifier for Field actions. Search when you notice a draft or uneven stone. Switch Pickup to Always ask to walk past ordinary loot. Step onto a find to inspect it or choose Take. Walk away to leave it. Tap the ground to advance, or swipe sideways to turn.</p><p class="violet">Moving and fighting cost a turn. Ordinary actions recover 1 MP. Frost Nova stops foes for at least three turns.</p>' +
      '<p>Tap your portrait or press I. Equip matching gear for set bonuses, spend gold to forge it, or sell unlocked spares. Gear changes are free. Supplies take a turn. Each level grants a relic and a talent point.</p>' +
      '<p class="gold">Every turn costs food. Each ring adds 25% and each bound item adds 50%. Eat a ration at 50 food or less. At 15 food you lose 2 melee. At zero, you lose 1 HP per turn.</p>' +
      '<p>Look for food at the north vault, bat roost and moonwell. Taking optional loot wakes foes within six steps. Linger too long and distant foes start hunting.</p>' +
      '<p>In Supplies, use a lens to identify a find or try it blind. Labels change each run. Archives replenish lenses. A sealed item can bind when worn. Remove curses at a moonwell, with a Release scroll or for 30 gold.</p>' +
      '<p>Use the magnifier to identify a find before picking it up. Throw vials or zap a wand at the closest foe ahead. Each wand has its own charges. A thrown spare weapon can be recovered near the impact.</p>' +
      '<p>Search around suspicious chests for mimics. Dark rooms limit sight until you light oil. Sleeping enemies may ignore you until disturbed. See the Bestiary under Field actions for the ones you have met.</p>' +
      '<p>Elite treasure guards drop rare gear. Ironclad resists melee, Hexproof resists spells and Hollow drains mana on hit.</p>' +
      '<p>Orange diamonds mark traps. Blood runes are visible without searching. They shatter on contact, costing you 4 HP or an enemy 12 HP. Lure pursuing monsters across them.</p>' +
      tab('close', 'Back')
  } else if (which === 'map') {
    title = floors[g.floor - 1]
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
      '</fieldset>' +
      [
        ['thirdPerson', 'Third-person camera'],
        ['sound', 'Sound effects'],
        ['music', 'Dungeon music'],
        ['motion', 'Motion effects'],
        ['autoHide', 'Fade titles and messages'],
      ]
        .map(([k, label]) => button('toggle-' + k, row(label, options[k] ? 'On' : 'Off'), 'switch'))
        .join('') +
      '<div class="settingsActions">' +
      tab('help', 'How to play') +
      (screen === 'play'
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
      gifts
        .map(([img, name, desc], i) =>
          button('pick-' + i, picture(img) + '<span><b>' + name + '</b>' + desc + '</span>', 'gift'),
        )
        .join('')
  } else {
    title = which === 'won' ? 'You Escaped' : 'You Died'
    content =
      picture(which === 'won' ? 'knight' : 'bones') +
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
  if (!modal.open) modal.showModal()
  if (which === 'map') drawMap($('#atlas'), g, true)
  if (which === 'log') $('#history').scrollTop = $('#history').scrollHeight
  modal.scrollTop = 0
}
function save() {
  $('#unsaved').hidden = book.save(slot, g)
  hud()
  if (g.status !== 'play') show(g.status)
}
function flash(color) {
  const layer = $('#flash')
  layer.style.background = 'radial-gradient(transparent 22%,' + color + ')'
  layer.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 390, fill: 'forwards' })
}
function animate(list) {
  view.effects(list)
  for (const e of list) {
    sounds.play(e.kind)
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
          '<small>' + escapeHTML(hero.name) + ' · Floor ' + book.slots[last].floor + '</small>',
        )
      : '') +
    entry('new', 'New game', picture('sword')) +
    entry('records', 'Saved games', picture('scroll')) +
    entry('settings', 'Settings', svg(icons.settings))
}
function changeScreen(next) {
  show('')
  screen = next
  for (const mode of ['home', 'create', 'play']) document.body.classList.toggle(mode, mode === next)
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
      .map((item, i) => button('role-' + i, picture(item.icon) + item.name, 'role'))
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
    Array.from($('#' + id).children).forEach((b, i) => b.setAttribute('aria-pressed', String(i === active)))
  }
  $('#specialty').textContent = c.title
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
function create(i) {
  slot = i
  draft = adventurer()
  $('#heroName').value = ''
  $('#slotName').textContent = 'Slot 0' + (slot + 1)
  changeScreen('create')
  preview()
}
function launch(run) {
  for (const k of Object.keys(g)) delete g[k]
  Object.assign(g, run)
  selected = 'strike'
  changeScreen('play')
  view.floor()
  notices(true)
  save()
}
$('#identity').addEventListener('submit', (e) => {
  e.preventDefault()
  if (screen !== 'create') return
  sounds.play('descend')
  $('#heroName').blur()
  launch(newGame(undefined, { ...draft, name: $('#heroName').value }, book.chronicle.grave))
})
function input(action, uid) {
  if (!view || !action) return
  sounds.start()
  if (action.startsWith('inv:')) return bag?.handle(action)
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
  if (screen !== 'play') {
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
      if (cmd === 'role') draft.role = classes[i].name
      else draft.dye = i
      return preview()
    }
  }
  if (screen === 'play' && g.status !== 'play') {
    if (action.startsWith('pick-')) {
      choose(g, +action.slice(-1))
      show('')
      sounds.play('level')
      save()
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
  if (action.startsWith('size-')) {
    options.size = action.slice(5)
    storage.set('settings', options)
    appearance()
    sounds.play('click')
    for (const choice of modal.querySelectorAll('.sizes button'))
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
  if (['strike', 'bolt', 'frost'].includes(action) && list[0]?.kind !== 'miss') selected = action
  animate(list)
  save()
}
const keys = {
  x: 'field',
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
  if (screen !== 'play') return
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
  if (screen !== 'play' || !view || !down || panel) return
  const dx = e.clientX - down[0],
    dy = e.clientY - down[1]
  down = null
  if (Math.abs(dx) > 42 || Math.abs(dy) > 42) {
    input(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'back' : 'forward')
    return
  }
  const target = view.pick(e.clientX, e.clientY)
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
} catch (err) {
  console.error(err)
  $('#curtain p').textContent = 'The crypt needs WebGL 2. Enable hardware acceleration and reload.'
}
