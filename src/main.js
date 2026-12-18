import { roomAt, chambers } from './generate.js'
import { act, choose, newGame, floors, gifts, dirs, distance } from './game.js'
import { drawMap } from './map.js'
import { createView } from './view.js'
import { audio } from './audio.js'
import { spriteURL } from './assets.js'

const $ = (s) => document.querySelector(s)
const storage = {
  get(key) {
    try {
      return JSON.parse(localStorage.getItem('undercrypt-1-' + key))
    } catch {
      return null
    }
  },
  set(key, value) {
    try {
      localStorage.setItem('undercrypt-1-' + key, JSON.stringify(value))
    } catch {}
  },
}
const g = storage.get('run') || newGame()
const options = {
  sound: true,
  music: false,
  autoHide: true,
  motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  ...storage.get('settings'),
}
const sounds = audio(options)
let view,
  panel = '',
  selected = 'strike'
const modal = $('#modal')
const svg = (path) =>
  '<svg aria-hidden="true" viewBox="0 0 16 16"><path fill-rule="evenodd" d="' + path + '"/></svg>'
const icons = {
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
  ['strike', 'sword', '1', 'Sword', 'Strike within 2 tiles'],
  ['bolt', 'bolt', '2', 'Void Bolt', '3 MP • Range 7'],
  ['frost', 'frost', '3', 'Frost Nova', '5 MP • Freeze nearby foes'],
  ['potion', 'potion', '4', 'Potion', 'Restore 16 HP'],
  ['bag', 'bag', 'I', 'Inventory', 'View stats and relics'],
]
const picture = (name, alt = '') =>
  '<img draggable="false" alt="' + alt + '" src="' + spriteURL(name) + '">'
const button = (action, text, cls = '') =>
  '<button class="' + cls + '" data-action="' + action + '">' + text + '</button>'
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
    .map((m) => '<div class="' + m.tone + '">' + m.text + '</div>')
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
function hud() {
  for (const [key, max] of [
    ['hp', 'maxHp'],
    ['mp', 'maxMp'],
  ]) {
    const el = $('#' + key)
    el.textContent = g[key] + ' / ' + g[max]
    el.parentNode.querySelector('div').style.transform = 'scaleX(' + g[key] / g[max] + ')'
  }
  $('#level').textContent = 'LV ' + g.level
  $('#gold').textContent = g.gold
  $('#stormCue').hidden = g.gold < 30
  $('#wealth').dataset.action = g.gold < 30 ? 'bag' : 'goldstorm'
  $('#wealth').setAttribute('aria-label', g.gold < 30 ? 'Gold and keys' : 'Cast Goldstorm for 30 gold')
  $('#keys').textContent = Number(g.key)
  $('#floor').textContent = 'FLOOR ' + String(g.floor).padStart(2, '0')
  $('#title').textContent = floors[g.floor - 1]
  $('#sound').innerHTML = svg(options.sound ? icons.sound : icons.muted)
  $('#sound').setAttribute('aria-label', options.sound ? 'Mute sound' : 'Enable sound')
  $('#sound').setAttribute('aria-pressed', String(options.sound))
  notices()
  $('#belt em').textContent = g.potions
  document
    .querySelectorAll('.slot')
    .forEach((b) => b.classList.toggle('chosen', b.dataset.action === selected))
  document.body.classList.toggle('still', !options.motion)
  drawMap($('#mini'), g)
}
const row = (left, right) => '<div class="row"><span>' + left + '</span><span>' + right + '</span></div>'
const tab = (id, label) => button(id, label, 'tab')
const objective = () =>
  g.boss
    ? 'Defeat the Last Iris in the north vault.'
    : g.key
      ? 'Step onto the portal in the entry hall.'
      : 'Take a side passage to the north vault. Bring the golden key back to the portal.'
