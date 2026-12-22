import { surfaces } from './alchemy.js'
import { landmarks, domains, spent, active } from './regions.js'
import { trueSight, visionRange } from './survival.js'
import { id, clear, visible as canSee, distance } from './game.js'

export function fitMap(cells, width, height) {
  const xs = cells.map(([x]) => x),
    zs = cells.map(([, z]) => z)
  const left = Math.min(...xs),
    right = Math.max(...xs)
  const top = Math.min(...zs),
    bottom = Math.max(...zs)
  const scale = Math.floor(Math.min(width / (right - left + 3), height / (bottom - top + 3)))
  return {
    scale,
    x: Math.round((width - (left + right) * scale) / 2),
    y: Math.round((height - (top + bottom) * scale) / 2),
  }
}
export function drawMap(canvas, g, full = false) {
  const ctx = canvas.getContext('2d')
  const { width: w, height: h } = canvas
  const cells = Object.keys(g.tiles).map((s) => s.split(',').map(Number))
  const { x, y, scale } = full
    ? fitMap(cells, w, h)
    : { x: w / 2 - g.x * 17, y: h / 2 + Math.round((1.4 - g.z) * 17), scale: 17 }
  const rect = (a, b, r, color) => {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x + a * scale - r / 2), Math.round(y + b * scale - r / 2), r, r)
  }
  ctx.clearRect(0, 0, w, h)
  const visible = cells.filter(([a, b]) => g.seen[id(a, b)])
  for (const [a, b] of visible) rect(a, b, scale + 4, '#876d9d')
  for (const [a, b] of visible) {
    rect(a, b, scale, '#35294d')
    rect(a, b, scale - 1, '#4e3c67')
  }
  for (const [k, v] of Object.entries(g.rooms[0].ground || {}))
    if (g.seen[k]) {
      const [a, b] = k.split(',').map(Number)
      rect(a, b, scale * 0.58, surfaces[v.kind][1])
    }
  for (const p of landmarks(g)) {
    if (spent(p)) continue
    for (const q of p.danger)
      if (g.seen[id(q.x, q.z)])
        rect(q.x, q.z, scale * 0.64, active(g, p, g.floorTurns + 1) ? '#da5668' : '#758fc4')
  }
  for (const p of landmarks(g))
    if (!p.used && g.seen[id(p.x, p.z)]) {
      rect(p.x, p.z, scale * 0.9, domains[p.site].color)
      rect(p.x, p.z, scale * 0.47, '#1c1230')
    }
  for (const p of g.traps || []) {
    if (p.hidden && !trueSight(g)) continue
    if (!g.seen[id(p.x, p.z)]) continue
    ctx.save()
    ctx.translate(x + p.x * scale, y + p.z * scale)
    ctx.rotate(Math.PI / 4)
    ctx.fillStyle = '#ff883e'
    ctx.fillRect(-0.27 * scale, -0.27 * scale, scale * 0.54, scale * 0.54)
    ctx.restore()
  }
  for (const p of g.loot) {
    if (!g.seen[id(p.x, p.z)]) continue
    if (p.type === 'relic' || p.type === 'errand') {
      rect(p.x, p.z, scale * 0.85, p.type === 'relic' ? '#fff2a6' : '#74f0ff')
      rect(p.x, p.z, scale * 0.42, p.type === 'relic' ? '#df1285' : '#242143')
    } else if (p.type === 'key') {
      // A distinct key silhouette separates the objective from treasure.
      ctx.save()
      ctx.translate(x + p.x * scale, y + p.z * scale)
      ctx.rotate(Math.PI / 4)
      ctx.scale(scale / 14, scale / 14)
      ctx.fillStyle = '#ffe581'
      ctx.fillRect(-5, -8, 10, 8)
      ctx.fillRect(-2, 0, 4, 9)
      ctx.fillRect(0, 5, 6, 4)
      ctx.fillStyle = '#36244b'
      ctx.fillRect(-2, -6, 4, 4)
      ctx.restore()
    } else {
      const color =
        p.type === 'ration'
          ? '#9fff69'
          : p.label
            ? '#efa7ff'
            : ['spring', 'potion'].includes(p.type)
              ? '#84f4da'
              : '#ffce56'
      rect(p.x, p.z, scale * 0.55, color)
    }
  }
  for (const u of g.units) {
    for (const q of u.mark?.line || (u.mark ? [u.mark] : []))
      if (g.seen[id(q.x, q.z)]) rect(q.x, q.z, scale * 0.91, '#ff2346')
    if (!g.seen[id(u.x, u.z)]) continue
    if (canSee(g, u)) rect(u.x, u.z, Math.round(scale * (u.boss ? 0.75 : 0.44)), '#ff4d60')
    else if (u.disguised && distance(g, u) <= visionRange(g) && clear(g, g, u))
      rect(u.x, u.z, scale * 0.55, '#ffce56')
  }
  if (!g.boss) {
    rect(g.gate.x, g.gate.z, scale * 0.72, g.key ? '#6cfff1' : '#db76ff')
    rect(g.gate.x, g.gate.z, scale * 0.38, '#2e1d48')
  }
  ctx.save()
  ctx.translate(x + g.x * scale, y + g.z * scale)
  ctx.rotate((g.dir * Math.PI) / 2)
  ctx.beginPath()
  for (const [a, b] of [
    [0, -0.66],
    [0.48, 0.51],
    [0, 0.3],
    [-0.48, 0.51],
  ])
    ctx.lineTo(a * scale, b * scale)
  ctx.closePath()
  ctx.lineWidth = 2
  ctx.strokeStyle = '#141123'
  ctx.stroke()
  ctx.fillStyle = '#6affff'
  ctx.fill()
  ctx.restore()
}
