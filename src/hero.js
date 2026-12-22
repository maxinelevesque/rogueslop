import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { glory } from './marvels.js'
import { gems } from './legends.js'
import { dyes } from './saves.js'
import { houses, slots, worn } from './equipment.js'

// Sculpt in small, whole pixel units. Bake a palette and directional shading
// into one mesh per joint, so the detail costs no extra draw calls.
export function heroModel({ role, dye }, run) {
  const oracle = role === 'Oracle' || role === 'Seraph',
    ranger = role === 'Ranger' || role === 'Ferryman'
  const mage = role === 'Arcanist' || oracle,
    rogue = role === 'Reaver'
  const [, cloth, fold] = dyes[dye]
  const kit = {}
  if (run)
    for (const slot of [...Object.keys(slots), 'leftRing']) {
      const item = worn(run, slot)
      if (item && !item.heirloom) kit[slot] = houses[item.house]
    }
  const staff = kit.weapon ? kit.weapon === houses.moon : mage
  const ink = '#161124',
    steel = '#414168',
    dark = '#262641',
    edge = '#888cbd',
    silver = '#d5def8'
  const gold = '#f7ac44',
    shine = '#ffe999',
    bronze = '#a75536',
    eye = '#61ffff'
  const root = new T.Group(),
    parts = new Map()
  const material = new T.MeshBasicMaterial({ vertexColors: true })
  function joint(parent, x = 0, y = 0, z = 0) {
    const j = new T.Group()
    j.position.set(x, y, z)
    parent.add(j)
    parts.set(j, [])
    return j
  }
  function block(parent, x, y, z, w, h, d, col, rz = 0, rx = 0) {
    const geo = new T.BoxGeometry(w, h, d)
    geo.rotateZ(rz).rotateX(rx).translate(x, y, z)
    const n = geo.getAttribute('normal'),
      base = new T.Color(col),
      colors = []
    for (let i = 0; i < n.count; i++) {
      const k = col === eye ? 1.1 : 0.84 + 0.38 * n.getY(i) - 0.22 * n.getX(i) + 0.22 * Math.abs(n.getZ(i))
      colors.push(base.r * k, base.g * k, base.b * k + 0.008)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    parts.get(parent).push(geo)
  }
  const torso = joint(root),
    head = joint(torso, 0, 21, 0)
  const cloak = joint(torso, 0, 20, 3.8)
  const legs = [],
    arms = []
  block(torso, 0, 15, 0, 10, 10, 6, dark)
  block(torso, 0, 17, -0.2, 11, 6, 6.5, mage ? fold : steel)
  block(torso, 0, 18, -3.6, 10, 2, 1, mage ? cloth : edge)
  block(torso, 0, 19.5, -3.6, 9, 1, 1.3, gold)
  block(torso, 0, 17, -4.25, 3, 3, 1, bronze, Math.PI / 4)
  block(torso, 0, 17, -4.9, 2, 2, 1, eye, Math.PI / 4)
  block(torso, 0, 12, 0, 11, 2, 7, '#643236')
  block(torso, 0, 12, -3.6, 3, 2.4, 1, gold)
  block(torso, 0, 12, -4, 1.5, 1.4, 1, ink)
  block(torso, 0, 9.6, -0.2, 10.8, 2.7, 6.4, mage ? cloth : dark)
  block(torso, 0, 20.4, 0, 11, 2, 8, fold)
  block(torso, 0, 21, 0, 10, 1.5, 8.9, cloth)
  if (kit.armor) {
    block(torso, 0, 16, -3.65, 11, 7, 1, kit.armor.shade)
    for (const s of [-1, 1]) block(torso, s * 2.7, 17, -4.3, 6.1, 1.3, 1, kit.armor.color, s * 0.42)
  }
  if (kit.amulet) {
    for (const s of [-1, 1]) block(torso, s * 2, 19, -4.95, 5, 0.8, 0.7, gold, s * 0.74)
    block(torso, 0, 17, -5.4, 3.7, 3.7, 0.9, bronze, 0.785)
    block(torso, 0, 17, -6, 2.7, 2.7, 0.8, kit.amulet.color, 0.785)
  }
  for (const s of [-1, 1]) {
    const leg = joint(root, s * 3, 10, 0)
    legs.push(leg)
    block(leg, 0, -3.5, 0, 4.6, 7, 4.5, ink)
    block(leg, 0, -6.3, 0, 4.6, 4, 5, mage ? fold : steel)
    block(leg, 0, -4.1, -0.3, 5, 1.2, 5.5, gold)
    block(leg, 0, -5, -2.6, 3.8, 2.4, 1.4, mage ? cloth : edge)
    block(leg, 0, -8.3, -0.8, 5, 2.5, 7, dark)
    block(leg, 0, -9.5, -0.9, 5.1, 1, 7, ink)
    block(leg, 0, -7.7, -3.2, 4.6, 1.2, 2.2, edge)
    if (kit.boots) {
      block(leg, 0, -6.4, -0.1, 5.1, 4.6, 5.3, kit.boots.shade)
      block(leg, 0, -4.6, -0.1, 5.5, 1.4, 5.8, kit.boots.color)
      block(leg, 0, -8.3, -1.2, 5.2, 1.6, 7.1, kit.boots.color)
    }
    if (mage) {
      block(torso, s * 3, 7, 0, 6, 6, 6.8, fold, s * 0.08)
      block(torso, s * 3.2, 4, 0, 6.3, 1, 7, gold)
      block(torso, s * 0.8, 7, -3.7, 1, 6, 0.7, cloth)
    }
    const arm = joint(torso, s * 7, 18, 0)
    arms.push(arm)
    block(arm, 0, -3, 0, 3.7, 7, 4, ink)
    block(arm, 0, -0.2, 0, 5.7, 4.3, 7, rogue ? dark : steel)
    block(arm, 0, 2, 0, 4.8, 1.5, 6, mage ? cloth : edge)
    block(arm, 0, 2.9, 0, 3.4, 0.7, 5, mage ? fold : silver)
    block(arm, 0, -1.8, 0, 6, 1, 7.3, gold)
    block(arm, 0, -2.6, 0, 5.6, 0.65, 6.6, bronze)
    block(arm, 0, -0.3, 3.51, 2, 2, 0.6, gold, 0.785)
    if (!kit.armor) {
      block(arm, 0, 0.3, -3.56, 4.96, 2.8, 0.52, mage ? fold : dark, -s * 0.12)
      block(arm, 0, 1.45, -3.85, 5.32, 0.53, 0.52, gold, -s * 0.12)
      block(arm, 0, -0.12, -3.86, 1.65, 1.65, 0.55, mage ? eye : gold, 0.785)
      block(arm, s * 2.44, -0.23, 0, 1.5, 3.4, 6.2, mage ? cloth : edge, s * 0.2)
      block(arm, s * 2.56, 1.03, 0, 1.62, 0.55, 6.56, gold, s * 0.2)
    }
    block(arm, 0, -5.5, -0.6, 4.2, 3.5, 4.6, mage ? cloth : steel)
    block(arm, 0, -4, -0.6, 4.6, 1, 5, gold)
    block(arm, 0, -7.4, -1.4, 3.9, 2.6, 4.2, dark)
    block(arm, 0, -7, -3.5, 3.3, 1.1, 1, edge)
    if (kit.armor) {
      block(arm, s * 0.4, 1, 0, 6.8, 4.8, 7.6, kit.armor.shade)
      block(arm, s * 0.4, -1.1, 0, 7.1, 1, 8, kit.armor.color)
      block(arm, s * 1.5, 3.5, 0, 4.2, 1.2, 7, kit.armor.color, s * 0.2)
      block(arm, s * 0.5, 1, 0, 2, 2, 8.3, shine, 0.785)
    }
    const ring = s > 0 ? kit.ring : kit.leftRing
    if (ring) {
      block(arm, 0, -6.9, -1.3, 4.6, 1.3, 4.9, gold)
      block(arm, s * 2.5, -6.9, -1.3, 1, 2.3, 2.3, ring.color, 0, 0.785)
    }
    if (ranger && s < 0 && !kit.weapon) {
      const bow = joint(arm, -1.7, -5.9, -1.6)
      bow.rotation.y = 0.64
      block(bow, 0, 0, 0, 1.55, 6, 1.44, bronze)
      for (const k of [-1, 1]) {
        block(bow, 0, k * 3, 0, 1.74, 1, 1.74, gold)
        block(bow, 1, k * 5.4, 0, 1.14, 5.7, 1.12, '#c68139', -k * 0.41)
        block(bow, 3.12, k * 9.1, 0, 1.07, 3.63, 1.24, gold, -k * 0.81)
        block(bow, 4.19, k * 10.46, 0, 1.14, 1.49, 1.21, shine)
      }
      block(bow, 4.18, 0, 0, 0.23, 21, 0.21, silver)
    } else if (s > 0 || rogue) {
      const weapon = joint(arm, s * 1.7, -7.3, -2.2)
      weapon.rotation.z = -s * (staff ? 0.105 : 0.41)
      weapon.rotation.x = staff ? -0.14 : -0.73
      if (staff) {
        block(weapon, 0, 2, 0, 1.35, 24, 1.35, '#713839')
        block(weapon, 0, 11, 0, 2, 6, 2, bronze)
        for (const y of [-9, -5, 3, 9, 12, 14]) block(weapon, 0, y, 0, 2.1, 0.8, 2.1, gold)
        for (const a of [-1, 1]) {
          block(weapon, a * 2.1, 15, 0, 1.25, 5, 1.8, gold, -a * 0.65)
          block(weapon, a * 3.6, 17, 0, 1.1, 4, 1.4, shine, a * 0.12)
        }
        block(weapon, 0, 18, 0, 4, 4, 3, kit.weapon?.shade ?? '#8a47ff', 0.785)
        block(weapon, 0, 18, 0, 2.3, 2.3, 3.2, eye, 0.785)
      } else {
        const length = rogue ? 10 : 15
        block(weapon, 0, 0, 0, 1.2, 8, 1.2, ink)
        block(weapon, 0, -4, 0, 2, 2, 2, gold, 0.785)
        block(weapon, 0, 3, 0, 7, 1.25, 2, gold)
        for (const a of [-1, 1]) {
          block(weapon, a * 3.2, 3.9, 0, 1.1, 2.7, 1.5, shine, -a * 0.51)
          block(weapon, a * 0.83, 4 + length * 0.5, 0, 0.94, length, 1.1, a > 0 ? silver : '#559cef')
        }
        block(weapon, 0, 4 + length * 0.5, 0, 1, length, 1.4, kit.weapon?.color ?? eye)
        if (kit.weapon) {
          for (const a of [-1, 1])
            for (let i = 0; i < 3; i++)
              block(weapon, a * 1.5, 5.9 + i * 2.3, 0, 1, 2.5, 1.3, kit.weapon.color, -a * 0.61)
        }
        block(weapon, 0, 4 + length, 0, 1.9, 1.9, 1.3, silver, 0.785)
        block(weapon, 0, 3.2, 0, 2.4, 2.4, 2.4, bronze, 0.785)
        block(weapon, 0, 3.2, 0, 1.6, 1.6, 2.6, eye, 0.785)
      }
    } else if (!mage) {
      const shield = joint(arm, -1.7, -5.9, -1.6)
      shield.rotation.y = 0.93
      for (const [y, w] of [
        [3, 9],
        [0, 9],
        [-3, 7],
        [-5, 4],
      ]) {
        block(shield, 0, y, 0, w, 3.1, 2, gold)
        block(shield, 0, y, -0.2, w - 1.4, 2.8, 2.4, steel)
      }
      block(shield, 0, 0.2, -1.6, 4, 4, 1, gold, 0.785)
      block(shield, 0, 0.2, -2.1, 2.7, 2.7, 1, cloth, 0.785)
    } else {
      block(arm, 0, -5, -5.6, 3.7, 3.7, 3.7, '#b141ff', 0.785, 0.7)
      block(arm, 0, -4, -6.1, 2, 2, 4.1, '#ffc2ff', 0.785, 0.7)
    }
  }
  // A lined mantle with a stepped hem, woven eye and trailing folds.
  for (let x = -6; x <= 6; x++) {
    const len = 14 + (6 - Math.abs(x)) * 0.54 - (x === -4 || x === 3 ? 2 : 0)
    const depth = 1 + Math.cos(x * 1.43) * 0.62
    block(cloak, x, -len / 2, depth, 1.08, len, 1.3, Math.abs(x) === 6 ? gold : depth < 0.88 ? fold : cloth)
    block(cloak, x, -len + 0.9, depth + 0.7, 1.04, 0.78, 0.4, shine)
    if (!mage && !rogue && Math.abs(x) < 5) {
      for (const k of [-1, 1])
        block(cloak, x, -7 + k * (3 - Math.round(Math.abs(x) * 0.73)), depth + 0.9, 1.06, 1.05, 0.5, gold)
    }
  }
  block(cloak, 0, -7, 2.64, 2.5, 2.5, 0.45, kit.amulet?.color ?? shine, 0.785)
  // Keep each class recognizable from the chase camera, even under a found helm.
  if (mage) {
    for (const [x, y, scale] of [
      [0, -7, 1],
      [-3.8, -4, 0.34],
      [3.8, -10, 0.36],
      [-2, -12, 0.25],
    ]) {
      block(cloak, x, y, 2.63, scale, 8 * scale, 0.45, gold)
      block(cloak, x, y, 2.64, 6 * scale, scale, 0.45, shine)
    }
    block(cloak, 0, -7, 3, 1.76, 1.76, 0.52, kit.amulet?.color ?? eye, 0.785)
  } else if (rogue) {
    for (const s of [-1, 1]) {
      block(cloak, s * 2.04, -8.75, 2.6, 1.2, 6, 0.44, gold, -s * 0.8)
      block(cloak, s * 2.04, -5.05, 2.6, 1, 5.75, 0.44, shine, -s * 0.8)
    }
    block(cloak, 0, -7, 3, 1.5, 1.5, 0.42, kit.amulet?.color ?? ink, 0.785)
  } else {
    block(cloak, 0, -7, 2.96, 0.9, 2, 0.4, ink)
    block(cloak, 0, -12, 2.7, 0.9, 3, 0.45, gold)
  }
  block(head, 0, 4.9, 0, 10, 9, 8.8, mage || rogue ? fold : steel)
  block(head, 0, 9, 0, 8, 2, 7, mage || rogue ? cloth : edge)
  block(head, 0, 4.4, -4.6, 9, 6.6, 1, ink)
  for (const s of [-1, 1]) {
    block(head, s * 2.35, 5, -5.15, 2.5, 1.2, 0.6, eye, s * 0.14)
    block(head, s * 4.9, 4.1, -1.9, 1.4, 6, 6.1, mage || rogue ? cloth : edge)
    block(head, s * 4.65, 6.6, 1.4, 1.2, 1, 5.8, gold)
    block(head, s * 5.6, 5, -1, 1, 2.5, 2.5, bronze)
    if (!mage && !rogue && !ranger) {
      block(head, s * 2.7, 2.2, -4.9, 3.8, 2.85, 1, edge, s * 0.16)
      for (let i = 0; i < 3; i++)
        block(head, s * (1.5 + i * 1.15), 2.05 + i * 0.18, -5.43, 0.56, 2.23, 0.28, ink)
      block(head, s * 2.84, 3.77, -5.54, 4.74, 0.48, 0.46, gold, s * 0.15)
    }
  }
  if (ranger) {
    const quiver = joint(torso, 5.35, 17, 6.82)
    quiver.rotation.z = -0.33
    block(quiver, 0, 0, 0, 5.4, 12, 4.3, '#683339')
    for (const y of [-5, 4, 5.85]) block(quiver, 0, y, 0, 5.85, 0.85, 4.63, gold)
    for (const i of [-1, 0, 1]) {
      block(quiver, i * 1.65, 9, 0, 0.54, 7 + i, 1, shine)
      block(quiver, i * 1.65, 11.36 + i, 0, 1.2, 3, 1.41, i ? silver : cloth, -0.21)
    }
    block(torso, 0, 16.11, -4.6, 13, 1.81, 0.87, bronze, 0.55)
    block(torso, 2.6, 17.68, -5.3, 2, 2, 0.65, shine, 0.785)
  }
  if (kit.helm) {
    const { color, shade } = kit.helm
    block(head, 0, 8, 0, 11.6, 4.2, 10.4, shade)
    block(head, 0, 6.8, 0, 12, 1.1, 10.9, gold)
    block(head, 0, 8, -5.5, 2.4, 2.4, 1, color, 0.785)
    for (const s of [-1, 1]) {
      block(head, s * 5.4, 4.6, 0, 1.5, 5, 9, shade)
      if (kit.helm === houses.thorn) {
        block(head, s * 7, 10, 0, 2, 6.2, 2, color, -s * 0.51)
        block(head, s * 8, 14, 0, 1.6, 4.5, 2, shine, s * 0.21)
        block(head, s * 9.5, 12.5, 0, 3.6, 1.2, 1.8, color, s * 0.71)
      } else if (kit.helm === houses.moon) {
        for (let i = 0; i < 4; i++)
          block(head, s * (6 + i), 8 + i, 0, 1.5, 4, 2.2, i % 2 ? silver : color, -s * 0.22)
      } else {
        block(head, s * 4.4, 11.2, 0, 2.1, 4.5, 9, gold, -s * 0.12)
        block(head, s * 4.7, 13.3, 0, 1.4, 2.1, 9, color)
      }
    }
    block(head, 0, 11.3, 0, 3, 3, 10, color, 0.785)
  } else if (oracle || ranger) {
    const trim = oracle ? '#38265c' : '#294523'
    block(head, 0, 7.96, 0, 11.45, 3.59, 10.67, cloth)
    block(head, 0, 9.95, 0.25, 8.86, 2.61, 9.58, cloth)
    block(head, 0, 11.24, 1.1, 5.64, 1.56, 7.65, fold)
    for (const a of [-1, 1]) {
      block(head, a * 4.82, 3.76, 0.1, 2.6, 9.28, 10.2, cloth, a * 0.13)
      block(head, a * 4.82, 2.52, -5.13, 1, 7.98, 0.68, gold, a * 0.17)
      block(head, a * 2.72, 7.07, -5.55, 5.65, 1.05, 0.85, gold, -a * 0.29)
      block(head, a * 3.58, 5.34, 4.73, 3.76, 8.93, 2.26, fold, -a * 0.21)
      block(head, a * 2.16, 4.08, 5.93, 5.57, 0.86, 0.71, gold, a * 0.73)
      block(torso, a * 3.49, 20.7, -4.13, 7.97, 3.76, 3, oracle ? trim : bronze, a * 0.48)
      block(torso, a * 3.49, 22.4, -5.48, 7.5, 0.7, 1, oracle ? gold : fold, a * 0.48)
    }
    block(head, 0, 7.86, -5.93, 2.94, 2.94, 1.1, gold, 0.785)
    block(head, 0, 7.86, -6.59, 1.86, 1.86, 0.54, oracle ? eye : trim, 0.785)
    if (oracle) {
      for (const a of [-1, 1])
        for (let i = 0; i < 6; i++) {
          const theta = i * 0.38
          block(
            head,
            a * 5.45 * Math.sin(theta),
            14.8 - 3.75 * Math.cos(theta),
            -2,
            2.53 - 0.21 * i,
            1.61 - 0.16 * i,
            1.66,
            gold,
            a * theta,
          )
        }
      block(head, 0, 11.52, -2, 2.35, 2.35, 2.14, '#be5aee', 0.785)
      for (let i = -2; i <= 2; i++)
        block(cloak, i * 2.15, -12 + Math.abs(i) * 0.64, 2.34, 1, 1, 0.78, gold, 0.785)
    } else {
      for (let i = 0; i < 7; i++) {
        block(
          head,
          -3.5 - i * 0.85,
          7.46 + i,
          -3.04,
          2.21 - i * 0.14,
          2.32,
          1.36,
          i % 2 ? gold : shine,
          0.68,
        )
        block(head, -3.72 - i * 0.85, 7.23 + i, -3.93, 0.37, 1.68, 0.47, bronze, 0.68)
      }
      block(head, -4.44, 7, -4.34, 2.9, 2.9, 2.4, gold, 0.785)
      block(head, -4.44, 7, -5.56, 1.84, 1.84, 1.63, '#b455df', 0.785)
      block(head, 0, 1.1, -4.64, 9.58, 2.86, 1.62, '#7e4433')
    }
  } else if (mage) {
    for (const [y, w, x, c] of [
      [8, 16, 0, dark],
      [9, 17, 0, cloth],
      [10, 11, 0, fold],
      [11, 10, 0, gold],
      [13, 9, 0.5, cloth],
      [15, 7, 1.5, fold],
      [17, 5, 2.5, cloth],
      [18, 4, 4, fold],
      [17, 2, 6, shine],
    ])
      block(head, x, y, 0, w, 2, w * 0.83, c)
    block(head, 0, 11, -5, 3.6, 3.6, 1.2, gold, 0.785)
    block(head, 0, 11, -5.6, 2.4, 2.4, 1.1, eye, 0.785)
    block(head, 6.5, 15.5, 0, 0.52, 3, 0.62, gold)
    block(head, 6.5, 13.4, 0, 2, 2, 1.6, gold, 0.785)
    block(head, 6.5, 13.4, 0, 1.3, 1.3, 2, eye, 0.785)
    for (const s of [-1, 1]) {
      block(head, 0, 8, s * 6.9, 16.2, 0.65, 0.62, gold)
      block(head, s * 3.1, 11.48, -4.92, 3.5, 0.63, 0.76, shine, -s * 0.4)
      block(torso, s * 2.75, 20, -4.41, 6.82, 2.87, 2.2, fold, s * 0.49)
    }
    block(torso, 0, 18.3, -5.92, 3.22, 3.22, 1.3, gold, 0.785)
    block(torso, 0, 18.3, -6.4, 2.05, 2.05, 1.24, eye, 0.785)
  } else if (rogue) {
    block(head, 0, 8, -3.4, 10, 3, 5, cloth)
    block(head, 0, 10, -2, 7, 2, 6, fold)
    block(head, 0, 2.4, -4.8, 9, 2.9, 1.8, fold)
    block(head, 0, 7, -5.9, 2.6, 2.6, 1, shine, 0.785)
    block(head, 0, 7, -6.45, 1.24, 1.24, 0.54, fold, 0.785)
    block(head, 0, 8, 3.4, 8.2, 4.8, 4, cloth)
    block(head, 0, 7, 5, 5.6, 4, 3.44, fold)
    block(head, 0, 5, 6, 3, 3.5, 2.22, cloth)
    block(head, 0, 10.25, 0.8, 5.92, 2.24, 6.86, cloth)
    block(head, 0, 11.16, 2.62, 3.65, 1.46, 4.5, fold)
    for (const s of [-1, 1]) {
      block(head, s * 3.36, 9.39, -2, 2.18, 1.92, 6.48, cloth, -s * 0.6)
      block(head, s * 3.92, 7.24, 3.4, 2.42, 1.03, 5.32, fold, s * 0.62)
      block(head, s * 2.76, 9.98, 2.2, 0.48, 0.68, 5, fold, -s * 0.63)
    }
    for (const s of [-1, 1]) {
      block(head, s * 2.95, 6.74, -5.88, 5.95, 0.56, 0.53, gold, s * 0.29)
      block(head, s * 2.33, 2.58, -5.65, 5.72, 1.65, 0.9, cloth, s * 0.29)
      block(head, s * 3.88, 2.85, 4.73, 5.85, 1.25, 1.34, cloth, s * 0.5)
    }
    block(torso, 0, 21, 0, 12.78, 2.81, 11.6, fold)
    block(torso, 0, 20.15, -5.33, 11.57, 1.89, 1.91, cloth, 0.19)
    block(cloak, 5.7, 0, 2.33, 3.96, 3.04, 2.78, cloth, 0.52)
    for (const [x, y, angle, len] of [
      [7.65, -2.2, 0.55, 7.96],
      [6.16, -3.03, 0.16, 8.56],
    ]) {
      block(cloak, x, y, 3.4, 2.02, len, 1.12, fold, angle)
      block(cloak, x - 0.38, y, 3.93, 0.76, len, 0.45, cloth, angle)
    }
  } else {
    block(head, 0, 6.9, 0, 10.7, 1, 10.6, gold)
    block(head, 0, 5, -5.35, 1.2, 8.1, 0.9, gold)
    block(head, 0, 8.6, 0, 1.5, 2.6, 9.8, shine)
    block(head, 0, 5, 4.5, 1.4, 8, 1, bronze)
    block(head, 0, 3.2, 4.6, 10, 1.2, 0.7, dark)
    block(head, 0, 10, 0, 3, 2.5, 3, gold)
    for (const s of [-1, 1]) {
      block(head, s * 2.7, 6.7, -5.36, 5.46, 1.28, 0.8, gold, s * 0.2)
      block(head, s * 2.7, 7.02, -5.78, 5.37, 0.44, 0.42, shine, s * 0.2)
      block(head, s * 3.27, 3.42, 4.91, 1.2, 1.2, 0.83, gold, 0.785)
    }
    block(head, 0, 7.68, -5.8, 2.35, 2.35, 0.98, gold, 0.785)
    block(head, 0, 7.68, -6.26, 1.42, 1.42, 0.63, cloth, 0.785)
    for (let i = 0; i < 9; i++) {
      block(
        head,
        -i * 0.44,
        11 + Math.sin(i * 0.49) * 2,
        i * 1.25,
        2.6,
        3,
        2.1,
        i < 5 ? cloth : fold,
        0,
        0.2,
      )
      block(head, -i * 0.44, 12.4 + Math.sin(i * 0.49) * 2, i * 1.25, 2, 0.8, 1.8, cloth)
    }
  }
  if (run) {
    let i = 0
    for (const piece of run.gear.filter((p) => Object.values(run.worn).includes(p.id))) {
      for (const gem of piece.stones || []) {
        const x = ((i % 5) - 2) * 2.15,
          y = -1.4 - 2.35 * Math.floor(i++ / 5)
        block(cloak, x, y, 5, 1.65, 1.65, 1.1, bronze, 0.785)
        block(cloak, x, y, 5.62, 1.25, 1.25, 0.71, gems[gem][3], 0.785)
      }
      if (piece.legend == null || piece.fake) continue
      const tint = ['#ff563d', '#ffbb4d', '#baeb79', '#ffe59c', '#a5c2ff', '#22edff', '#ff7559', '#e4a1ff'][
        piece.legend
      ]
      for (const s of [-1, 1]) {
        const height = 2 + (piece.legend % 4)
        block(head, s * 5.6, 6, 1.6, 1.5, height, 1.7, gold, -s * 0.34)
        block(head, s * 6.3, 6 + height * 0.5, 1.6, 1.8, 1.8, 1.9, tint, 0.785)
        for (let n = 0; n <= piece.legend % 4; n++)
          block(cloak, s * (6 + n * 1.2), -5 + n * 1.44, 3.6, 1.6, 5, 1.2, tint, -s * 0.62)
      }
    }
    if (glory(run) >= 50)
      for (const s of [-1, 1])
        for (let i = 0; i < glory(run) / 15; i++) {
          block(torso, s * (6 + i * 1.32), 19 + i * 0.93, 5.5, 1, 4.6, 1.5, i % 2 ? eye : shine, -s * 0.65)
        }
    if (run.phoenix)
      for (const s of [-1, 1])
        for (let n = 0; n < 6; n++)
          block(
            torso,
            s * (8 + n * 1.6),
            14 + n * 1.45,
            4,
            2,
            9 - n * 0.6,
            1.7,
            n % 2 ? '#ff7022' : shine,
            -s * 0.45,
          )
  }
  if (role === 'Seraph')
    for (const s of [-1, 1])
      for (let j = 0; j < 8; j++) {
        block(
          torso,
          s * (6 + j * 1.55),
          17 + j * 1.44,
          5,
          2.1,
          9 - j * 0.4,
          1.85,
          j % 2 ? shine : '#fff9ec',
          -s * 0.61,
        )
      }
  if (role === 'Ferryman') {
    block(head, 0, 9, 0, 17, 1, 15, bronze)
    block(head, 0, 10, 0, 12, 1.2, 12, gold)
    block(cloak, 0, -1, 6, 0.96, 32, 1, gold, 0.56)
    block(cloak, 7, -12, 6, 4, 8, 1, bronze, 0.56)
  }
  for (const [part, geos] of parts) {
    part.add(new T.Mesh(mergeGeometries(geos), material))
    geos.forEach((geo) => geo.dispose())
  }
  parts.clear()
  root.scale.setScalar(0.063)
  return {
    root,
    pose(t, step = 0, swing = 0, spell = 0, hurt = 0) {
      const breathe = Math.sin(t * 2.8)
      torso.position.y = breathe * 0.24 + Math.abs(step) * 0.87
      torso.rotation.y = step * 0.14 + swing * 0.79
      torso.rotation.x = -hurt * 0.21 - swing * 0.22
      head.rotation.y = Math.sin(t * 1.8) * 0.074 - torso.rotation.y * 0.44
      cloak.rotation.x = -0.18 + Math.sin(t * 2) * 0.044 - 0.32 * Math.abs(step)
      cloak.rotation.z = 0.07 * Math.sin(t * 2.6) + step * 0.09
      legs[0].rotation.x = 0.57 * step
      legs[1].rotation.x = -0.57 * step
      arms[0].rotation.x = 0.18 - 0.4 * step + spell * 1.25
      arms[1].rotation.x = 0.12 + 0.4 * step - swing * 1.12 + spell * 0.39
      arms[1].rotation.z = 0.11 + 0.04 * breathe + swing * 0.75 + spell * 0.36
      arms[0].rotation.z = -0.1 - 0.03 * breathe - spell * 0.33
    },
    dispose() {
      root.removeFromParent()
      root.traverse((o) => o.geometry?.dispose())
      material.dispose()
    },
  }
}
