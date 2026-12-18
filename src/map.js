import { id, clear } from './game.js'

export function drawMap(canvas, g, full = false) {
  const ctx = canvas.getContext('2d')
  const { width: w, height: h } = canvas
  const scale = full ? Math.floor(Math.min(w / 25, h / 19)) : 17
  const x = Math.round(w / 2 - (full ? 0 : g.x) * scale),
    y = Math.round(h / 2 + (full ? 6 : 1.4 - g.z) * scale)
  const rect = (a, b, r, color) => {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x + a * scale - r / 2), Math.round(y + b * scale - r / 2), r, r)
  }
  ctx.clearRect(0, 0, w, h)
  const cells = Object.keys(g.tiles).map((s) => s.split(',').map(Number))
  // Show room outlines on the full map. Contents are revealed by exploration.
  if (full) for (const [a, b] of cells) rect(a, b, scale - 1, '#2c223e')
  const visible = cells.filter(([a, b]) => g.seen[id(a, b)])
  for (const [a, b] of visible) rect(a, b, scale + 4, '#876d9d')
  for (const [a, b] of visible) {
    rect(a, b, scale, '#35294d')
    rect(a, b, scale - 1, '#4e3c67')
  }
  for (const p of g.loot)
    if (g.seen[id(p.x, p.z)] || (full && p.type === 'key'))
      rect(p.x, p.z, scale * 0.53, p.type === 'potion' ? '#84f4da' : '#ffce56')
  for (const u of g.units)
    if ((g.seen[id(u.x, u.z)] && clear(g, g, u)) || (full && u.boss))
      rect(u.x, u.z, Math.round(scale * 0.42), '#ff4d60')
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
