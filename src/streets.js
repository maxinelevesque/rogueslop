import * as T from 'three'
import { TILE } from './camera.js'
import { random } from './generate.js'
import { roads, townState } from './roads.js'
import { costume } from './residents.js'

// Batch the masonry, cobbles and foliage into a handful of instanced draws.
// The towns share the dungeon camera, party model and movement queue.
export function buildStreets(scene, plan, site, tex, g) {
  const { sky, roofs, color } = roads[site],
    dice = random(1129 + site * 123)
  const group = new T.Group(),
    oldSky = scene.background,
    oldFog = scene.fog
  scene.add(group)
  scene.fog = new T.FogExp2(sky[1], 0.029)
  const background = document.createElement('canvas')
  background.width = 512
  background.height = 256
  const c = background.getContext('2d'),
    gradient = c.createLinearGradient(0, 0, 0, 165)
  sky.forEach((v, i) => gradient.addColorStop(i / 3, v))
  c.fillStyle = gradient
  c.fillRect(0, 0, 512, 256)
  for (let i = 0; i < 215; i++) {
    c.fillStyle = i % 3 ? '#fff8ee88' : '#fff5d8'
    c.fillRect(Math.floor(dice() * 512), Math.floor(dice() * 76), i % 7 ? 1 : 2, 1)
  }
  const backdrop = new T.CanvasTexture(background)
  backdrop.colorSpace = T.SRGBColorSpace
  scene.background = backdrop
  const sun = new T.DirectionalLight('#ffddac', 2.15)
  sun.position.set(-6, 10, 5)
  group.add(sun, new T.HemisphereLight('#fff1ff', '#be8fff', 1.7))
  const stone = ['#554961', '#6d6078', '#7f6f84', '#8d8093']
  const dark = '#301c39',
    oak = '#763f39',
    wood = '#ac6342',
    gold = '#f4ad4c',
    cream = '#ffe1ab'
  const blocks = [],
    roofsAndTrees = [],
    lights = [],
    people = [],
    spinners = []
  const box = (x, y, z, w, h, d, tint, ry = 0, rz = 0) => blocks.push([x, y, z, w, h, d, tint, ry, rz])
  const cone = (x, y, z, w, h, d, tint, ry = 0) => roofsAndTrees.push([x, y, z, w, h, d, tint, ry, 0])
  function batch(parent, geo, parts) {
    const m = new T.InstancedMesh(geo, new T.MeshLambertMaterial({ flatShading: true }), parts.length)
    const obj = new T.Object3D()
    for (const [i, [x, y, z, w, h, d, tint, ry, rz]] of parts.entries()) {
      obj.position.set(x, y, z)
      obj.scale.set(w, h, d)
      obj.rotation.set(0, ry, rz)
      obj.updateMatrix()
      m.setMatrixAt(i, obj.matrix)
      m.setColorAt(i, new T.Color(tint))
    }
    parent.add(m)
    return m
  }
  function light(x, y, z, tint = '#ff9938', size = 3) {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: tex.glow,
        color: tint,
        blending: T.AdditiveBlending,
        depthWrite: false,
        opacity: 0.66,
      }),
    )
    s.scale.setScalar(size)
    s.position.set(x, y, z)
    group.add(s)
    lights.push(s)
  }

  const paving = ['#968697', '#ab9490', '#bfb9cd', '#a18498', '#766e9e'][site]
  box(0, -0.33, 0, 42, 0.52, 38, stone[0])
  for (let x = -6; x <= 6; x++)
    for (let z = -5; z <= 5; z++) {
      if (Math.abs(x) >= 3 && Math.abs(x) <= 5 && Math.abs(z) !== 2) continue
      const X = x * TILE,
        Z = z * TILE
      const path = Math.abs(x) <= 1 || Math.abs(z) === 2
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) {
          const tint = new T.Color(path ? paving : stone[1]).multiplyScalar(0.74 + 0.38 * dice())
          box(X + (i - 1) * 0.933, -0.044, Z + (j - 1) * 0.933, 0.91, 0.08, 0.91, tint)
        }
      if (Math.abs(x) === 2) box(X - Math.sign(x) * 1.33, 0.006, Z, 0.08, 0.02, 2.76, gold)
      if (!x && z % 2 === 0) {
        box(X, 0.008, Z, 0.58, 0.02, 0.58, stone[0], Math.PI / 4)
        box(X, 0.022, Z, 0.38, 0.02, 0.38, gold, Math.PI / 4)
        box(X, 0.034, Z, 0.21, 0.02, 0.21, roofs[1], Math.PI / 4)
      }
    }
  // Light shining through the leaded windows of the timber houses.
  function house({ x, z, shop, inn }) {
    const X = x * TILE,
      Z = z * TILE,
      side = -Math.sign(x),
      front = X + side * 3.94
    const h = shop || inn ? 6.45 : 4.5 + 2 * dice()
    const plaster = site === 2 ? '#a9c4da' : site === 4 ? '#9885bb' : '#dfa577'
    box(X, h / 2, Z, 7.62, h, 7.72, plaster)
    box(X, 0.55, Z, 7.86, 1.1, 7.91, stone[1])
    for (const y of [1.1, 3.44, h - 0.22]) box(X, y, Z, 7.94, 0.26, 7.98, dark)
    for (const sx of [-1, 1])
      for (const line of [-3.85, -1.28, 1.28, 3.85]) {
        box(X + sx * 3.85, h / 2, Z + line, 0.25, h, 0.25, oak)
        box(X + line, h / 2, Z + sx * 3.85, 0.24, h, 0.26, oak)
      }
    for (const i of [-1, 0, 1])
      for (const j of [1.95, h - 1.35]) {
        const a = Z + i * 2.55
        if (!i && j === 1.95) continue
        box(front, j, a, 0.19, 1.7, 1.51, dark)
        box(front + side * 0.11, j, a, 0.12, 1.39, 1.22, '#ffbc55')
        box(front + side * 0.19, j, a, 0.12, 1.42, 0.11, oak)
        box(front + side * 0.19, j, a, 0.12, 0.11, 1.32, oak)
        box(front + side * 0.18, j - 0.83, a, 0.41, 0.12, 1.7, wood)
        if (!i) light(front + side * 0.24, j, a)
      }
    for (const s of [-1, 1])
      for (const d of [-2.55, 0, 2.55]) {
        box(X + d, 2.2, Z + s * 3.92, 1.45, 1.96, 0.21, dark)
        box(X + d, 2.2, Z + s * 4, 1.15, 1.72, 0.11, '#ffbb53')
        box(X + d, 2.2, Z + s * 4.1, 0.12, 1.75, 0.12, oak)
        box(X + d, 2.2, Z + s * 4.1, 1.16, 0.13, 0.12, oak)
      }
    box(front, 1.46, Z, 0.22, 2.9, 2.1, dark)
    box(front + side * 0.11, 1.37, Z, 0.16, 2.68, 1.7, oak)
    box(front + side * 0.26, 1.34, Z + 0.51, 0.14, 0.16, 0.21, gold)
    for (let j = 0; j < 10; j++) {
      const d = 8.67 - j * 0.82
      box(X, h + 0.18 + j * 0.36, Z, d, 0.4, d, roofs[j % 3 === 0 ? 0 : 1])
    }
    box(X, h + 3.88, Z, 1.44, 0.24, 1.4, gold)
    box(X + 2.38, h + 2, Z + 1.82, 0.91, 4, 0.89, stone[0])
    box(X + 2.38, h + 4, Z + 1.82, 1.14, 0.35, 1.14, stone[2])
    if (shop || inn) {
      for (let i = -5; i <= 5; i++) {
        const a = Z + 0.56 * i,
          tint = i % 2 ? cream : inn ? '#be354d' : roofs[1]
        box(front + side * 0.61, 3.31, a, 1.84, 0.15, 0.56, tint, 0, -side * 0.24)
        box(front + side * 1.48, 2.88, a, 0.14, 0.5, 0.56, tint)
      }
      for (const s of [-1, 1]) box(front + side * 1.3, 1.46, Z + s * 2.95, 0.15, 2.92, 0.15, oak)
      if (shop)
        for (const s of [-1, 1]) {
          box(front + side * 0.49, 0.48, Z + s * 2, 1.07, 0.96, 1.78, oak)
          for (const y of [0.18, 0.81]) box(front + side * 0.49, y, Z + s * 2, 1.15, 0.13, 1.85, wood)
          for (let k = 0; k < 12; k++)
            box(
              front + side * (0.29 + 0.38 * (k % 2)),
              1.07 + 0.22 * (k % 3 === 1),
              Z + s * (1.35 + 0.25 * Math.floor(k / 2)),
              0.33,
              0.31,
              0.31,
              k % 2 ? '#ec5133' : '#a4c955',
              dice(),
            )
        }
    }
  }
  plan.houses.forEach(house)
  function tree(x, z, h) {
    box(x, h * 0.27, z, h * 0.09, h * 0.54, h * 0.1, oak)
    for (let j = 0; j < 3; j++) {
      const w = h * (0.39 - 0.072 * j)
      cone(x, h * (0.56 + 0.16 * j), z, w, h * 0.61, w, roofs[j % 2], 0.79)
      cone(
        x,
        h * (0.66 + 0.16 * j),
        z,
        w * 0.74,
        h * 0.47,
        w * 0.74,
        site === 2 ? '#d6edfa' : roofs[2],
        0.79,
      )
    }
  }
  for (const { x, z } of plan.gardens) {
    const X = x * TILE,
      Z = z * TILE
    box(X, 0.31, Z, 2.42, 0.62, 2.42, stone[0])
    box(X, 0.63, Z, 2.57, 0.18, 2.57, stone[2])
    box(X, 0.76, Z, 2.19, 0.23, 2.19, roofs[0])
    tree(X, Z, 4.95)
    for (let i = 0; i < 26; i++) {
      const a = dice() * 6.28,
        b = 0.6 + dice() * 0.53
      box(
        X + b * Math.cos(a),
        0.92 + dice() * 0.23,
        Z + b * Math.sin(a),
        0.21,
        0.22,
        0.22,
        i % 2 ? color : '#ffbc51',
        a,
      )
    }
  }
  for (const sign of [-1, 1]) {
    for (let i = -6; i <= 6; i++) {
      if (i) {
        box(i * TILE, 1.1, sign * 15.72, 2.78, 2.2, 0.88, stone[0])
        box(i * TILE, 2.24, sign * 15.72, 2.82, 0.32, 1.12, stone[2])
        box(i * TILE, 2.67, sign * 15.72, 1.12, 0.56, 0.94, stone[1])
        tree(i * TILE, sign * (18 + 3 * dice()), 4 + dice() * 6)
      }
      box(sign * 18.57, 0.77, i * TILE, 0.62, 1.54, 2.81, stone[1])
      tree(sign * (21 + dice() * 2), i * TILE, 5 + dice() * 7)
    }
    // North leads underground. The south arch carries a sun crest.
    const z = sign * 15.32,
      accent = sign < 0 ? color : gold
    for (const side of [-1, 1]) {
      const x = side * 2.43
      box(x, 2.62, z, 1.42, 5.24, 1.93, stone[0])
      for (let j = 0; j <= 6; j++)
        box(x, j * 0.84 + 0.2, z, j % 3 ? 1.47 : 1.78, 0.32, 2, j === 6 ? gold : stone[2])
      cone(x, 6.4, z, 1.65, 2.64, 1.65, roofs[1], 0.78)
      box(x, 3.38, z - sign * 1.05, 0.84, 2.43, 0.13, roofs[1])
      box(x, 3.4, z - sign * 1.14, 0.45, 0.45, 0.1, gold, 0, 0.785)
      light(x, 4.99, z - sign, accent)
    }
    box(0, 4.71, z, 4.97, 1.12, 1.5, stone[1])
    for (let j = -4; j <= 4; j++)
      box(
        j * 0.49,
        4.38 - 0.062 * j * j,
        z - sign * 0.56,
        0.55,
        0.8,
        0.65,
        j === 0 ? gold : stone[2],
        0,
        -j * 0.14,
      )
    box(0, 2.2, z, 4.3, 4.4, 0.32, dark)
    const seal = new T.Mesh(
      new T.PlaneGeometry(3.66, 3.66),
      new T.MeshBasicMaterial({
        map: tex.seal,
        color: accent,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
      }),
    )
    seal.position.set(0, 2.1, z - sign * 0.21)
    group.add(seal)
    spinners.push(seal)
    light(0, 1.7, z - sign * 0.42, accent, 6)
  }
  for (let i = 0; i < 35; i++) {
    const angle = (i * 6.283) / 35,
      h = 9 + dice() * 16
    cone(Math.sin(angle) * 32, h * 0.25, Math.cos(angle) * 32, 8, h, 9, i % 2 ? roofs[0] : sky[1], angle)
  }
  // A silhouette above the north gate matches each town's distant skyline.
  const tower = (x, h, paint) => {
    box(x, h / 2, -22, 3.42, h, 3.42, paint)
    for (let y = 3; y < h; y += 3) {
      box(x, y, -22, 3.76, 0.27, 3.72, roofs[0])
      box(x, y - 1.25, -20.2, 0.54, 1.37, 0.1, gold)
    }
  }
  if (site === 0) {
    tower(0, 10.4, stone[1])
    box(0, 9.23, -20.1, 2.44, 2.44, 0.21, dark, 0, 0.785)
    box(0, 9.23, -19.94, 1.98, 1.98, 0.22, cream)
    box(0.27, 9.25, -19.79, 0.65, 0.16, 0.1, dark)
    box(0, 9.56, -19.79, 0.16, 0.76, 0.1, dark)
    cone(0, 12.7, -22, 3.39, 5.5, 3.39, roofs[1], 0.78)
    box(0, 15.65, -22, 0.37, 0.92, 0.37, gold)
  } else if (site === 1) {
    for (const x of [-4, 0, 4]) {
      const h = x === 0 ? 11 : 14
      tower(x, h, oak)
      box(x, h, -22, 4.22, 0.73, 4.23, stone[0])
      cone(x, h + 1.33, -22, 1.73, 4.44, 1.7, '#ff7630')
      light(x, h + 1, -21, '#ff5c00', 11)
    }
  } else if (site === 2) {
    tower(0, 10, cream)
    for (const y of [5, 8]) box(0, y, -22, 3.6, 1.3, 3.6, roofs[1])
    box(0, 11.8, -22, 2.43, 3.69, 2.43, '#fff5b2')
    cone(0, 14.4, -22, 3.3, 2.8, 3.3, roofs[1])
    light(0, 11.77, -20.27, '#ffef95', 12)
  } else if (site === 3) {
    for (const x of [-3, 3]) {
      tower(x, 11, stone[0])
      cone(x, 14, -22, 2.56, 7, 2.56, roofs[1])
    }
    const window = new T.Mesh(
      new T.PlaneGeometry(5.4, 6.2),
      new T.MeshBasicMaterial({ map: tex.glass, transparent: true }),
    )
    window.position.set(0, 9, -19.97)
    group.add(window)
    light(0, 9, -19.7, color, 8)
  } else {
    for (let j = 0; j < 32; j++) {
      const a = (j * Math.PI) / 16
      box(
        4.41 * Math.cos(a),
        11 + 4.41 * Math.sin(a),
        -22,
        0.89,
        0.22,
        0.34,
        j % 2 ? gold : cream,
        0,
        a + Math.PI / 2,
      )
    }
    const eclipse = new T.Mesh(
      new T.SphereGeometry(2.8, 24, 16),
      new T.MeshBasicMaterial({ color: '#110525', fog: false }),
    )
    eclipse.position.set(0, 11, -22)
    group.add(eclipse)
    light(0, 11, -23, color, 17)
  }
  // Lanterns and strings of pennants over the market.
  for (const z of [-7.2, 5.6]) {
    for (let i = -12; i <= 12; i++) {
      const x = i * 0.63,
        y = 4.93 + x * x * 0.022
      box(x, y, z, 0.68, 0.046, 0.053, dark, 0, x * 0.044)
      if (i % 2) {
        for (let j = 0; j < 4; j++)
          box(x, y - 0.11 - j * 0.18, z, 0.63 - j * 0.15, 0.2, 0.057, Math.abs(i) % 4 === 1 ? gold : color)
      } else if (!(i % 4)) {
        box(x, y - 0.36, z, 0.32, 0.52, 0.32, '#ffcc67')
        box(x, y - 0.67, z, 0.38, 0.09, 0.38, oak)
        light(x, y - 0.37, z)
      }
    }
  }
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const a = x * 4.55,
        b = z * 10.54
      box(a, 1.41, b, 0.16, 2.82, 0.16, dark)
      box(a, 2.84, b, 0.61, 0.18, 0.61, gold)
      box(a, 3.3, b, 0.53, 0.84, 0.53, '#ffe190')
      cone(a, 4, b, 0.77, 0.69, 0.77, roofs[0])
      light(a, 3.31, b, '#ff9135', 4.5)
    }
  // The square keeps its festival lanterns after a homecoming. Choosing
  // the public project adds embroidered pennants above the stalls.
  const life = townState(g)
  if (life.secured || life.choice === 'town')
    for (const side of [-1, 1]) {
      for (const z of [-7.4, 6.4]) {
        const x = side * 7.15
        box(x, 2.3, z, 0.14, 4.6, 0.14, gold)
        if (life.choice === 'town') {
          box(x + side * 0.8, 3.71, z, 1.52, 1.29, 0.11, color)
          box(x + side * 0.8, 3.71, z, 0.54, 0.54, 0.17, cream, 0, 0.785)
          box(x + side * 0.8, 3.12, z, 1.56, 0.13, 0.2, gold)
        }
        if (life.secured) {
          for (let j = 0; j < 4; j++) {
            const y = 5.6 - 0.17 * j
            box(x - side * j * 1.86, y, z, 0.61, 0.78, 0.61, j % 2 ? color : '#ffcd61', 0.6)
            box(x - side * j * 1.86, y + 0.4, z, 0.59, 0.14, 0.59, oak, 0.6)
            light(x - side * j * 1.86, y, z, '#ffae48', 2.65)
            box(x - side * (j + 0.5) * 1.86, y + 0.53, z, 1.9, 0.06, 0.07, oak, 0, 0.09 * side)
          }
        }
      }
    }
  batch(group, new T.BoxGeometry(), blocks)
  batch(group, new T.ConeGeometry(1, 1, 5), roofsAndTrees)
  for (let i = 0; i < 3; i++) {
    const { x, z } = plan.stops[i]
    const { body, head, height, build } = costume(roads[site].folk[i])
    const root = new T.Group()
    root.position.set(x * TILE, 0, z * TILE)
    root.scale.set(0.065 * build, 0.065 * height, 0.065 * build)
    group.add(root)
    batch(root, new T.BoxGeometry(), body)
    const face = batch(root, new T.BoxGeometry(), head)
    face.position.y = 26
    people.push({ root, face })
    const shadow = new T.Mesh(
      new T.PlaneGeometry(1.98, 1.44),
      new T.MeshBasicMaterial({ map: tex.shadow, transparent: true, color: dark, depthWrite: false }),
    )
    shadow.rotation.x = -Math.PI / 2
    shadow.position.set(x * TILE, 0.044, z * TILE)
    group.add(shadow)
  }
  return {
    update(t, hero) {
      for (const [i, { root, face }] of people.entries()) {
        root.rotation.y = Math.atan2(hero.x - root.position.x, hero.z - root.position.z)
        face.position.y = 26 + 0.16 * Math.sin(t * 2 + i)
        face.rotation.y = 0.08 * Math.sin(t * 1.4 + i)
        face.rotation.z = 0.035 * Math.sin(t * 1.8 + i * 2)
      }
      for (const [i, s] of spinners.entries()) s.rotation.z = t * (i ? -0.32 : 0.18)
      for (const [i, s] of lights.entries()) s.material.opacity = 0.65 + 0.08 * Math.sin(3 * t + i)
    },
    pick(ray) {
      const hit = ray.intersectObjects(
        people.map((p) => p.root),
        true,
      )[0]
      return hit ? people.findIndex((p) => p.root === hit.object.parent) : -1
    },
    dispose() {
      group.removeFromParent()
      group.traverse((o) => {
        if (o.isInstancedMesh) o.dispose()
        if (!o.isSprite) o.geometry?.dispose()
        o.material?.dispose()
      })
      backdrop.dispose()
      scene.background = oldSky
      scene.fog = oldFog
    },
  }
}
