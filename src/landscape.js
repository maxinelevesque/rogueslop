import { random } from './generate.js'
import { roads } from './roads.js'

// All backgrounds are painted at game resolution. Keeping the signs and
// travellers separate makes every destination usable by keyboard and touch.
function paints(canvas, w, h) {
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')
  const box = (color, x, y, width = 1, height = 1) => {
    c.fillStyle = color
    c.fillRect(Math.floor(x), Math.floor(y), Math.ceil(width), Math.ceil(height))
  }
  const disc = (color, x, y, r, ry = r) => {
    for (let i = -ry; i <= ry; i++) {
      const s = Math.round(r * Math.sqrt(1 - (i * i) / (ry * ry)))
      box(color, x - s, y + i, 2 * s + 1)
    }
  }
  const line = (color, x, y, a, b, w = 1) => {
    const n = Math.max(1, Math.ceil(Math.hypot(a - x, b - y)))
    for (let i = 0; i <= n; i++) box(color, x + ((a - x) * i) / n, y + ((b - y) * i) / n, w, w)
  }
  const glow = (x, y, r, color) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color + '97')
    g.addColorStop(1, color + '00')
    c.fillStyle = g
    c.fillRect(x - r, y - r, r * 2, r * 2)
  }
  return { c, box, disc, line, glow }
}
const ink = '#100c24',
  gold = '#ffbc53',
  lamp = '#fff5b6'
