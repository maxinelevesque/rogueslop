// Browser "standard" layout uses physical positions, independent of button labels.
const buttons = [
  'south', 'east', 'west', 'north', 'lb', 'rb', 'lt', 'rt',
  'view', 'menu', 'ls', 'rs', 'up', 'down', 'left', 'right',
]
const directions = ['up', 'right', 'down', 'left']

export function gamepadReader() {
  let previous = new Set(), repeatAt = 0, held, scope, blocked = true
  function read(pad, now, context) {
    const down = new Set()
    buttons.forEach((name, i) => {
      if (pad.buttons[i]?.pressed) down.add(name)
    })
    // Keep a smaller release threshold so a wavering stick can't spend turns.
    function stick(index, xName, yName) {
      const x = pad.axes[index] || 0, y = pad.axes[index + 1] || 0
      const across = xName[x > 0 ? 1 : 0], along = yName[y > 0 ? 1 : 0]
      // Stay on one cardinal near the diagonal, even as the thumb wobbles.
      const bias = previous.has(across) ? 0.16 : previous.has(along) ? -0.16 : 0
      const horizontal = Math.abs(x) + bias > Math.abs(y)
      const name = horizontal ? across : along
      if (Math.abs(horizontal ? x : y) >= (previous.has(name) ? 0.35 : 0.6))
        down.add(name)
    }
    stick(0, ['left', 'right'], ['up', 'down'])
    stick(2, ['turnLeft', 'turnRight'], ['scrollUp', 'scrollDown'])
    const connected = scope === undefined
    if (context !== scope) {
      scope = context
      blocked = true
    }
    const last = previous
    previous = down
    if (!down.size) {
      held = undefined
      blocked = false
      return
    }
    if (blocked) return connected ? 'wake' : undefined
    // One command per frame. Buttons and camera turns require a new press.
    const edge = [...down].find((key) => !last.has(key))
    if (edge) {
      held = directions.includes(edge) || edge.startsWith('scroll') ? edge : undefined
      repeatAt = now + 410
      return edge
    }
    if (held && down.has(held) && down.size === 1 && now >= repeatAt) {
      repeatAt = now + (context === 'play' || context === 'walk' ? 225 : 145)
      return held
    }
  }
  return read
}

export function streetCommand(context, key, ground) {
  const move = directions.indexOf(key)
  if (move >= 0) return ['forward', 'east', 'back', 'west'][move]
  const town = context === 'walk'
  return {
    south: town ? 'interact' : 'strike',
    east: town ? 'town' : 'field',
    west: town ? 'journal' : ground || 'search',
    north: 'bag',
    lb: 'left', rb: 'right', turnLeft: 'left', turnRight: 'right',
    lt: town ? undefined : 'frost',
    rt: town ? undefined : 'bolt',
    view: town ? 'roads' : 'map',
    menu: 'settings',
    ls: town ? undefined : 'potion',
    rs: 'toggle-thirdPerson',
  }[key]
}

// Score centres within a half-plane. Prefer the same row/column, including
// wide tabs above small gear slots. Bumpers also expose a full linear order.
export function neighbour(boxes, at, direction) {
  const vertical = direction === 'up' || direction === 'down'
  const sign = direction === 'up' || direction === 'left' ? -1 : 1
  const centre = (r) => [r.left + r.width / 2, r.top + r.height / 2]
  const [x, y] = centre(boxes[at])
  let target = at, best = Infinity
  boxes.forEach((box, i) => {
    const [cx, cy] = centre(box)
    const along = sign * (vertical ? cy - y : cx - x)
    const across = Math.abs(vertical ? cx - x : cy - y)
    if (along < 3) return
    const score = along + across * 2 + (across > along ? across : 0)
    if (score < best) {
      best = score
      target = i
    }
  })
  return target
}
