import { gamepadReader, neighbour, streetCommand } from './gamepad.js'

const controls = 'button:enabled, summary, select:enabled, input:enabled:not([readonly])'
const directions = ['up', 'right', 'down', 'left']
const hints = {
  home: [['south', 'Select'], ['both', 'Cycle'], ['menu', 'Settings']],
  play: [['south', 'Strike'], ['east', 'Field'], ['west', 'Search'], ['north', 'Gear'], ['lt', 'Frost'], ['rt', 'Bolt'], ['ls', 'Potion']],
  walk: [['south', 'Interact'], ['east', 'Town guide'], ['west', 'Quests'], ['north', 'Gear'], ['view', 'Roads']],
  trail: [['south', 'Use'], ['east', 'Camp'], ['lb', 'Previous'], ['rb', 'Next']],
  keys: [['south', 'Type'], ['west', 'Delete'], ['north', 'Done'], ['east', 'Cancel']],
  menu: [['south', 'Select'], ['east', 'Back'], ['both', 'Cycle'], ['stick', 'Scroll']],
  bag: [['south', 'Select'], ['east', 'Back'], ['triggers', 'Tabs'], ['stick', 'Scroll']],
}
const labels = {
  ls: 'LS', south: 'A', east: 'B', west: 'X', north: 'Y', lt: 'LT', rt: 'RT', view: 'View',
  menu: 'Menu', both: 'LB RB', triggers: 'LT RT', lb: 'LB', rb: 'RB', stick: 'R ↕',
}
const sony = {
  ...labels, ls: 'L3', south: '×', east: '○', west: '□', north: '△', lt: 'L2', rt: 'R2',
  menu: 'Options', lb: 'L1', rb: 'R1', view: 'Create', both: 'L1 R1', triggers: 'L2 R2',
}

function focusable(root) {
  return [...root.querySelectorAll(controls)].filter((el) =>
    el.getClientRects().length && getComputedStyle(el).visibility === 'visible')
}

function firstChoice(scene, items) {
  const preferred = {
    create: '.role[aria-pressed=true]',
    bag: '.invNav [aria-pressed=true]',
    town: '.resident',
    roads: '.chosenPin',
    replace: '[data-action=slots]',
    trail: '.trailActions .goldButton',
    settings: '.sizes [aria-pressed=true]',
  }[scene]
  return (preferred && items.find((el) => el.matches(preferred))) ||
    items.find((el) => !el.matches('.exit, .closeGear, [data-action=close]')) || items[0]
}

// A separate native dialog keeps text edits reversible, including inside the bag.
function textEntry() {
  const keys = document.createElement('dialog')
  keys.id = 'padKeys'
  keys.className = 'ornate'
  keys.setAttribute('aria-label', 'Controller keyboard')
  document.body.append(keys)
  let target
  function edit(key) {
    const output = keys.querySelector('output')
    if (key === 'Done' || key === 'Cancel') {
      if (key === 'Done') {
        target.value = output.value
        target.dispatchEvent(new Event('input', { bubbles: true }))
      }
      keys.close()
    } else if (key === 'Delete') output.value = [...output.value].slice(0, -1).join('')
    else if (output.value.length < target.maxLength) output.value += key === 'Space' ? ' ' : key
  }
  keys.addEventListener('click', (e) => {
    if (e.target.matches('button')) edit(e.target.textContent)
    e.stopPropagation()
  })
  return {
    keys, edit,
    target: () => target,
    open(input) {
      target = input
      const alphabet = input.inputMode === 'numeric' ? '1234567890' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
      keys.innerHTML = '<output></output><div class="letters"></div><div class="edits"></div>'
      keys.querySelector('output').value = input.value
      for (const key of [...alphabet, 'Delete', 'Cancel', 'Done']) {
        const button = document.createElement('button')
        button.textContent = key
        keys.querySelector(key.length === 1 ? '.letters' : '.edits').append(button)
      }
      if (input.inputMode !== 'numeric') {
        const space = document.createElement('button')
        space.textContent = 'Space'
        keys.querySelector('.edits').prepend(space)
      }
      keys.showModal()
    },
  }
}

