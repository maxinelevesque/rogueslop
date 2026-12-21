import { canvasMap } from './art.js'

// Height, hover, rim light, midtone and shadow. Paint at native 48px so the
// same miniature can serve both the in-world billboard and the field guide.
export const looks = {
  ant: [1.25, 0, '#ffd851', '#ee5324', '#772038'],
  emu: [1.9, 0, '#ffcf9c', '#965461', '#44244b'],
  kestrel: [1.42, 1.35, '#ffdd76', '#b25133', '#5d2241'],
  hobgoblin: [1.88, 0, '#ffcf67', '#e75232', '#751d40'],
  orc: [2, 0, '#d2ed68', '#69a233', '#164843'],
  zombie: [2, 0, '#d0ff99', '#699772', '#2b3853'],
  snake: [1.55, 0, '#fff370', '#ea8124', '#822642'],
  nymph: [1.95, 0.25, '#fcdbff', '#db4fb4', '#5e2679'],
  centaur: [2.26, 0, '#ffd47b', '#b7633e', '#46233a'],
  fungus: [1.66, 0, '#ffabef', '#c441cf', '#482a90'],
  mimic: [1.4, 0, '#ffd260', '#c15236', '#5e1755'],
  ice: [2.2, 0, '#ecffff', '#53ddff', '#3855bc'],
  troll: [2.4, 0, '#daff7b', '#659642', '#165951'],
  phantom: [1.95, 0.5, '#e4faff', '#77f5eb', '#394b8a'],
  yeti: [2.34, 0, '#ffffff', '#beccf7', '#5b4a9b'],
  wraith: [2.18, 0.3, '#e697ff', '#8240b7', '#321749'],
  vampire: [2.1, 0, '#fff5ed', '#e63152', '#641d48'],
  griffin: [2.48, 0.4, '#fff3a3', '#e7a141', '#913d38'],
  medusa: [2.14, 0, '#a8ff73', '#39b69b', '#42347f'],
  dragon: [3.08, 0, '#ffdf48', '#ec4127', '#871941'],
}
export function portrait(type) {
  const [, , hi, mid, low] = looks[type]
  return canvasMap(48, 48, (c) => {
    const ink = '#100923',
      bone = '#fff4c2',
      gold = '#f7ab3d',
      eye = '#ff375f'
    const box = (color, x, y, w, h) => {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    const poly = (color, ...xy) => {
      c.beginPath()
      for (let i = 0; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1])
      c.closePath()
      c.lineJoin = 'round'
      c.lineWidth = 1.5
      c.strokeStyle = ink
      c.stroke()
      c.fillStyle = color
      c.fill()
    }
    const mirror = (draw) => {
      draw()
      c.save()
      c.translate(48, 0)
      c.scale(-1, 1)
      draw()
      c.restore()
    }
    const gem = (x, y, color) => {
      box(ink, x - 1, y - 1, 5, 5)
      box(color, x, y, 3, 3)
      box('#fff', x, y, 2, 1)
    }
    const wings = () =>
      mirror(() => {
        poly(low, 22, 26, 12, 10, 1, 4, 4, 17, 1, 25, 10, 21, 7, 32, 19, 29)
        poly(mid, 20, 24, 10, 13, 3, 8, 6, 16, 14, 20, 8, 20, 11, 26)
        poly(hi, 5, 10, 11, 12, 16, 18, 11, 15)
      })
    const head = (y, mask = mid) => {
      poly(low, 15, y + 3, 20, y - 2, 28, y - 2, 33, y + 3, 31, y + 12, 25, y + 15, 18, y + 13)
      poly(mask, 16, y + 2, 20, y - 1, 28, y - 1, 32, y + 3, 30, y + 10, 24, y + 13, 18, y + 10)
      mirror(() => {
        poly(ink, 16, y + 3, 23, y + 5, 22, y + 9, 18, y + 8)
        gem(19, y + 5, type === 'wraith' || type === 'zombie' ? '#88ffba' : eye)
        box(hi, 18, y + 1, 4, 1)
      })
      box(ink, 21, y + 10, 6, 2)
    }
    const feet = () =>
      mirror(() => {
        poly(low, 14, 30, 22, 31, 21, 45, 9, 45, 10, 41, 15, 39)
        box(mid, 15, 34, 4, 6)
        box(hi, 12, 41, 6, 2)
        box(bone, 10, 43, 2, 2)
      })
    const spirit = ['wraith', 'phantom', 'nymph', 'vampire'].includes(type)
    const beast = ['troll', 'yeti', 'ice'].includes(type)
    if (type === 'ant') {
      mirror(() => {
        for (let y of [18, 26, 34])
          poly(low, 20, y + 2, 9, y - 6, 3, y - 4, 1, y + 7, 6, y, 13, y + 2, 18, y + 7)
        poly(mid, 21, 19, 16, 6, 9, 3, 13, 1, 18, 5)
      })
      poly(mid, 15, 22, 33, 22, 36, 37, 30, 45, 18, 45, 12, 37)
      for (let y of [29, 34, 39]) box(low, 16, y, 16, 2)
      head(12)
      mirror(() => poly(hi, 16, 21, 16, 31, 23, 34, 19, 29, 20, 25))
    } else if (type === 'snake' || type === 'medusa') {
      for (let y of [41, 35, 29]) {
        poly(low, 3, y, 12, y - 5, 37, y - 5, 45, y, 41, y + 5, 7, y + 5)
        box(mid, 10, y - 3, 28, 3)
        for (let i = 13; i < 39; i += 6) box(hi, i, y - 3, 2, 2)
      }
      poly(mid, 17, 17, 30, 17, 34, 34, 21, 36, 17, 31)
      for (let i = 22; i <= 31; i += 3) box(hi, 22, i, 7, 2)
      if (type === 'medusa')
        mirror(() => {
          for (let i of [0, 6, 11]) {
            poly(mid, 21, 18, 12 - i / 2, 15 + i / 2, 5 + i, 8, 7 + i, 2, 10 + i, 3, 9 + i, 9, 21, 11)
            gem(6 + i, 3, eye)
          }
        })
      else mirror(() => poly(low, 20, 9, 10, 7, 5, 15, 10, 28, 20, 23))
      head(9, type === 'medusa' ? bone : mid)
      mirror(() => poly(bone, 19, 20, 22, 20, 20, 26))
      box(eye, 23, 22, 2, 6)
    } else if (type === 'fungus') {
      mirror(() => {
        for (const i of [0, 5, 11])
          poly(mid, 22, 24, 4 + i, 35, 2 + i, 44, 7 + i, 40, 10 + i, 42, 19 + i / 2, 36)
      })
      poly(low, 13, 28, 18, 16, 30, 16, 35, 28, 27, 34, 20, 34)
      poly(mid, 2, 21, 6, 11, 17, 4, 31, 4, 42, 11, 46, 21, 35, 24, 24, 19, 11, 24)
      for (const [x, y] of [
        [9, 14],
        [27, 8],
        [34, 16],
        [17, 9],
      ])
        gem(x, y, hi)
      gem(22, 24, '#fff570')
    } else if (type === 'mimic') {
      poly(low, 4, 21, 44, 21, 42, 42, 6, 42)
      box(mid, 7, 34, 34, 6)
      box(gold, 7, 39, 34, 2)
      poly(mid, 4, 17, 6, 7, 12, 4, 38, 4, 44, 9, 45, 17)
      box(gold, 4, 13, 41, 3)
      box(ink, 4, 17, 40, 14)
      for (let x = 6; x < 41; x += 6) {
        poly(bone, x, 17, x + 5, 17, x + 2, 25)
        poly(bone, x, 32, x + 4, 32, x + 2, 26)
      }
      poly(eye, 19, 26, 31, 26, 33, 36, 42, 38, 35, 43, 27, 40, 24, 31)
      mirror(() => {
        box(gold, 11, 5, 3, 9)
        gem(16, 9, eye)
      })
    } else if (type === 'emu') {
      mirror(() => poly(gold, 18, 29, 22, 29, 19, 41, 22, 45, 10, 45, 16, 41))
      poly(low, 9, 28, 13, 16, 28, 18, 37, 14, 33, 31, 24, 36, 15, 34)
      poly(mid, 12, 28, 19, 15, 17, 5, 21, 2, 26, 4, 24, 16, 31, 25, 27, 31, 22, 25, 18, 30)
      gem(19, 5, hi)
      poly(gold, 24, 6, 35, 10, 24, 11)
    } else if (['kestrel', 'griffin', 'dragon'].includes(type)) {
      wings()
      feet()
      poly(low, 14, 27, 24, 16, 34, 27, 30, 39, 18, 39)
      poly(mid, 19, 29, 24, 22, 29, 29, 25, 37, 21, 37)
      if (type !== 'kestrel') mirror(() => poly(hi, 15, 16, 12, 1, 20, 11, 23, 7, 22, 16))
      head(12, type === 'griffin' ? bone : mid)
      if (type === 'dragon') {
        poly(low, 15, 21, 33, 21, 30, 30, 18, 30)
        mirror(() => {
          poly(bone, 17, 25, 20, 26, 19, 32)
          box(gold, 20, 24, 2, 2)
        })
        box(eye, 22, 29, 4, 5)
      } else poly(gold, 19, 21, 28, 21, 23, 31)
    } else {
      if (spirit) {
        mirror(() => poly(low, 25, 19, 10, 18, 2, 43, 10, 39, 14, 46, 22, 36, 24, 44))
        poly(mid, 18, 21, 30, 21, 37, 44, 26, 39, 23, 46, 15, 41)
      } else {
        feet()
        if (type === 'centaur') {
          poly(low, 15, 26, 42, 27, 44, 44, 39, 44, 36, 35, 15, 36)
          poly(gold, 8, 10, 2, 25, 9, 39, 7, 30, 6, 22)
        }
      }
      mirror(() => {
        const x = beast ? 3 : 9
        poly(low, 23, 15, x + 3, 18, x, 30, x + 2, 37, x + 8, 34, 16, 29, 19, 36, 24, 36)
        poly(mid, x + 3, 21, 17, 18, 14, 26, x + 2, 30)
        box(hi, x + 4, 20, 5, 2)
        box(mid, x + 2, 31, 5, 3)
        if (beast) poly(hi, x, 23, 6, 11, 12, 18, 15, 11, 18, 21)
      })
      poly(mid, 14, 19, 34, 19, 30, 30, 24, 34, 18, 30)
      box(ink, 16, 29, 16, 3)
      gem(22, 29, gold)
      if (['orc', 'hobgoblin'].includes(type)) {
        poly(gold, 4, 10, 6, 10, 8, 40, 5, 40)
        poly(hi, 2, 3, 11, 4, 14, 13, 8, 11, 2, 15)
        mirror(() => poly(mid, 18, 13, 9, 8, 13, 18, 20, 19))
      }
      if (spirit) poly(low, 11, 19, 17, 5, 24, 1, 31, 5, 37, 19, 25, 26)
      head(7, spirit ? (type === 'vampire' ? bone : low) : mid)
      if (type === 'ice') mirror(() => poly(hi, 13, 8, 17, 0, 20, 6, 24, 2, 24, 9))
      if (type === 'yeti' || type === 'troll' || type === 'orc')
        mirror(() => poly(bone, 18, 21, 17, 15, 22, 20))
      if (type === 'vampire') mirror(() => poly(bone, 20, 17, 23, 17, 21, 23))
      if (type === 'nymph')
        mirror(() => {
          poly(hi, 13, 11, 10, 28, 18, 21, 15, 17)
          gem(13, 9, gold)
        })
      if (type === 'zombie') {
        box(ink, 14, 11, 5, 3)
        box(mid, 12, 14, 4, 4)
        box(hi, 19, 24, 9, 2)
      }
    }
  })
}
