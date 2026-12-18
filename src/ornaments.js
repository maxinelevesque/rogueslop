// Glass and inlaid stonework share a floor palette with the ambient magic.
import { canvasMap } from './art.js'
import { random } from './generate.js'

export const hues = [0xb86aff, 0xff6925, 0x39dffc, 0xff285c, 0xf347de]
export const stainedGlass = () =>
  canvasMap(112, 200, (c) => {
    // Pointed lancets and leaded diamond panes.
    const rng = random(372)
    c.beginPath()
    c.moveTo(3, 198)
    c.lineTo(3, 64)
    c.quadraticCurveTo(5, 28, 56, 2)
    c.quadraticCurveTo(107, 28, 109, 64)
    c.lineTo(109, 198)
    c.closePath()
    c.clip()
    c.fillStyle = '#140e2a'
    c.fillRect(0, 0, 112, 200)
    for (let y = 0; y < 20; y++)
      for (let i = -1; i < 7; i++) {
        const x = i * 22 + (y % 2) * 11
        const k = Math.floor(60 + rng() * 152)
        c.fillStyle = 'rgb(' + k + ',' + Math.round(k * 0.9) + ',255)'
        c.beginPath()
        c.moveTo(x, 12 * y - 10)
        c.lineTo(x + 9, 12 * y)
        c.lineTo(x, 12 * y + 10)
        c.lineTo(x - 9, 12 * y)
        c.fill()
      }
    c.strokeStyle = '#160f2c'
    c.lineWidth = 9
    c.strokeRect(2, 0, 108, 197)
    c.beginPath()
    c.moveTo(4, 200)
    c.lineTo(4, 63)
    c.quadraticCurveTo(8, 30, 56, 5)
    c.quadraticCurveTo(104, 30, 108, 63)
    c.lineTo(108, 200)
    c.lineWidth = 12
    c.stroke()
    c.strokeStyle = '#ffc572'
    c.lineWidth = 2
    c.stroke()
    for (const x of [33, 76]) {
      c.fillStyle = '#130d29'
      c.fillRect(x, 31, 5, 167)
      c.fillStyle = '#edac83'
      c.fillRect(x, 35, 1, 161)
    }
    c.fillStyle = '#160927'
    for (const y of [49, 104, 153, 184]) c.fillRect(5, y, 102, 4)
    c.translate(56, 81)
    for (let i = 0; i < 12; i++) {
      c.rotate(Math.PI / 6)
      c.strokeStyle = '#1b1028'
      c.lineWidth = 3
      c.fillStyle = i % 2 ? '#ffc680' : '#fffacd'
      c.beginPath()
      c.moveTo(-7, -19)
      c.lineTo(0, -45)
      c.lineTo(7, -19)
      c.closePath()
      c.fill()
      c.stroke()
    }
    for (const [r, color] of [
      [26, '#150e27'],
      [23, '#ffe5ab'],
      [21, '#22103b'],
    ]) {
      c.fillStyle = color
      c.beginPath()
      c.arc(0, 0, r, 0, Math.PI * 2)
      c.fill()
    }
    c.fillStyle = '#fff6ce'
    c.beginPath()
    c.moveTo(-20, 0)
    c.quadraticCurveTo(0, -23, 20, 0)
    c.quadraticCurveTo(0, 23, -20, 0)
    c.fill()
    c.fillStyle = '#1b1034'
    c.beginPath()
    c.ellipse(0, 0, 5, 12, 0, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#fff0d7'
    for (const x of [-29, 0, 29]) {
      for (let j = -1; j <= 1; j++) c.fillRect(x + 4 * j, 52 - 4 + Math.abs(j) * 4, 3, j ? 4 : 13)
    }
  })
export const border = () =>
  canvasMap(40, 160, (c) => {
    const gold = '#ffbb4e',
      pale = '#fff2a4'
    for (const x of [2, 36]) {
      c.fillStyle = gold
      c.fillRect(x, 0, 2, 160)
      c.fillStyle = pale
      c.fillRect(x + 2, 0, 1, 160)
    }
    for (let i = 0; i < 4; i++) {
      c.save()
      c.translate(20, 20 + i * 40)
      c.scale(1, 1.36)
      c.rotate(Math.PI / 4)
      c.strokeStyle = gold
      c.lineWidth = 2
      c.strokeRect(-9, -9, 18, 18)
      c.fillStyle = pale
      c.fillRect(-4, -4, 8, 8)
      c.restore()
    }
  })
export const shaft = () =>
  canvasMap(96, 192, (c) => {
    const rng = random(9)
    for (let y = 0; y < 192; y++) {
      const t = y / 192
      for (let x = 0; x < 96; x++) {
        const u = (x - 48) / (14 + t * 34)
        const ray = 0.54 + 0.19 * Math.sin(18 * u) + 0.11 * Math.sin(u * 32) + 0.07 * Math.cos(u * 59)
        const a = (1 - t) ** 0.84 * Math.max(0, 1 - u * u) * ray
        c.fillStyle = 'rgba(255,242,225,' + a * (0.88 + 0.12 * rng()) + ')'
        c.fillRect(x, y, 1, 1)
      }
    }
  })
export const cobweb = () =>
  canvasMap(128, 128, (c) => {
    c.strokeStyle = '#d9cfeb91'
    c.lineWidth = 1.35
    for (let i = 0; i <= 6; i++) {
      const a = (i * Math.PI) / 12
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(128 * Math.sin(a), 128 * Math.cos(a))
      c.stroke()
      if (!i) continue
      for (let j = 0; j < 6; j++) {
        const d = 10 + j * 17
        const b = a - Math.PI / 12
        c.beginPath()
        c.moveTo(d * Math.sin(a), d * Math.cos(a))
        c.quadraticCurveTo(
          (d - 7) * Math.sin((a + b) / 2),
          (d - 7) * Math.cos((a + b) / 2),
          d * Math.sin(b),
          d * Math.cos(b),
        )
        c.stroke()
      }
    }
  })