export function installCouch({ scene, send, back }) {
  const modal = document.querySelector('#modal')
  const { keys, edit, open, target } = textEntry()
  const guide = document.createElement('div')
  guide.id = 'padGuide'
  const take = document.querySelector('#take')
  const potions = document.querySelector('#belt em')
  let focus, lastScene, visible = false, glyphs = labels, hintKey
  const current = () => keys.open ? 'keys' : scene()
  const menu = (mode) => {
    if (keys.open) return keys
    if (modal.open) return modal
    if (mode === 'home') return document.querySelector('#menu')
    if (mode === 'create') return document.querySelector('#creator')
    if (mode === 'trail') return document.querySelector('.trailActions > :last-child')
    if (mode === 'town' || mode === 'roads') return document.querySelector('#town')
  }
  function mark(el) {
    if (focus === el) return
    focus?.removeAttribute('data-pad-focus')
    focus = el
    if (!el) return
    el.setAttribute('data-pad-focus', '')
    // A text field gets a virtual cursor until the user chooses to edit it.
    if (!el.matches('input')) el.focus({ preventScroll: true })
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  function sync() {
    const mode = current()
    const root = menu(mode)
    if (root && (mode !== lastScene || !focus?.isConnected || focus.disabled)) {
      const items = focusable(root)
      const same = mode === lastScene
      const action = focus?.dataset.action
      const retained = same && action && items.find((el) => el.dataset.action === action)
      const selected = same && items.includes(document.activeElement) && document.activeElement
      const edited = lastScene === 'keys' && items.includes(target()) && target()
      mark(edited || selected || retained || firstChoice(mode, items))
    } else if (!root) mark(null)
    lastScene = mode
    const host = keys.open ? keys : modal.open ? modal : document.body
    if (guide.parentNode !== host) host.append(guide)
    const prompt = mode === 'play' && !take.hidden ? take.dataset.action : ''
    const interact = mode === 'walk' && document.querySelector('.streetAction')?.textContent
    const count = mode === 'play' && potions.textContent
    const id = mode + prompt + glyphs.south + interact + count
    if (hintKey === id) return
    hintKey = id
    guide.replaceChildren()
    for (let [key, label] of hints[mode] || hints.menu) {
      if (key === 'west' && prompt)
        label = prompt === 'invoke' ? 'Invoke' : prompt === 'field' ? 'Inspect' : 'Take'
      if (key === 'south' && interact) label = interact
      if (key === 'ls') label += ' ×' + count
      const hint = document.createElement('span')
      const button = document.createElement('b')
      button.className = key
      button.textContent = glyphs[key]
      hint.append(button, label)
      guide.append(hint)
    }
  }
  function setActive(active) {
    if (active === visible) return
    visible = active
    document.body.classList.toggle('using-pad', active)
    if (active) sync()
    else {
      if (keys.open) keys.close()
      mark(null)
      lastScene = undefined
      guide.remove()
    }
  }
  function select(el) {
    // A right-stick scroll may have moved a purchase or a spell off screen.
    // Show the selection again before accepting a potentially costly action.
    const r = el.getBoundingClientRect()
    if (!el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))) {
      el.scrollIntoView({ block: 'center', inline: 'nearest' })
      return
    }
    if (el.matches('input')) return open(el)
    if (el.matches('select')) {
      el.selectedIndex = (el.selectedIndex + 1) % el.options.length
      el.dispatchEvent(new Event('change', { bubbles: true }))
      mark(document.getElementById(el.id))
    } else el.click()
  }
  function scroll(root, dy) {
    const panels = [focus?.closest('.inspection, .loadout, .packGrid'), root.querySelector('#history'),
      root.querySelector('.bagBody'), root.querySelector('.inspection'), root]
    for (const el of panels) {
      if (!el || el.scrollHeight <= el.clientHeight) continue
      const before = el.scrollTop
      el.scrollTop += dy * Math.max(60, el.clientHeight * 0.32)
      if (before !== el.scrollTop) return
    }
  }
  function command(key) {
    const mode = current(), root = menu(mode)
    if (!root) return send(streetCommand(mode, key, !take.hidden && take.dataset.action))
    if (mode === 'keys' && ['east', 'north', 'west'].includes(key))
      return edit({ east: 'Cancel', north: 'Done', west: 'Delete' }[key])
    if (key === 'east') return back()
    if (key === 'menu' && !modal.open && !keys.open) return send('settings')
    if (mode === 'trail') {
      if (directions.includes(key)) return send('stride-' + directions.indexOf(key))
      if (key === 'north') return send('bag')
      if (key === 'view') return send('roads')
    }
    if (key === 'scrollUp' || key === 'scrollDown') return scroll(root, key === 'scrollUp' ? -1 : 1)
    if (key === 'south' && focus) return select(focus)
    if (mode === 'bag' && (key === 'lt' || key === 'rt')) {
      const tabs = [...root.querySelectorAll('.invNav button')]
      const i = tabs.findIndex((el) => el.getAttribute('aria-pressed') === 'true')
      return tabs[(i + (key === 'lt' ? -1 : 1) + tabs.length) % tabs.length].click()
    }
    const items = focusable(root)
    const index = items.indexOf(focus)
    if (index < 0) return
    if (key === 'lb' || key === 'rb')
      mark(items[(index + (key === 'lb' ? -1 : 1) + items.length) % items.length])
    if (directions.includes(key))
      mark(items[neighbour(items.map((el) => el.getBoundingClientRect()), index, key)])
  }

  // Poll the browser's current snapshot. Require neutral on connect, after
  // backgrounding and when changing panels so held input cannot leak through.
  const readers = new Map()
  let activeIndex
  function reset() {
    readers.clear()
    setActive(false)
  }
  function poll(now) {
    if (document.hidden || !document.hasFocus()) return requestAnimationFrame(poll)
    let pads
    try {
      pads = navigator.getGamepads()
    } catch {
      return reset() // Stop polling if the embedding page forbids gamepads.
    }
    requestAnimationFrame(poll)
    for (const index of readers.keys()) {
      if (!pads[index]?.connected) {
        readers.delete(index)
        if (activeIndex === index) setActive(false)
      }
    }
    if (visible && (lastScene !== current() || (focus && !focus.isConnected))) sync()
    for (const pad of pads) {
      if (!pad?.connected || pad.mapping !== 'standard') continue
      if (!readers.has(pad.index)) readers.set(pad.index, gamepadReader())
      const key = readers.get(pad.index)(pad, now, visible ? current() : 'idle')
      if (!key) continue
      activeIndex = pad.index
      glyphs = /054c|playstation|dualsense|dualshock|^wireless controller$/i.test(pad.id) ? sony : labels
      if (!visible) setActive(true)
      else if (key !== 'wake') {
        command(key)
        sync()
      }
      break
    }
  }
  // A pointer/keyboard gesture always restores its own controls. Don't treat
  // synthetic clicks from the pad as a change of input device.
  window.addEventListener('pointerdown', () => {
    if (!keys.open) setActive(false)
  }, true)
  window.addEventListener('keydown', (event) => {
    if (keys.open) {
      if (event.key === 'Escape') edit('Cancel')
      event.preventDefault()
      event.stopImmediatePropagation()
    } else setActive(false)
  }, true)
  window.addEventListener('blur', reset)
  document.addEventListener('visibilitychange', reset)
  if (navigator.getGamepads) requestAnimationFrame(poll)
}
