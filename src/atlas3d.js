import * as T from 'three'
import { random } from './generate.js'
import { setOut, terrain, pointX } from './wild.js'
import { roads, openRoad } from './roads.js'
import { heroModel } from './hero.js'

// A single orthographic stage on the existing renderer. The individual
// towers, terraces and needles become four instanced batches.
export function atlas3d(g) {
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-6, 6, 6, -6, 0.1, 90)
  const detail = random(g.seed ^ 5118741)
  const dice = random(g.seed ^ 67891),
    under = !!g.inverted
  const tiles = terrain(g),
    sky = under ? '#220e37' : '#6288bd'
  scene.background = new T.Color(sky)
  const key = new T.DirectionalLight(under ? '#ff6e7f' : '#ffe6a9', 2.26)
  key.position.set(4, 12, 6)
  scene.add(new T.HemisphereLight('#e4ebff', under ? '#ae45ff' : '#d293ce', 1.86), key)
  const parts = [[], [], [], []],
    gilt = '#ffc458',
    slate = '#392347'
  const place = (type, x, y, z, w, h, d, tint, angle = 0) =>
    parts[type].push([x, y, z, w, h, d, tint, angle])
  const box = (...p) => place(0, ...p),
    spire = (...p) => place(1, ...p),
    gem = (...p) => place(2, ...p)
  const palette = under
    ? ['#4c294d', '#8b3651', '#703657', '#58357c', '#291e54']
    : ['#54a67b', '#cb734a', '#aed6e3', '#cf799e', '#8275b3']
  for (let x = -15; x <= 15; x++)
    for (let z = -5; z <= 5; z++) {
      const site = Math.min(4, Math.floor((x + 15) / 6)),
        land = openRoad(g, site),
        tone = land ? palette[site] : '#433f5e'
      const h = 0.62 + dice() * 0.26
      const sea = Math.abs(z) > 4
      const feature = tiles.find((p) => p.x === x && p.z === z)
      if (sea) {
        box(x, -0.24, z, 0.995, 0.21, 0.995, under ? '#461344' : '#3279aa')
        continue
      }
      const lake = feature?.kind === 'water'
      box(x, -h / 2, z, 0.995, h, 0.995, lake ? '#258ec6' : tone)
      if (lake) {
        for (let j = 0; j < 5; j++) {
          box(x + dice() * 0.64 - 0.32, 0.091, z + dice() * 0.65 - 0.325, 0.18, 0.018, 0.031, '#c5fbff')
          const a = j * 1.27
          const xx = x + Math.cos(a) * 0.5,
            zz = z + Math.sin(a) * 0.47
          gem(xx, 0.033, zz, 0.08, 0.12, 0.1, '#60737c')
          box(xx + 0.04, 0.12, zz, 0.03, 0.24, 0.034, '#78ac53')
          box(xx + 0.04, 0.265, zz, 0.043, 0.086, 0.043, '#984322')
        }
        gem(x, 0.14, z, 0.18, 0.087, 0.078, '#ff973c')
        spire(x + 0.16, 0.15, z, 0.077, 0.115, 0.075, '#ffd643')
        box(x - 0.098, 0.175, z, 0.034, 0.024, 0.11, slate)
      } else if (!feature && land) {
        for (let j = 0; j < 5; j++) {
          const a = x + detail() * 0.88 - 0.44,
            b = z + detail() * 0.88 - 0.44
          const tile = Math.abs(b) < 0.21 || (Math.abs(a - pointX(site)) < 0.165 && Math.abs(z) < 3)
          box(
            a,
            tile ? 0.041 : 0.006,
            b,
            0.07 + detail() * 0.095,
            0.01,
            0.038 + detail() * 0.07,
            tile
              ? under
                ? '#ffe3d3'
                : '#ffcf76'
              : under
                ? '#8d4779'
                : detail() > 0.5
                  ? '#8fc271'
                  : '#426f61',
            detail() * 0.21,
          )
        }
      }
      if (!z || (x === pointX(site) && Math.abs(z) < 3))
        box(
          x,
          0.012,
          z,
          !z ? 1 : 0.32,
          0.046,
          !z ? 0.38 : 1,
          land ? (under ? '#f8578c' : '#dbae66') : '#736584',
        )
      if (!land && x === pointX(site) - 3 && Math.abs(z) < 5) {
        box(x, 0.48, z, 0.32, 0.98, 1, slate)
        spire(x, 1.06, z, 0.22, 0.37, 0.22, gilt)
        continue
      }
      if (feature || !z || x === pointX(site)) continue
      if (dice() < 0.65) {
        const a = x + (dice() - 0.5) * 0.44,
          b = z + (dice() - 0.5) * 0.47,
          l = 0.32 + dice() * 0.59
        place(3, a - 0.052, 0.018, b + 0.043, 0.31, 0.023, 0.242, under ? '#311c43' : '#385c59')
        if (land && detail() < 0.48) {
          const x1 = x + 0.288,
            z1 = z + 0.3
          box(x1, 0.075, z1, 0.048, 0.15, 0.048, '#ffdcbe')
          spire(x1, 0.179, z1, 0.104, 0.118, 0.1, under ? '#fd58ee' : '#eb4955')
          gem(x1 + 0.047, 0.19, z1 + 0.027, 0.023, 0.02, 0.018, '#fff7dc')
        }
        box(a, l * 0.25, b, 0.098, l * 0.5, 0.098, '#4a3749')
        for (let j = 0; j < 3; j++)
          spire(
            a,
            l * (0.52 + j * 0.21),
            b,
            0.28 - j * 0.047,
            l * 0.64,
            0.28 - j * 0.047,
            j === 2 && site === 2 ? '#f3ffff' : under ? '#bc3d81' : j === 0 ? '#24495b' : '#2e7466',
            j,
          )
      } else
        for (let j = 0; j < 3; j++)
          gem(
            x + dice() * 0.55 - 0.26,
            0.09,
            z + dice() * 0.67 - 0.3,
            0.16,
            0.21,
            0.17,
            j ? '#8688aa' : gilt,
          )
    }
  for (const p of tiles) {
    const { x, z, i, kind } = p,
      c = roads[i].color
    if (kind === 'town') {
      for (const s of [-1, 0, 1]) {
        const a = x + s * 0.32,
          t = s ? 0.83 : 1.35
        box(a, t / 2, z, 0.35, t, 0.42, under ? '#39143d' : '#ffdaaa')
        spire(a, t + 0.21, z, 0.37, 0.59, 0.4, under ? '#db255d' : roads[i].shade, Math.PI / 4)
        box(a, t * 0.72, z + 0.225, 0.135, 0.19, 0.035, s ? slate : gilt)
        gem(a, t + 0.53, z, 0.06, 0.14, 0.06, gilt)
        if (under) {
          // Obsidian horns and exposed fangs mark the towns below.
          const horn = a + s * 0.13
          spire(horn, t + 0.68, z, 0.14, 0.63, 0.14, '#250f39')
          box(a, t * 0.74, z + 0.238, 0.085, 0.04, 0.016, '#ff175f')
          for (const q of [-1, 1]) spire(a + 0.077 * q, t * 0.42, z + 0.232, 0.049, 0.19, 0.05, '#fff0d2')
        }
      }
      for (const side of [-1, 1]) {
        const a = x + 0.428 * side
        box(a, 0.3, z + 0.37, 0.18, 0.58, 0.18, under ? '#461f42' : '#ebc698')
        spire(a, 0.69, z + 0.37, 0.19, 0.36, 0.17, under ? '#a81138' : roads[i].shade)
        box(a, 0.43, z + 0.475, 0.053, 0.13, 0.03, gilt)
        box(a, 0.92, z + 0.37, 0.018, 0.31, 0.019, slate)
        box(a - 0.083, 1.028, z + 0.37, 0.18, 0.098, 0.019, under ? '#fd5577' : '#fff4be')
      }
      box(x, 0.24, z + 0.25, 0.29, 0.48, 0.12, slate)
      box(x, 0.27, z + 0.315, 0.14, 0.31, 0.05, c)
    } else if (kind === 'camp' || kind === 'bandit') {
      const tint = kind === 'camp' ? '#ffd774' : '#be3a52'
      box(x, 0.23, z, 0.91, 0.42, 0.64, '#8a4a32')
      for (let j = -2; j <= 2; j++) box(x + j * 0.185, 0.56, z, 0.188, 0.31, 0.73, j % 2 ? tint : '#eee3ba')
      for (const a of [-0.3, 0.3])
        for (const b of [-0.35, 0.35]) place(3, x + a, 0.16, z + b, 0.19, 0.09, 0.19, slate)
    } else if (kind === 'vault' || kind === 'abyss') {
      for (let n = 0; n <= 8; n++) {
        const angle = (n * Math.PI) / 8
        box(
          x + Math.cos(angle) * 0.38,
          0.22 + Math.sin(angle) * 0.52,
          z,
          0.22,
          0.26,
          0.52,
          n % 2 ? slate : c,
        )
      }
      for (const side of [-1, 1]) {
        box(x + 0.43 * side, 0.22, z + 0.32, 0.046, 0.38, 0.052, '#472535')
        gem(x + 0.43 * side, 0.49, z + 0.32, 0.072, 0.14, 0.071, under ? '#e1fcff' : '#ffe422')
      }
      box(x, 0.24, z, 0.55, 0.54, 0.14, '#1d132b')
      gem(x, 0.43, z + 0.17, 0.125, 0.24, 0.12, under ? '#ff3766' : gilt)
    }
    if (openRoad(g, i))
      place(3, x, 0.055, z, 0.57, 0.035, 0.57, kind === 'water' ? '#3db7e4' : under ? '#fe4682' : c)
  }
  for (let k = 0; k < 132; k++) {
    const x = dice() * 34 - 17,
      z = (dice() < 0.5 ? 1 : -1) * (5.5 + dice() * 4)
    spire(x, 0.26, z, 0.65 + dice(), 1 + dice() * 3, 0.8 + dice(), under ? '#462448' : '#5f729e')
  }
  const obj = new T.Object3D(),
    mat = new T.MeshLambertMaterial({ flatShading: true })
  const meshes = [
    new T.BoxGeometry(),
    new T.ConeGeometry(1, 1, 5),
    new T.OctahedronGeometry(),
    new T.CylinderGeometry(1, 1, 1, 12),
  ].map((geo, i) => {
    const m = new T.InstancedMesh(geo, mat, parts[i].length)
    for (const [n, [x, y, z, w, h, d, c, angle]] of parts[i].entries()) {
      obj.position.set(x, y, z)
      obj.rotation.set(i === 3 && h > 0.04 ? Math.PI / 2 : 0, angle, 0)
      obj.scale.set(w, h, d)
      obj.updateMatrix()
      m.setMatrixAt(n, obj.matrix)
      m.setColorAt(n, new T.Color(c))
    }
    scene.add(m)
    return m
  })
  const avatar = heroModel(g.hero, g)
  avatar.root.scale.multiplyScalar(0.44)
  const p = setOut(g)
  avatar.root.position.set(p.x, 0.12, p.z + 0.34)
  avatar.root.rotation.y = Math.PI + 0.4
  scene.add(avatar.root)
  const beacon = new T.Mesh(new T.OctahedronGeometry(0.125), new T.MeshBasicMaterial({ color: 0xffeb77 }))
  scene.add(beacon)
  const motes = new T.InstancedMesh(
    new T.OctahedronGeometry(0.022),
    new T.MeshBasicMaterial({ color: under ? '#ff80c2' : '#fff4a9' }),
    96,
  )
  motes.frustumCulled = false
  scene.add(motes)
  const fireflies = Array.from({ length: 96 }, () => [detail() * 12 - 6, detail() * 10 - 5, detail() * 5])
  const focus = new T.Vector3()
  return {
    render(renderer, dt, t) {
      const aspect = renderer.domElement.width / renderer.domElement.height
      const span = Math.max(3.7, 2.95 / aspect)
      cam.left = -span * aspect
      cam.right = -cam.left
      cam.top = span
      cam.bottom = -span
      cam.updateProjectionMatrix()
      focus.set(p.x, 0.11, p.z + 0.38)
      const moving = focus.distanceTo(avatar.root.position) > 0.16
      avatar.root.position.lerp(focus, t ? 1 - Math.exp(-15 * dt) : 1)
      if (p.dir != null) {
        const yaw = (-p.dir * Math.PI) / 2
        const diff = yaw - avatar.root.rotation.y
        avatar.root.rotation.y +=
          Math.atan2(Math.sin(diff), Math.cos(diff)) * (t ? 1 - Math.exp(-18 * dt) : 1)
      }
      avatar.pose(t, moving ? Math.sin(t * 18) : 0)
      const { x, z } = avatar.root.position
      for (const [j, [xx, zz, phase]] of fireflies.entries()) {
        const theta = phase * 7 + t * 1.3
        obj.position.set(
          xx + Math.round((x - xx) / 12) * 12 + Math.sin(theta) * 0.25,
          0.55 + phase * 0.2 + 0.34 * Math.cos(theta),
          zz + Math.round((z - zz) / 10) * 10 + Math.cos(theta) * 0.16,
        )
        obj.scale.setScalar(0.22 + Math.abs(Math.sin(theta)) * 0.89)
        obj.updateMatrix()
        motes.setMatrixAt(j, obj.matrix)
      }
      motes.instanceMatrix.needsUpdate = true
      cam.position.set(x + 2.6, 12.7, z + 10.4)
      cam.lookAt(x, 0, z)
      beacon.position.set(x, 1.37 + 0.085 * Math.sin(t * 3), z)
      beacon.rotation.y = t
      renderer.render(scene, cam)
    },
    dispose() {
      avatar.dispose()
      for (const m of meshes) {
        m.geometry.dispose()
        m.dispose()
      }
      motes.geometry.dispose()
      motes.material.dispose()
      motes.dispose()
      mat.dispose()
      beacon.geometry.dispose()
      beacon.material.dispose()
    },
  }
}