export function skyline(canvas, site) {
  const { c, box, disc, line, glow } = paints(canvas, 384, 176)
  const { sky, roofs, color } = roads[site]
  const rng = random(site * 117 + 277)
  const n = (m) => Math.floor(rng() * m)
  const grad = c.createLinearGradient(0, 0, 0, 112)
  sky.forEach((s, i) => grad.addColorStop(i / 3, s))
  box(grad, 0, 0, 384, 176)
  for (let i = 0; i < 155; i++) {
    const x = n(384),
      y = n(77)
    box('#fff5db99', x, y)
    if (i < 8) {
      box('#fff8b6', x - 1, y, 3)
      box('#fff8b6', x, y - 1, 1, 3)
    }
  }
  glow(257, 58, 62, sky[2])
  disc(sky[3], 257, 58, 23)
  if (site === 4) disc(sky[0], 260, 53, 20)
  for (let i = 0; i < 38; i++) {
    const x = n(395) - 30,
      y = 23 + n(76),
      w = 10 + n(76)
    box('#ffd1c73d', x, y, w, 2)
    box('#ffe2d442', x + 8, y - 2, w * 0.5, 2)
    box('#bf6dc047', x - 10, y + 3, w * 1.1)
  }
  // The jagged ridge, foothills, and wooded escarpment.
  for (let z = 0; z < 3; z++) {
    const hill = [sky[1], '#48315d', '#281f45'][z]
    const ridge = Array.from({ length: 25 }, () => n(31))
    for (let x = 0; x < 384; x++) {
      const i = x >> 4,
        b = (x % 16) / 16
      const y = 79 + z * 14 - ((1 - b) * ridge[i] + b * ridge[i + 1]) + 6 * Math.sin(x * 0.025 + z) + n(3)
      box(hill, x, y, 1, 112)
      if (!z && ridge[i] < ridge[i + 1]) box(site === 2 ? '#c2faffaf' : '#ffbca54f', x, y, 1, 1 + n(5))
      if (z === 2 && x % 3 === 0) {
        const a = n(12)
        for (let j = 0; j < a; j++) box('#281f45', x - j / 4, y - a + j, 1 + j * 0.5)
      }
    }
  }
  box('#36233c', 0, 119, 384, 58)
  for (let y = 118; y < 176; y++) {
    const w = 8 + 0.88 * (y - 118)
    const x = 192 + Math.cos(y / 9) * 6
    box('#835068', x - w, y, w * 2)
    for (let i = 0; i < 24; i++) box(i % 3 ? '#634056' : '#b57775', x - w + n(w * 2), y, 1 + n(4))
    for (let i = 0; i < 7; i++) box('#20132d', n(384), y, 2 + n(6))
  }
  function house(x, y, w, h, kind) {
    const top = y - h,
      left = x - w / 2
    const tower = kind === 'tower',
      a = tower ? w * 1.14 : w * 0.52
    box(ink, left - 2, top - 1, w + 4, h + 3)
    box(tower ? '#88718a' : '#c57c61', left, top, w, h)
    box('#76405c', x, top, w / 2, h)
    for (let j = 0; j < h; j += 5)
      for (let i = 0; i < w; i += 7) if (n(4) === 0) box('#50304c82', left + i, top + j, 4, 2)
    for (let i = 0; i < 3; i++) box('#381e3b', left + i * (w / 2 - 1), top, 2, h)
    for (let k = 0; k < h - 7; k += 13) {
      box('#492139', left, top + k, w, 2)
      for (let side of [-1, 1]) {
        const ax = x + (side * w) / 4
        box(ink, ax - 3, top + k + 3, 7, 9)
        box('#ff813e', ax - 2, top + k + 4, 5, 6)
        box(lamp, ax - 1, top + k + 4, 3, 4)
        box('#77364a', ax, top + k + 4, 1, 6)
        box('#77364a', ax - 2, top + k + 7, 5)
        glow(ax, top + k + 6, 8, '#ff8935')
      }
    }
    if (!tower) {
      box(ink, left + 4, top - a * 0.83, 5, a)
      box('#975062', left + 5, top - a * 0.83, 2, a)
      box(ink, left + 3, top - a * 0.83, 7, 2)
    }
    for (let j = 0; j <= a; j++) {
      const s = (w / 2 + 4) * Math.pow(j / a, tower ? 1.38 : 1)
      const b = top - a + j
      box(ink, x - s - 1, b, 2 * s + 3, 3)
      box(roofs[0], x - s, b, 2 * s + 1, 1)
      box(roofs[1], x - s, b, s + 1, 1)
      box(roofs[2], x - s, b, 2)
      if (j % 4 === 0) box(roofs[2] + 'aa', x - s, b, s + 1)
      if (j % 4 === 1) box(ink + '88', x - s, b, 2 * s + 1)
    }
    box('#f0ac66', left - 3, top + 1, w + 6)
    if (tower) {
      const apex = top - a
      box(ink, x, apex - 10, 1, 15)
      box(gold, x, apex - 10, 1, 2)
      for (let i = 0; i < 10; i++) box(color, x + i + 1, apex - 8 + Math.sin(i * 0.6), 1, 5 - i / 4)
      disc(ink, x, top + 9, 6)
      disc(gold, x, top + 9, 4)
      disc('#583551', x, top + 9, 3)
      line(lamp, x, top + 9, x, top + 6)
      line(lamp, x, top + 9, x + 2, top + 10)
    }
    const d = Math.max(4, w / 7)
    box(ink, x - d, y - 10, d * 2 + 1, 11)
    disc(ink, x, y - 10, Math.floor(d))
    box('#632d45', x - d + 1, y - 9, d * 2 - 1, 10)
    box(gold, x + 1, y - 5, 2, 1)
    if (kind === 'shop') {
      for (let k = 0; k < w + 6; k += 5) {
        const tone = k % 2 ? '#ed5055' : '#fbe29a'
        box(ink, left - 4 + k, y - 17, 6, 10)
        box(tone, left - 4 + k, y - 16, 5, 6)
        disc(tone, left - 2 + k, y - 10, 2)
      }
      box(ink, left - 5, y - 9, 2, 10)
      box(ink, x + w / 2 + 3, y - 9, 2, 10)
    }
  }
  for (let x = 0; x < 384; x += 17 + n(6)) house(x, 120 + n(4), 14 + n(9), 11 + n(16))
  if (site === 0) house(212, 124, 24, 48, 'tower')
  if (site === 1) {
    for (const [x, h] of [
      [201, 52],
      [217, 74],
      [233, 46],
    ]) {
      const y = 114 - h
      box(ink, x - 7, y, 14, h)
      box('#803545', x - 5, y, 7, h)
      for (let i = 0; i < 4; i++) box('#ab5551', x - 6, y + i * 11, 11, 2)
      box(ink, x - 9, y - 3, 18, 6)
      box(gold, x - 7, y, 14, 2)
      glow(x, y - 2, 23, '#ff6611')
      for (let j = 0; j < 9; j++) disc('#6c364e90', x + j * 2, y - 7 - j * 4, 3 + j)
      for (let k = 0; k < 22; k++) box(gold, x + n(14) - 7, y - n(18))
    }
    house(217, 125, 40, 23, 'shop')
  }
  if (site === 2) {
    for (const side of [-1, 1]) {
      const x = 193 + side * 29
      box(ink, x, 57, 2, 55)
      box(ink, x - 15, 66, 32, 2)
      for (let i = 0; i < 34; i++) {
        const span = 4 + Math.sin(i * 0.08) * 9
        box('#99b7da', x - span, 68 + i, 2 * span)
        box('#f6fbff', x - span, 68 + i, span)
      }
      line(ink, x, 55, x + 22, 102)
      line(ink, x, 55, x - 22, 102)
    }
    box(ink, 200, 52, 17, 65)
    for (let i = 0; i < 58; i++)
      box(i % 22 < 12 ? '#fbd0a4' : '#9d3352', 201 - i * 0.08, 56 + i, 13 + i * 0.16)
    box(ink, 195, 53, 26, 4)
    box(ink, 199, 37, 18, 16)
    for (let i = 0; i < 10; i++) box(roofs[1], 208 - i, 29 + i, 1 + 2 * i)
    box(lamp, 201, 41, 13, 9)
    glow(207, 46, 26, gold)
    house(211, 123, 23, 14, 'shop')
  }
  if (site === 3) {
    house(214, 123, 36, 43)
    for (const x of [194, 234]) house(x, 121, 14, 66, 'tower')
    disc(ink, 214, 83, 16)
    disc(gold, 214, 83, 14)
    disc('#4a163c', 214, 83, 13)
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4
      disc(j % 2 ? '#ff96b5' : '#d83763', 214 + 8 * Math.cos(a), 83 + 8 * Math.sin(a), 3)
    }
    disc(lamp, 214, 83, 4)
    glow(214, 83, 22, roofs[2])
  }
  if (site === 4) {
    house(213, 124, 34, 27)
    disc(ink, 213, 78, 19)
    disc(roofs[1], 213, 78, 17)
    for (let i = 0; i < 3; i++) {
      let old
      for (let j = 0; j <= 72; j++) {
        const a = (j * Math.PI) / 36
        const x = 213 + 23 * Math.cos(a),
          y = 78 + 9 * Math.sin(a) + (i - 1) * 19 * Math.cos(a)
        if (old) line(i === 1 ? gold : color, ...old, x, y)
        old = [x, y]
      }
    }
    disc(lamp, 213, 78, 7)
    glow(213, 78, 26, color)
    disc(ink, 213, 78, 4)
    box('#ffe8a1', 211, 76, 3, 3)
  }
  house(167, 126, 25, 29, 'shop')
  for (const side of [-1, 1]) {
    house(192 + side * 77, 131, 32, 32)
    house(192 + side * 51, 138, 39, 30, 'shop')
    house(192 + side * 114, 145, 54, 47, 'shop')
    house(192 + side * 144, 151, 25, 65, 'tower')
    house(192 + side * 176, 163, 62, 58)
    for (let i = 0; i < 15; i++) {
      const x = 192 + side * (60 + n(148)),
        y = 147 + n(35)
      disc(ink, x, y, 9, 7)
      disc(roofs[0], x, y - 3, 8, 4)
      for (let j = 0; j < 13; j++) box(j % 5 ? roofs[1] : color, x + n(14) - 7, y - 6 + n(6), 2)
    }
    for (let i = 0; i < 3; i++) {
      const x = 192 + side * (26 + i * i * 11),
        y = 139 + i * 13,
        h = 16 + 10 * i
      box(ink, x, y - h, 3, h)
      box(ink, x - 3, y - h, 9, 10)
      box(ink, x - 4, y - h - 2, 11, 2)
      box(gold, x - 2, y - h + 1, 7, 7)
      box(lamp, x - 1, y - h + 2, 4, 5)
      glow(x + 1, y - h + 3, 18, '#ff8530')
    }
  }
  const fade = c.createLinearGradient(0, 144, 0, 176)
  fade.addColorStop(0, '#10091e00')
  fade.addColorStop(1, '#10091e')
  box(fade, 0, 144, 384, 32)
}

