import * as T from 'three'
import { TILE } from './camera.js'
import { glory } from './marvels.js'

// The nave extends above the corridor roofs. Lower stone stays on the same
// grid so the follow camera and movement continue to agree at doorways.
export function cathedral(
  g,
  tex,
  { add, box, ring, arch, glow, light, panel, prop, gold, dark, edge, aura },
) {
  const eyes = [],
    wheels = [],
    rays = []
  for (const r of g.rooms.filter((r) => r.kind === 'entry' || r.kind === 'vault' || r.wonder != null)) {
    const x = r.x * TILE,
      z = r.z * TILE,
      w = (r.w + 0.5) * TILE - 0.57,
      d = (r.d + 0.5) * TILE - 0.6
    const back = z - d + 0.36
    // The night cities hang from the vault. Use the masonry batches so
    // these towers add no per-building draw calls.
    if (g.side?.slot === 'mirror' || r.wonder === 4) {
      for (let i = 0; i < 15; i++) {
        const a = (2 * Math.PI * i) / 15
        const px = x + Math.cos(a) * w * 0.8,
          pz = z + Math.sin(a) * d * 0.8
        const y = 7.4 + ((i * 7) % 5) * 0.73
        ring(px, y + 2.58, pz, 0.65, 5.2, dark, 6)
        for (const level of [0, 1, 2]) ring(px, y + 0.6 + level * 1.17, pz, 0.718, 0.12, gold, 6)
        for (let v = 0; v < 4; v++) ring(px, y - v * 0.24, pz, 0.6 - 0.132 * v, 0.28, edge, 6)
        box(px, y - 1.17, pz, 0.11, 0.74, 0.11, gold)
      }
    }
    const color = [0xffad39, 0x76ffc8, 0xdb97ff, 0x3feaff, 0xff77a3][r.wonder] || aura
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        const xx = x + side * (w - 0.4),
          zz = z + end * (d - 0.36)
        ring(xx, 8.4, zz, 0.43, 11.6, edge)
        for (const y of [5.6, 6, 9, 12]) ring(xx, y, zz, 0.64, 0.14, gold)
      }
      for (let j = -1; j <= 1; j++) {
        const xx = x + side * w,
          zz = z + j * d * 0.57
        panel(tex.glass, xx, 8, zz, 2.7, 6.8, color, Math.PI / 2)
        arch(xx, 9.8, zz, 1.25, 1.58, 0.55, 12, Math.PI / 2)
      }
      // Impossible stairs suspended above each gallery.
      for (let j = 0; j < 14; j++)
        box(
          x + side * (w - 1),
          6.7 + 0.34 * j,
          z + side * (j - 7) * 0.68,
          1.85,
          0.25,
          0.76,
          j % 4 ? edge : gold,
        )
      const ray = panel(tex.rays, x + side * (w - 2), 5, z, 3.8, 11, color)
      ray.rotation.z = -side * 0.47
      ray.material.blending = T.AdditiveBlending
      rays.push(ray)
    }
    arch(x, 6.1, back, 4.46, 5.12, 0.61, 24)
    const center = r.kind === 'entry' ? 6.65 : 7.5
    for (let i = 0; i < 3; i++) {
      const m = panel(
        tex.seal,
        x,
        center,
        back + 0.09 * i,
        5.7 - i * 1.24,
        5.7 - i * 1.24,
        i === 1 ? 0xffdb84 : color,
      )
      wheels.push({ m, i })
      m.material.blending = T.AdditiveBlending
    }
    glow(x, center, back + 0.22, 6, color, 0.51)
    light(x, center, back + 1, [0.82, 0.47, 1], 17)
    for (const s of [-1, 1]) {
      const a = x + s * 4.24,
        b = back + 0.28
      // Colossal hooded statues with independently tracking pupils.
      box(a, 3.1, b, 1.43, 5.7, 1.3, dark)
      for (let j = 0; j < 5; j++) box(a, 5.3 + j * 0.29, b, 1.85 - j * 0.17, 0.34, 1.62, edge)
      box(a, 5.56, b + 0.87, 1.32, 0.43, 0.22, dark)
      eyes.push({ x: a, m: glow(a, 5.59, b + 1.04, 0.92, color, 1) })
      for (const side of [-1, 1]) box(a + side * 0.84, 3.76, b + 0.18, 0.49, 2.47, 0.77, edge)
    }
    if (r.wonder != null) {
      for (let i = 0; i < 9; i++) {
        const u = (i - 4) * 0.79,
          zz = back + 1 + Math.abs(i - 4) * 0.36
        prop(
          ['candles', 'bones', 'crystal', 'crystal', 'candles'][r.wonder],
          x + u,
          zz,
          0.74 + (i % 3) * 0.42,
          0.1,
          color,
        )
        if (r.wonder === 0) ring(x + u, 0.46, zz, 0.53, 0.7, gold)
      }
      if (r.wonder === 3)
        for (let i = 0; i < 8; i++)
          box(x - w + 1 + i * 0.34, 1.5, back + 2, 0.26, 0.28 + i * 0.08, 2.7, dark)
    }
  }
  const halo = add(
    new T.Mesh(new T.TorusGeometry(0.63, 0.027, 6, 36), new T.MeshBasicMaterial({ color: 0xffcf66 })),
    0,
    0,
    0,
  )
  return (t, pivot, range) => {
    for (const { x, m } of eyes) m.position.x = x + Math.tanh((g.x * TILE - x) * 0.14) * 0.34
    for (const { m, i } of wheels) {
      m.rotation.z = t * (i % 2 ? -0.21 : 0.13)
      m.visible = Math.hypot(m.position.x / TILE - g.x, m.position.z / TILE - g.z) < range + 1
    }
    for (const m of rays) {
      m.material.opacity = 0.14 + 0.045 * Math.sin(t + m.position.x)
      m.visible = range > 4
    }
    halo.visible = !!pivot && glory(g) >= 25
    if (halo.visible) {
      halo.position.copy(pivot)
      halo.position.y = 2.51 + 0.09 * Math.sin(t * 2)
      halo.rotation.x = 1.24
      halo.rotation.y = 0.18 * Math.cos(t)
      halo.material.color.setHSL((glory(g) * 0.003 + 0.08) % 1, 0.9, 0.66)
    }
  }
}
