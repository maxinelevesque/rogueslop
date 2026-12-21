import { id } from './generate.js'
import { townState } from './roads.js'

// The street and the last dungeon landing have independent coordinates.
// Buildings, the camera and the route finder share this plan.
const directions = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
]
const steps = ['forward', 'east', 'back', 'west']
export function village(site) {
  const tiles = {},
    houses = [],
    gardens = []
  const mirror = site % 2 ? -1 : 1
  const stops = [
    { x: -mirror, z: 1, action: 'talk-0' },
    { x: mirror, z: 1, action: 'talk-1' },
    { x: mirror, z: -2, action: 'talk-2' },
    { x: 0, z: -5, action: 'gate' },
    { x: 0, z: 5, action: 'roads' },
  ]
  for (let x = -6; x <= 6; x++) for (let z = -5; z <= 5; z++) tiles[id(x, z)] = true
  for (const sign of [-1, 1]) {
    for (const z of [-4, 0, 4]) {
      const x = sign * 4
      houses.push({ x, z, shop: z === 0 && sign === -mirror, inn: z === 0 && sign === mirror })
      for (let i = x - 1; i <= x + 1; i++) for (let j = z - 1; j <= z + 1; j++) delete tiles[id(i, j)]
    }
    for (const z of [-4, 4]) {
      const x = sign * 2
      gardens.push({ x, z })
      delete tiles[id(x, z)]
    }
  }
  for (const z of [-5, 5]) for (const x of [-2, -1, 0, 1, 2]) delete tiles[id(x, z)]
  return { tiles, houses, gardens, stops }
}
export function street(g) {
  return (townState(g).street ??= { x: 0, z: 3, dir: 0 })
}
export function nearby(plan, p) {
  const [dx, dz] = directions[p.dir]
  return plan.stops.findIndex((o) => o.x === p.x + dx && o.z === p.z + dz)
}
export function walk(plan, p, action) {
  if (action === 'left' || action === 'right') {
    p.dir = (p.dir + (action === 'left' ? 3 : 1)) % 4
    return { moved: true }
  }
  const offset = steps.indexOf(action)
  if (offset < 0) return
  const [dx, dz] = directions[(offset + p.dir) % 4]
  const x = p.x + dx,
    z = p.z + dz
  const stop = plan.stops.find((o) => o.x === x && o.z === z)
  if (stop) return { action: stop.action }
  if (!plan.tiles[id(x, z)]) return { blocked: true }
  Object.assign(p, { x, z })
  return { moved: true }
}

// Tapping a sign walks to an adjacent free square, then faces the resident.
export function route(plan, p, index) {
  const goal = plan.stops[index]
  const queue = [{ ...p, path: [] }],
    seen = new Set([id(p.x, p.z)])
  for (const { x, z, path } of queue) {
    for (const [i, [dx, dz]] of directions.entries()) {
      const a = x + dx,
        b = z + dz,
        key = id(a, b)
      if (a === goal.x && b === goal.z) {
        const turn = (i - p.dir + 4) % 4
        return [...path, ...[[], ['right'], ['right', 'right'], ['left']][turn]]
      }
      if (seen.has(key) || !plan.tiles[key] || plan.stops.some((o) => o.x === a && o.z === b)) continue
      seen.add(key)
      queue.push({ x: a, z: b, path: [...path, steps[(i - p.dir + 4) % 4]] })
    }
  }
  return null
}
