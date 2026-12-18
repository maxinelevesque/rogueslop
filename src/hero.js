import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { dyes } from './saves.js'

// Sculpt in small, whole pixel units. Bake a palette and directional shading
// into one mesh per joint, so the detail costs no extra draw calls.
export function heroModel({ role, dye }) {
  const mage = role === 'Arcanist',
    rogue = role === 'Reaver'
  const [, cloth, fold] = dyes[dye]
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
    block(arm, 0, -5.5, -0.6, 4.2, 3.5, 4.6, mage ? cloth : steel)
    block(arm, 0, -4, -0.6, 4.6, 1, 5, gold)
    block(arm, 0, -7.4, -1.4, 3.9, 2.6, 4.2, dark)
    block(arm, 0, -7, -3.5, 3.3, 1.1, 1, edge)
    if (s > 0 || rogue) {
      const weapon = joint(arm, s * 1.7, -7.3, -2.2)
      weapon.rotation.z = -s * (mage ? 0.105 : 0.41)
      weapon.rotation.x = mage ? -0.14 : -0.73
      if (mage) {
        block(weapon, 0, 2, 0, 1.35, 24, 1.35, '#713839')
        block(weapon, 0, 11, 0, 2, 6, 2, bronze)
        for (const y of [-9, -5, 3, 9, 12, 14]) block(weapon, 0, y, 0, 2.1, 0.8, 2.1, gold)
        for (const a of [-1, 1]) {
          block(weapon, a * 2.1, 15, 0, 1.25, 5, 1.8, gold, -a * 0.65)
          block(weapon, a * 3.6, 17, 0, 1.1, 4, 1.4, shine, a * 0.12)
        }
        block(weapon, 0, 18, 0, 4, 4, 3, '#8a47ff', 0.785)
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
        block(weapon, 0, 4 + length * 0.5, 0, 1, length, 1.4, eye)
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
    if (Math.abs(x) < 5) {
      for (const k of [-1, 1])
        block(cloak, x, -7 + k * (3 - Math.round(Math.abs(x) * 0.73)), depth + 0.9, 1.06, 1.05, 0.5, gold)
    }
  }
  block(cloak, 0, -7, 2.64, 2.5, 2.5, 0.45, shine, 0.785)
  block(cloak, 0, -7, 2.96, 0.9, 2, 0.4, ink)
  block(cloak, 0, -12, 2.7, 0.9, 3, 0.45, gold)
  block(head, 0, 4.9, 0, 10, 9, 8.8, mage || rogue ? fold : steel)
  block(head, 0, 9, 0, 8, 2, 7, mage || rogue ? cloth : edge)
  block(head, 0, 4.4, -4.6, 9, 6.6, 1, ink)
  for (const s of [-1, 1]) {
    block(head, s * 2.35, 5, -5.15, 2.5, 1.2, 0.6, eye, s * 0.14)
    block(head, s * 4.9, 4.1, -1.9, 1.4, 6, 6.1, mage || rogue ? cloth : edge)
    block(head, s * 4.65, 6.6, 1.4, 1.2, 1, 5.8, gold)
    block(head, s * 5.6, 5, -1, 1, 2.5, 2.5, bronze)
    if (!mage && !rogue) block(head, s * 2.7, 2.2, -4.9, 3.8, 2.5, 1, steel, s * 0.16)
  }
  if (mage) {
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
    block(head, 0, 11, -5.1, 2.4, 2.4, 1.1, eye, 0.785)
  } else if (rogue) {
    block(head, 0, 8, -3.4, 10, 3, 5, cloth)
    block(head, 0, 10, -2, 7, 2, 6, fold)
    block(head, 0, 2.4, -4.8, 9, 2.9, 1.8, fold)
    block(head, 0, 7, -5.9, 2.6, 2.6, 1, shine, 0.785)
    block(head, 0, 6, 4, 2, 7, 1.2, cloth)
  } else {
    block(head, 0, 6.9, 0, 10.7, 1, 10.6, gold)
    block(head, 0, 5, -5.35, 1.2, 8.1, 0.9, gold)
    block(head, 0, 8.6, 0, 1.5, 2.6, 9.8, shine)
    block(head, 0, 5, 4.5, 1.4, 8, 1, bronze)
    block(head, 0, 3.2, 4.6, 10, 1.2, 0.7, dark)
    block(head, 0, 10, 0, 3, 2.5, 3, gold)
    for (let i = 0; i < 9; i++) {
      block(head, -i * 0.44, 11 + Math.sin(i * 0.49) * 2, i * 1.25, 2.6, 3, 2.1, i < 5 ? cloth : fold, 0, 0.2)
      block(head, -i * 0.44, 12.4 + Math.sin(i * 0.49) * 2, i * 1.25, 2, 0.8, 1.8, cloth)
    }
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
