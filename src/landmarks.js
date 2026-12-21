import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { TILE } from './camera.js'
import { active, domains, landmarks, spent } from './regions.js'

// Build one faceted, vertex-coloured mesh for each piece of moving machinery.
// Floor markings are independent of this mesh and remain visible under actors.
function relic(site) {
  const parts = []
  const tint = domains[site].color,
    gold = '#ffc25d',
    dark = '#482844'
  function part(geo, x, y, z, color, angle = 0, tilt = 0) {
    geo.rotateX(tilt).rotateZ(angle).translate(x, y, z)
    const n = geo.getAttribute('normal'),
      colors = [],
      c = new T.Color(color)
    for (let i = 0; i < n.count; i++) {
      const k = 0.68 + 0.31 * n.getY(i) - 0.21 * n.getX(i) + 0.19 * Math.abs(n.getZ(i))
      colors.push(k * c.r, k * c.g, k * c.b)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.deleteAttribute('uv')
    parts.push(geo.index ? geo.toNonIndexed() : geo)
    if (geo.index) geo.dispose()
  }
  const bar = (x, y, z, w, h, d, c, a) => part(new T.BoxGeometry(w, h, d), x, y, z, c, a)
  const hoop = (r, t, c, tilt = 0) => part(new T.TorusGeometry(r, t, 5, 20), 0, 0, 0, c, 0, tilt)
  const gem = (x, y, z, r, c) => part(new T.OctahedronGeometry(r), x, y, z, c)
  if (site === 0) {
    bar(0, 0, 0, 0.75, 1.12, 0.24, dark)
    bar(0, 0.55, 0, 0.56, 0.33, 0.31, gold)
    for (const side of [-1, 1]) {
      bar(0, 0, side * 0.138, 0.11, 0.85, 0.085, tint)
      bar(0, 0.11, side * 0.14, 0.56, 0.11, 0.08, tint)
    }
    gem(0, 0.12, 0, 0.24, gold)
    hoop(0.68, 0.028, tint)
  } else if (site === 1) {
    hoop(0.48, 0.1, gold)
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5
      bar(Math.sin(a) * 0.57, Math.cos(a) * 0.57, 0, 0.18, 0.18, 0.26, '#e9662f', -a)
      if (i < 5) bar(0, 0, 0, 0.065, 0.9, 0.1, gold, a)
    }
    gem(0, 0, 0, 0.25, tint)
  } else if (site === 2) {
    part(new T.CylinderGeometry(0.18, 0.42, 0.66, 10), 0, 0.06, 0, tint)
    part(new T.CylinderGeometry(0.44, 0.55, 0.13, 10), 0, -0.28, 0, gold)
    part(new T.CylinderGeometry(0.28, 0.29, 0.09, 10), 0, 0.18, 0, gold)
    gem(0, -0.43, 0, 0.16, gold)
    gem(0, 0.45, 0, 0.17, '#efffff')
    hoop(0.66, 0.03, tint, Math.PI / 2)
  } else if (site === 3) {
    const pane = new T.CylinderGeometry(0.51, 0.51, 0.1, 8).rotateX(Math.PI / 2).scale(0.78, 1.22, 1)
    part(pane, 0, 0, 0, '#894481')
    for (const side of [-1, 1]) {
      bar(0, 0, side * 0.06, 0.085, 0.82, 0.03, '#ffdded', -0.51)
      bar(-0.17, 0.13, side * 0.06, 0.04, 0.41, 0.03, tint, -0.51)
      gem(0, side * 0.63, 0, 0.18, gold)
      gem(side * 0.42, 0, 0, 0.12, tint)
    }
    part(new T.TorusGeometry(0.53, 0.045, 4, 8).scale(0.78, 1.22, 1), 0, 0, 0, gold)
  } else {
    hoop(0.67, 0.04, gold)
    hoop(0.58, 0.035, tint, 1.15)
    gem(0, 0, 0, 0.29, '#f3e3ff')
    for (const s of [-1, 1]) gem(s * 0.59, 0, 0, 0.14, tint)
  }
  const geometry = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  return new T.Mesh(geometry, new T.MeshBasicMaterial({ vertexColors: true }))
}

export function buildLandmarks(g, tex, { add, panel, glow, ring }) {
  const items = landmarks(g).map((p) => {
    const x = p.x * TILE,
      z = p.z * TILE,
      tint = domains[p.site].color
    ring(x, 0.03, z, 0.91, 0.06, [0.5, 0.39, 0.58], 10)
    ring(x, 0.069, z, 0.79, 0.041, [1.7, 0.95, 0.35], 10)
    const obj = add(relic(p.site), x, 1.1, z)
    const seal = panel(tex.seal, x, 0.11, z, 2.77, 2.77, tint)
    seal.rotation.x = -Math.PI / 2
    const shine = glow(x, 1.12, z, 3.42, tint, 0.66)
    const hazards = p.danger.map((q) => {
      const metal = p.site === 1
      if (metal) for (let i = -2; i <= 2; i++) ringBar(q, i)
      function ringBar(q, i) {
        const mesh = panel(tex.stone, q.x * TILE + i * 0.45, 0.032, q.z * TILE, 0.18, 2.27, 0xa27a63)
        mesh.rotation.x = -Math.PI / 2
      }
      const tile = panel(
        p.site === 2 ? tex.seal : tex.rune,
        q.x * TILE,
        0.055,
        q.z * TILE,
        2.36,
        2.36,
        tint,
      )
      tile.rotation.x = -Math.PI / 2
      return tile
    })
    return { p, obj, seal, shine, hazards }
  })
  return (t, range) => {
    for (const { p, obj, seal, shine, hazards } of items) {
      const dist = Math.hypot(g.x - p.x, g.z - p.z)
      obj.visible = shine.visible = !p.used && dist > 0.1 && dist <= range
      seal.visible = !p.used && dist <= range
      seal.rotation.z = t * 0.3
      obj.rotation.y = p.site === 4 ? t * 1.2 : Math.sin(t * 0.84 + p.beat) * 0.82
      obj.rotation.z = p.site === 1 ? t * 0.7 : Math.sin(t + p.beat) * 0.06
      obj.position.y = 1.18 + 0.12 * Math.sin(2 * t + p.beat)
      const live = active(g, p, g.floorTurns + 1)
      for (const [i, tile] of hazards.entries()) {
        const q = p.danger[i]
        tile.visible = !spent(p) && Math.hypot(g.x - q.x, g.z - q.z) <= range
        tile.material.opacity = live ? 0.84 + 0.15 * Math.sin(4 * t) : 0.27
        if (p.site === 1) tile.material.color.set(live ? 0xff5521 : 0x777799)
        if (p.site === 2) tile.rotation.z = t * 0.31
      }
    }
  }
}