export function complexion(index) {
  return {
    skin: ['#f9b27c', '#995248', '#e09063', '#b8765b', '#f3bc9c'][index % 5],
    hair: ['#6d2939', '#27162d', '#ece1c7', '#b34128', '#eeb753', '#2a2545'][index % 6],
  }
}
export function face(canvas, index) {
  const { box, disc, line } = paints(canvas, 40, 40)
  const site = Math.floor(index / 3),
    job = index % 3
  const { roofs, color } = roads[site]
  const { skin, hair } = complexion(index)
  const rim = '#24122f'
  disc(ink, 20, 41, 19, 12)
  disc(roofs[1], 20, 42, 17, 12)
  for (const sign of [-1, 1]) {
    line(color, 20 + sign * 14, 32, 20 + sign * 7, 39, 2)
    disc(ink, 20 + sign * 11, 19, 4, 5)
    disc(skin, 20 + sign * 11, 19, 3, 4)
  }
  disc(ink, 20, 18, 13, 15)
  disc(hair, 20, 16, 12, 12)
  disc(skin, 20, 20, 10, 11)
  box('#711c293f', 21, 11, 9, 14)
  for (const x of [13, 22]) {
    box(rim, x, 16, 6, 2)
    box(lamp, x, 19, 5, 3)
    box(ink, x + 2, 18, 3, 5)
    box('#fffcce', x + 2, 19)
    box('#ad354368', x, 23, 5, 2)
  }
  box('#772a3e', 18, 26, 5, 1)
  box('#ffce94', 19, 23, 3)
  if (job === 0) {
    disc(ink, 20, 9, 15, 6)
    disc(color, 20, 8, 13, 5)
    box(roofs[0], 6, 10, 27, 4)
    box(gold, 6, 11, 27)
    disc(ink, 22, 10, 4)
    disc(gold, 22, 10, 3)
    disc(roofs[1], 22, 10, 2)
    if (site % 2) box(hair, 14, 25, 12, 3)
  } else if (job === 1) {
    for (let i = 0; i < 5; i++) disc(hair, 11 + i * 4, 9 - (i % 2), 5, 5)
    for (const x of [8, 29]) {
      box(hair, x, 9, 4, 22)
      box(gold, x, 26, 4, 2)
      box(lamp, x, 20, 2, 4)
    }
    box('#ffedcd', 18, 26, 5, 1)
    box(color, 12, 31, 17, 3)
    box(gold, 18, 33, 5, 3)
  } else {
    for (let j = 0; j < 11; j++) box(roofs[1], 20 - j, 1 + j, 1 + 2 * j)
    box(ink, 4, 11, 32, 4)
    box(color, 4, 12, 32, 2)
    if (site % 2 === 0) {
      for (let y = 0; y < 10; y++) box(hair, 11 + y, 26 + y, 19 - y * 2)
      box(rim, 17, 27, 6)
    } else {
      line(ink, 12, 14, 26, 23)
      box(ink, 22, 18, 7, 5)
    }
    disc(gold, 20, 12, 2)
  }
}
export const stops = [
  [14, 72],
  [33, 45],
  [51, 67],
  [68, 33],
  [87, 53],
]
export function atlas(canvas, site, unlocked) {
  const { box, line, disc, glow } = paints(canvas, 360, 204)
  const dice = random(82158)
  const n = (m) => Math.floor(dice() * m)
  const coords = stops.map(([x, y]) => [Math.round(3.6 * x), Math.round(2.04 * y)])
  box('#101834', 0, 0, 360, 204)
  for (let i = 0; i < 1700; i++) box(i % 3 ? '#182b4b' : '#21435b', n(360), n(204), n(5) + 1)
  const land = (x, y) =>
    Math.hypot((x - 179) / 1.98, y - 104) +
    7 * Math.sin(x / 15 + y / 11) +
    5 * Math.sin(x / 10 - y / 17) +
    3 * Math.cos(x / 4 + y / 8) +
    12 * Math.sin(0.03 * x + 0.03 * y)
  for (let y = 0; y < 204; y++)
    for (let x = 0; x < 360; x++) {
      const h = land(x, y) + n(3)
      if (h < 96)
        box(
          h > 92
            ? '#36869b'
            : h > 89
              ? '#91c1aa'
              : h > 85
                ? '#91765e'
                : h > 80
                  ? '#47705f'
                  : ['#345453', '#355653', '#3d6055', '#3f6355'][n(4)],
          x,
          y,
        )
    }
  for (let i = 0; i < 520; i++) {
    const x = n(360),
      y = n(204)
    if (land(x, y) > 79) continue
    if (i % 8 === 0) {
      const h = n(10) + 6
      for (let j = 0; j <= h; j++) {
        box('#252842', x - j, y - h + j, j * 2 + 1)
        box(j < h * 0.4 ? '#fae4ce' : '#a08686', x - j, y - h + j, j + 1)
        box(j < h * 0.35 ? '#aac8db' : '#585271', x, y - h + j, j * 0.77)
      }
    } else {
      box('#143440', x, y, 1, 4)
      for (let j = 0; j < 4; j++) box('#1e4042', x - j, y + j - 4, 1 + 2 * j)
      box('#65925b', x - 1, y - 4, 2, 2)
    }
  }
  for (let i = 1; i < roads.length; i++) {
    const [x, y] = coords[i - 1],
      [a, b] = coords[i]
    for (let j = 0; j <= 60; j++) {
      const t = j / 60,
        px = x + t * (a - x) + 4 * Math.sin(t * 6.28),
        py = y + t * (b - y) + 6 * Math.sin(t * 6.28)
      box('#242039', px - 1, py - 1, 4, 4)
    }
    for (let j = 0; j <= 60; j++) {
      const t = j / 60
      if (i > unlocked && j % 5 > 2) continue
      box(
        i > unlocked ? '#898193' : '#ffd77b',
        x + t * (a - x) + 4 * Math.sin(t * 6.28),
        y + t * (b - y) + 6 * Math.sin(t * 6.28),
        2,
        2,
      )
    }
  }
  coords.forEach(([x, y], i) => {
    if (i === site) glow(x, y, 24, gold)
    disc(ink, x, y, 10, 5)
    for (const sign of [-1, 0, 1]) {
      const xx = x + sign * 6,
        yy = y - (sign ? 7 : 11)
      box(ink, xx - 3, yy, 7, y - yy + 2)
      box(i > unlocked ? '#5c5773' : '#ddaf80', xx - 2, yy, 5, y - yy + 1)
      box(ink, xx, yy + 3, 1, 3)
      for (let j = 0; j < 6; j++)
        box(i > unlocked ? '#312541' : roads[i].roofs[1], xx - j * 0.68, yy - 5 + j, j * 1.36 + 1)
    }
  })
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    line(gold, 31, 29, 31 + Math.cos(a) * 12, 29 + Math.sin(a) * 12)
    line(
      gold,
      31 + Math.cos(a) * 12,
      29 + Math.sin(a) * 12,
      31 + Math.cos(a + 0.785) * 5,
      29 + Math.sin(a + 0.785) * 5,
    )
  }
  disc(lamp, 31, 29, 2)
}
