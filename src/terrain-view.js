import * as T from 'three'
import { TILE } from './camera.js'
import { surfaces } from './alchemy.js'

// Three draw calls for the entire floor. Instance buffers are recycled on
// movement, including when a new liquid is poured after building the hall.
export function terrainView(g, add) {
  const max = Object.keys(g.tiles).length + 24
  const batch = (geo, n = 1) => {
    const mesh = add(new T.InstancedMesh(geo, new T.MeshBasicMaterial(), max * n), 0, 0, 0)
    mesh.frustumCulled = false
    mesh.count = 0
    return mesh
  }
  const base = batch(new T.CylinderGeometry(1, 1, 0.025, 10)),
    rim = batch(new T.CylinderGeometry(1, 1, 0.08, 10), 4),
    bits = batch(new T.OctahedronGeometry(1), 6)
  const obj = new T.Object3D(),
    color = new T.Color()
  function place(m, x, y, z, a, h, b, c, r = 0) {
    obj.position.set(x, y, z)
    obj.scale.set(a, h, b)
    obj.rotation.set(0, r, 0)
    obj.updateMatrix()
    m.setMatrixAt(m.count, obj.matrix)
    m.setColorAt(m.count++, color.set(c))
  }
  return (t, range) => {
    const groups = [base, rim, bits]
    for (const m of groups) m.count = 0
    for (const [key, { kind }] of Object.entries(g.rooms[0].ground || {})) {
      const [a, b] = key.split(',').map(Number)
      if (Math.hypot(g.x - a, g.z - b) > Math.min(8, range)) continue
      const x = a * TILE,
        z = b * TILE,
        c = surfaces[kind][1],
        w = t * 3 + a + b
      const puddle = ['oil', 'water', 'ice', 'fire'].includes(kind)
      place(
        base,
        x,
        0.035,
        z,
        puddle ? 1.53 : 1.02,
        1,
        puddle ? 1.48 : 0.93,
        kind === 'cask' ? '#331829' : c,
        a,
      )
      if (kind === 'cask') {
        place(rim, x, 0.69, z, 0.52, 16, 0.52, '#873c23')
        for (const y of [0.18, 0.97, 1.29])
          place(rim, x, y, z, 0.55, 1.5, 0.55, y === 0.97 ? '#ffbb40' : '#422337')
        place(bits, x, 1.43, z, 0.16, 0.18, 0.16, c)
      } else
        for (let j = 0; j < 5; j++) {
          const xx = x + 0.76 * Math.sin(j * 2.5),
            zz = z + 0.74 * Math.cos(j * 2.5)
          if (kind === 'spore') {
            const h = 0.35 + j * 0.14
            place(bits, xx, h / 2, zz, 0.11, h / 2, 0.11, '#ffd9b2')
            place(bits, xx, h, zz, 0.39, 0.22, 0.39, j % 2 ? c : '#ffaf53')
          } else if (['steam', 'fire', 'gas'].includes(kind)) {
            const h = (t * 0.78 + j * 0.41) % 1
            place(
              bits,
              xx,
              0.1 + h * 1.6,
              zz,
              0.25 * (1 - h),
              0.58 * (1 - h),
              0.29 * (1 - h),
              j % 2 ? c : '#fff5ab',
            )
          } else
            place(
              bits,
              xx,
              0.069,
              zz,
              0.28 + 0.13 * Math.cos(w + j),
              0.018,
              0.068,
              j % 2 ? '#ffffff' : '#361e50',
              a + 0.3,
            )
        }
    }
    for (const m of groups)
      if (m.count) {
        m.instanceMatrix.needsUpdate = true
        m.instanceColor.needsUpdate = true
      }
  }
}
