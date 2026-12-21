import { id } from './generate.js'

export const TILE = 2.8
const quarter = Math.PI / 2
const ease = (fraction) => fraction * fraction * (3 - 2 * fraction)

// Keep the actual walk path for the renderer. Blending straight to the latest
// simulation position cuts through inside corners on quick, successive taps.
export function movement(g) {
  const queue = []
  const pose = { x: g.x * TILE, z: g.z * TILE, yaw: -g.dir * quarter, stride: 0 }
  let from = { ...pose }
  let elapsed = 0
  let foot = 1
  function push(g) {
    const last = queue.at(-1) ?? from
    const angle = -g.dir * quarter - last.yaw
    const yaw = last.yaw + Math.atan2(Math.sin(angle), Math.cos(angle))
    const x = g.x * TILE,
      z = g.z * TILE
    const step = last.x !== x || last.z !== z
    if (step) foot *= -1
    queue.push({ x, z, yaw, duration: step ? 0.19 : 0.28, foot: step ? foot : 0 })
  }
  function advance(dt, motion) {
    // Catch up after a burst of taps without dropping a turn or a step.
    elapsed += dt * Math.max(1, queue.length * 0.8)
    while (queue.length && (!motion || elapsed >= queue[0].duration)) {
      from = queue.shift()
      elapsed -= from.duration
    }
    const next = queue[0]
    if (!next) {
      elapsed = 0
      pose.x = from.x
      pose.z = from.z
      pose.yaw = from.yaw
      pose.stride = 0
      pose.turn = null
    } else {
      const fraction = elapsed / next.duration
      const k = ease(fraction)
      pose.x = from.x + (next.x - from.x) * k
      pose.z = from.z + (next.z - from.z) * k
      pose.yaw = from.yaw + (next.yaw - from.yaw) * k
      pose.stride = next.foot * Math.sin(Math.PI * fraction)
      pose.turn = next.foot ? null : { from, next, fraction }
    }
    return pose
  }
  return { push, advance }
}

// A camera arm through the real floor plan. Bound its length at every point
// along the arm, including near misses, so the view eases in before a corner
// instead of snapping when a single ray first touches a tile edge.
export function cameraArm(tiles) {
  const half = TILE / 2 + 0.32
  const nearby = new Map()
  function obstacles(x, z) {
    const a = Math.round(x / TILE),
      b = Math.round(z / TILE)
    const key = id(a, b)
    if (!nearby.has(key)) {
      const blocked = []
      for (let i = a - 2; i <= a + 2; i++)
        for (let j = b - 2; j <= b + 2; j++)
          if (!tiles[id(i, j)]) blocked.push({ x: i * TILE, z: j * TILE })
      nearby.set(key, blocked)
    }
    return nearby.get(key)
  }
  return function reach({ x, z, yaw }, maximum) {
    const dx = Math.sin(yaw),
      dz = Math.cos(yaw)
    const walls = obstacles(x, z)
    let limit = maximum
    for (const wall of walls) {
      const ox = x - wall.x,
        oz = z - wall.z
      // At distance d, the arm must end within 4.4 times the remaining
      // clearance of this expanded square. That piecewise linear envelope
      // can only have a minimum at the origin, an edge or a diagonal.
      function bound(d) {
        if (!(d >= 0 && d < limit)) return
        const gap = Math.max(Math.abs(ox + d * dx), Math.abs(oz + d * dz)) - half
        limit = Math.min(limit, d + 4.4 * Math.max(0, gap))
      }
      bound(0)
      if (dx) bound((-Math.sign(dx) * half - ox) / dx)
      if (dz) bound((-Math.sign(dz) * half - oz) / dz)
      if (dx !== dz) bound((oz - ox) / (dx - dz))
      if (dx !== -dz) bound((-oz - ox) / (dx + dz))
    }
    return limit
  }
}

// Move up the arc over the hero's shoulder as the arm contracts. Keep the
// hero at the same point on the screen as the angle and aspect ratio change.
export function followCamera(tiles, extraDistance = 0) {
  const reach = cameraArm(tiles)
  let back
  return (pose, aspect, fov, dt, motion) => {
    const wide = ease(Math.max(0, Math.min(1, (aspect - 0.5) / 0.8)))
    const desired = 3.85 + wide * 0.65 + extraDistance
    let limit = reach(pose, desired)
    if (pose.turn) {
      // Anticipate the bend, instead of abruptly retracting halfway through
      // a turn. Also check the diagonal when both end directions are open.
      const { from, next, fraction } = pose.turn
      const start = reach(from, desired)
      const diagonal = reach({ ...pose, yaw: (from.yaw + next.yaw) / 2 }, desired)
      const end = reach(next, desired)
      const tightest = Math.min(diagonal, end)
      const approach = ease(Math.min(1, fraction / 0.54))
      if ((fraction <= 0.54 || tightest === end) && tightest < start)
        limit = Math.min(limit, start + (tightest - start) * approach)
    }
    back =
      back === undefined || !motion
        ? limit
        : Math.min(limit, back + (limit - back) * (1 - Math.exp(-dt * 8)))
    const height = 3.92 + wide * 0.36
    const pitch = Math.atan2(height - 0.96, back) - Math.atan(Math.tan((fov * Math.PI) / 360) * 0.35)
    return { back, height, pitch }
  }
}
