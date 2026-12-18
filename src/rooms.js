import { canvasMap } from './art.js'
import { random } from './generate.js'

// Low-resolution textures for alcoves in the different chamber types.
export function roomTextures() {
  const bookshelf = canvasMap(96, 128, (c) => {
    const rng = random(577)
    const colors = ['#6c3144', '#76436d', '#2c546b', '#885433', '#363455', '#36504c']
    c.fillStyle = '#100b1e'
    c.fillRect(0, 0, 96, 128)
    for (let y = 24; y < 128; y += 25) {
      for (let x = 6; x < 87;) {
        const h = 10 + Math.floor(rng() * 10),
          w = 3 + Math.floor(rng() * 5)
        c.fillStyle = colors[Math.floor(rng() * colors.length)]
        c.fillRect(x, y - h, w, h)
        c.fillStyle = '#ffd2a32b'
        c.fillRect(x, y - h, 1, h)
        c.fillStyle = rng() < 0.55 ? '#ca9348' : '#42304a'
        c.fillRect(x, y - h + 2, w, 1)
        c.fillRect(x, y - 3, w, 1)
        if (w > 5) c.fillRect(x + 2, y - h + 5, w - 4, 3)
        x += w + 1
      }
      c.fillStyle = '#764437'
      c.fillRect(1, y, 94, 2)
      c.fillStyle = '#3f2531'
      c.fillRect(1, y + 2, 94, 3)
      c.fillStyle = '#08051977'
      c.fillRect(4, y + 5, 88, 4)
    }
    for (const x of [0, 90]) {
      c.fillStyle = '#48233a'
      c.fillRect(x, 0, 6, 128)
      c.fillStyle = '#96614b'
      c.fillRect(x + 1, 0, 1, 128)
      c.fillStyle = '#d3924b'
      for (const y of [0, 24, 99, 125]) c.fillRect(x, y, 6, 2)
    }
  })
  const furnace = canvasMap(72, 76, (c) => {
    c.fillStyle = '#1a0e20'
    c.fillRect(0, 0, 72, 76)
    const flame = c.createLinearGradient(0, 4, 0, 67)
    flame.addColorStop(0, '#190b23')
    flame.addColorStop(0.55, '#ae2020')
    flame.addColorStop(0.87, '#ff7911')
    flame.addColorStop(1, '#ffe48b')
    c.fillStyle = flame
    c.fillRect(5, 4, 62, 63)
    for (let i = 0; i < 22; i++) {
      c.fillStyle = i % 2 ? '#fb5317' : '#ffe991'
      c.fillRect(6 + ((i * 17) % 59), 61 - ((i * 7) % 35), 1, 2)
    }
    for (let x = 8; x < 70; x += 9) {
      c.fillStyle = '#1d1020'
      c.fillRect(x, 0, 4, 71)
      c.fillStyle = '#963031'
      c.fillRect(x + 3, 4, 1, 64)
    }
    for (const y of [2, 18, 51, 66]) {
      c.fillStyle = '#2e1922'
      c.fillRect(0, y, 72, 5)
      c.fillStyle = '#87503e'
      c.fillRect(0, y, 72, 1)
      for (let x = 8; x < 70; x += 9) c.fillRect(x + 1, y + 2, 2, 2)
    }
  })
  const rune = canvasMap(96, 96, (c) => {
    c.strokeStyle = '#ff4433'
    c.lineWidth = 4
    for (const r of [34, 43]) {
      c.beginPath()
      c.arc(48, 48, r, 0, Math.PI * 2)
      c.stroke()
    }
    c.beginPath()
    c.moveTo(48, 79)
    c.lineTo(18, 32)
    c.lineTo(78, 32)
    c.closePath()
    c.stroke()
    c.fillStyle = '#ffe68f'
    c.fillRect(45, 35, 6, 16)
    c.fillRect(45, 56, 6, 5)
    for (let i = 0; i < 8; i++) {
      c.fillRect(
        46 + Math.round(39 * Math.cos((i * Math.PI) / 4)),
        46 + Math.round(39 * Math.sin((i * Math.PI) / 4)),
        4,
        4,
      )
    }
  })
  const eyes = canvasMap(96, 64, (c) => {
    for (const [x, y] of [
      [12, 13],
      [39, 32],
      [65, 8],
      [74, 45],
      [8, 48],
    ]) {
      for (const dir of [0, 1]) {
        c.fillStyle = '#c73515'
        c.fillRect(x + 8 * dir, y, 5, 3)
        c.fillStyle = '#ffc333'
        c.fillRect(x + 8 * dir + dir, y + 1, 4, 2)
        c.fillStyle = '#fff871'
        c.fillRect(x + 8 * dir + 2, y + 1, 1, 1)
      }
    }
  })
  return { bookshelf, furnace, rune, eyes }
}

export const roomTone = {
  library: [0xcc76ff, [0.71, 0.15, 1]],
  forge: [0xff742c, [1, 0.21, 0.028]],
  treasury: [0xffc342, [1, 0.57, 0.1]],
  spring: [0x45ffe2, [0.045, 0.8, 1]],
  crypt: [0xb4e056, [0.28, 0.74, 0.15]],
  roost: [0xf75075, [0.95, 0.05, 0.24]],
  cavern: [0xbb59ff, [0.56, 0.12, 1]],
}