function show(which) {
  panel = which
  if (!which) {
    modal.close()
    return
  }
  let title, content
  const head = g.status === 'play'
  if (which === 'help') {
    title = 'How to Play'
    content =
      '<p>Reach the fifth floor and defeat the Last Iris. The dead start over. Your run saves after every action.</p><p class="gold">' +
      objective() +
      '</p>' +
      row('Move / strafe', 'W A S D') +
      row('Turn 90° for free', 'Q / E or ← / →') +
      row('Strike within 2 tiles', 'Space or 1') +
      row('Void Bolt / Frost Nova', '2 / 3') +
      row('Goldstorm • 30 gold', 'G') +
      row('Drink potion', '4 or H') +
      row('Wait • recover 3 MP', '. or R') +
      row('Inventory / map / log', 'I / M / L') +
      '<p>Step into an enemy to strike. Click a foe to hit it or cast a bolt at range. Walk onto loot to collect it. Tap the ground to advance, or swipe sideways to turn.</p><p class="violet">Moving and fighting cost a turn. Ordinary actions recover 1 MP. Frost Nova stops foes for three turns.</p>' +
      '<p>Orange diamonds mark blood runes. They shatter on contact, costing you 4 HP or an enemy 12 HP. Lure pursuing monsters across them.</p>' +
      tab('close', 'Back to the crypt')
  } else if (which === 'map') {
    title = floors[g.floor - 1]
    const room = roomAt(g)
    const here = room ? chambers[room.kind]?.name || 'Chamber' : 'Passage'
    content =
      '<div class="sub">Floor ' +
      g.floor +
      ' · ' +
      here +
      '</div>' +
      '<canvas id="atlas" width="650" height="494"></canvas><div class="legend"><span class="ice">You</span><span class="hurt">Enemy</span><span class="gold">Treasure</span><span class="violet">Portal</span><span class="trap">Rune</span></div><p>' +
      objective() +
      '</p>' +
      tab('close', 'Close map')
  } else if (which === 'settings') {
    title = 'Rogueslop'
    content =
      '<div class="sub">THE UNDERCRYPT</div>' +
      [
        ['sound', 'Sound effects'],
        ['music', 'Dungeon music'],
        ['motion', 'Motion effects'],
        ['autoHide', 'Fade titles and messages'],
      ]
        .map(([k, label]) => button('toggle-' + k, row(label, options[k] ? 'On' : 'Off'), 'switch'))
        .join('') +
      tab('help', 'How to play') +
      tab('log', 'Adventure log') +
      tab('confirm', 'New run') +
      tab('close', 'Resume')
  } else if (which === 'confirm') {
    title = 'Abandon run?'
    content =
      '<p>Your current run will be lost. A new dungeon awaits.</p>' +
      tab('restart', 'Start over') +
      tab('settings', 'Keep playing')
  } else if (which === 'log') {
    title = 'Adventure Log'
    content =
      '<div id="history">' +
      messages(40) +
      '</div>' +
      row('Floor ' + g.floor, 'Turn ' + g.turn) +
      tab('close', 'Close log')
  } else if (which === 'bag') {
    title = 'Inventory'
    content =
      '<div class="heroRow">' +
      picture('knight') +
      '<div>Level ' +
      g.level +
      ' Knight<br><span class="violet">' +
      g.xp +
      ' / ' +
      g.next +
      ' XP</span></div></div>' +
      row('Sword damage', g.power) +
      row('Void Bolt damage', g.magic) +
      row('Frost Nova damage', g.magic - 5) +
      row('Gold', g.gold) +
      row('Golden key', g.key ? 'Found' : 'Missing') +
      '<div class="relics">' +
      gifts
        .map(([img, name], i) => '<span>' + picture(img) + name + ' ×' + g.relics[i] + '</span>')
        .join('') +
      '</div>' +
      tab('goldstorm', 'Goldstorm • 24 damage for 30 gold') +
      tab('potion', 'Drink potion (' + g.potions + ')') +
      tab('wait', 'Wait one turn • +3 MP')
  } else if (which === 'level') {
    title = 'Level ' + g.level
    content =
      '<p class="gold">Choose a relic to keep for this run.</p>' +
      gifts
        .map(([img, name, desc], i) =>
          button('pick-' + i, picture(img) + '<span><b>' + name + '</b>' + desc + '</span>', 'gift'),
        )
        .join('')
  } else {
    title = which === 'won' ? 'The Iris Falls' : 'You Died'
    content =
      picture(which === 'won' ? 'knight' : 'bones') +
      '<p>' +
      (which === 'won' ? 'You broke the curse of the Undercrypt.' : 'The crypt claims another knight.') +
      '</p>' +
      row('Floor', g.floor) +
      row('Turns', g.turn) +
      row('Enemies slain', g.kills) +
      row('Gold', g.gold) +
      tab('restart', 'Play again')
  }
  modal.innerHTML = (head ? button('close', '×', 'exit') : '') + '<h2>' + title + '</h2>' + content
  if (!modal.open) modal.showModal()
  if (which === 'map') drawMap($('#atlas'), g, true)
  if (which === 'log') $('#history').scrollTop = $('#history').scrollHeight
  modal.scrollTop = 0
}
function save() {
  storage.set('run', g)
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
    if (e.kind === 'swing' && options.motion)
      $('#rightHand img').animate(
        [
          { transform: 'none' },
          { transform: 'translate(-63%,-6%) rotate(-66deg)', offset: 0.4 },
          { transform: 'none' },
        ],
        { duration: 320, easing: 'ease-in-out' },
      )
    if (['cast', 'frost'].includes(e.kind) && options.motion)
      $('#leftHand img').animate(
        [
          { transform: 'none' },
          { transform: 'translate(18%,-7%) scale(1.24)', filter: 'brightness(2)' },
          { transform: 'none' },
        ],
        { duration: 360 },
      )
    const color = {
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
function input(action, uid) {
  if (!view) return
  sounds.start()
  if (action === 'restart') {
    Object.assign(g, newGame())
    selected = 'strike'
    view.floor()
    show('')
    notices(true)
    save()
    return
  }
  if (g.status !== 'play') {
    if (action.startsWith('pick-')) {
      choose(g, +action.slice(-1))
      show('')
      sounds.play('level')
      save()
    }
    return
  }
  if (['map', 'bag', 'settings', 'help', 'confirm', 'log', 'close'].includes(action)) {
    sounds.play('click')
    show(panel === action || action === 'close' ? '' : action)
    return
  }
  if (action === 'sound' || action.startsWith('toggle-')) {
    const prop = action === 'sound' ? 'sound' : action.slice(7)
    options[prop] = !options[prop]
    if (prop === 'autoHide') notices(true)
    if (prop === 'music' && options.music) options.sound = true
    storage.set('settings', options)
    sounds.start()
    sounds.play('click')
    hud()
    if (panel) show(panel)
    return
  }
  if (panel && panel !== 'bag') return
  if (panel) show('')
  const list = act(g, action, uid)
  if (['strike', 'bolt', 'frost'].includes(action) && list[0]?.kind !== 'miss') selected = action
  animate(list)
  save()
}
const keys = {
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
  if (event.metaKey || event.altKey || event.ctrlKey) return
  const k = event.key.toLowerCase()
  if (event.key === ' ' && event.target.matches('button:focus-visible')) return
  if (!keys[k]) return
  event.preventDefault()
  if (panel) {
    if (!event.repeat && (k === 'escape' || keys[k] === panel)) input('close')
    return
  }
  const now = performance.now()
  if (
    event.repeat &&
    (!['w', 'a', 's', 'd', 'arrowup', 'arrowdown'].includes(k) || now - previous < 205)
  )
    return
  previous = now
  input(keys[k])
})
modal.addEventListener('cancel', (e) => {
  e.preventDefault()
  input('close')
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
  down = [e.clientX, e.clientY]
  world.setPointerCapture(e.pointerId)
})
world.addEventListener('pointermove', (e) => {
  if (view && e.pointerType === 'mouse') view.hover(e.clientX, e.clientY)
})
world.addEventListener('pointerup', (e) => {
  if (!view || !down || panel) return
  const dx = e.clientX - down[0],
    dy = e.clientY - down[1]
  down = null
  if (Math.abs(dx) > 42 || Math.abs(dy) > 42) {
    input(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'back' : 'forward')
    return
  }
  const target = view.pick(e.clientX, e.clientY)
  if (target?.unit) input(distance(g, target.unit) > 2.01 ? 'bolt' : 'strike', target.unit.uid)
  else if (target?.item) {
    const u = target.item
    const [x, z] = dirs[g.dir]
    const forward = (u.x - g.x) * x + (u.z - g.z) * z
    const right = -(u.x - g.x) * z + (u.z - g.z) * x
    input(forward > 0 ? 'forward' : right > 0 ? 'east' : 'west')
  } else input('forward')
})
hud()
try {
  view = await createView(world, g, options)
  $('#curtain').hidden = true
  notices(true)
  if (g.status !== 'play') show(g.status)
} catch (err) {
  console.error(err)
  $('#curtain p').textContent = 'The crypt needs WebGL 2. Enable hardware acceleration and reload.'
}
