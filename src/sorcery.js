import * as T from 'three'

const tau = Math.PI * 2
const rand = Math.random
const up = new T.Vector3(0, 1, 0)
const additive = { transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }
const vec = (...v) => new T.Vector3(...v)
const at = (p, x, y, z) => p.clone().add(vec(x, y, z))

// Every effect lives in world space. Geometry shared by repeated casts is
// retained, while the lightning paths and their materials die with the cast.
export function sorcery(scene, tex) {
  const live = []
  const disk = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const spike = new T.OctahedronGeometry(1)
  const ring = new T.RingGeometry(0.965, 1, 64).rotateX(-Math.PI / 2)
  const arc = new T.RingGeometry(0.77, 1, 36, 1, 0, Math.PI * 1.15)
  const shared = new Set([disk, spike, ring, arc])
  function add(object, origin, duration, motion) {
    object.position.copy(origin)
    scene.add(object)
    const item = { object, duration, motion, age: 0 }
    motion(object, 0)
    live.push(item)
  }
  function mesh(geo, color, origin, duration, animate, map = null) {
    const material = new T.MeshBasicMaterial({ ...additive, map, color })
    add(new T.Mesh(geo, material), origin, duration, animate)
  }
  function flash(at, color, size, life = 0.38) {
    const obj = new T.Sprite(new T.SpriteMaterial({ map: tex.glow, color, ...additive }))
    add(obj, at, life, (o, k) => {
      o.material.opacity = (1 - k) * 1.45
      o.scale.setScalar(size * (0.42 + Math.sin(k * Math.PI) * 0.69))
    })
  }
  function pulse(center, tint, radius, life = 0.61) {
    mesh(ring, tint, center, life, (o, k) => {
      o.scale.setScalar(0.3 + radius * (1 - (1 - k) ** 2))
      o.material.opacity = (1 - k) ** 0.78
      o.position.y = center.y + Math.sin(k * Math.PI) * 0.16
    })
    mesh(
      disk,
      tint,
      center,
      life,
      (o, k) => {
        o.rotation.y = k * 1.5
        o.scale.setScalar(radius * (1 + k * 0.83))
        o.material.opacity = 0.87 * (1 - k)
      },
      tex.seal,
    )
  }
  function lightning(start, end) {
    const axis = end.clone().sub(start)
    const side = axis.clone().cross(up).normalize()
    // A white core and two erratic violet filaments share both endpoints.
    for (let j = 0; j < 3; j++) {
      const points = []
      for (let i = 0; i <= 14; i++) {
        const k = i / 14,
          d = Math.sin(k * Math.PI) * (j === 0 ? 0.21 : 0.64)
        points.push(
          start
            .clone()
            .lerp(end, k)
            .addScaledVector(side, (2 * rand() - 1) * d)
            .addScaledVector(up, d * (rand() + 0.13)),
        )
      }
      const path = new T.CatmullRomCurve3(points)
      const tube = new T.TubeGeometry(path, 28, j === 0 ? 0.067 : 0.033, 4, false)
      mesh(tube, [0xffddff, 0xb228ff, 0x886bff][j], vec(), 0.42, (o, k) => {
        o.geometry.setDrawRange(0, Math.ceil(Math.min(1, k * 5 + 0.1) * 28) * 24)
        o.material.opacity = 1 - k * k
      })
    }
    flash(start, 0xb547ff, 2.9)
    flash(end, 0xcc59ff, 4.4)
    for (let i = 0; i < 2; i++) {
      const sprite = new T.Sprite(
        new T.SpriteMaterial({ color: i ? 0xf08cff : 0xffeeff, map: tex.glow, ...additive }),
      )
      add(sprite, start, 0.29, (o, k) => {
        o.position.lerpVectors(start, end, Math.min(k * 1.65, 1))
        o.scale.setScalar((i ? 2.4 : 0.8) * (1 - k))
      })
    }
  }
  function crown(center, tint, n, radius, life) {
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n,
        x = Math.cos(a),
        z = Math.sin(a),
        h = 0.5 + rand() * 0.95
      const start = at(center, x * radius, 0.12, z * radius)
      mesh(spike, i % 3 ? tint : 0xffffff, start, life + rand() * 0.19, (o, k) => {
        const s = Math.sin(k * Math.PI) ** 0.7
        o.rotation.set(z * 0.41, a, x * -0.41)
        o.scale.set(0.16 * s, h * s, 0.17 * s)
        o.position.y = start.y + h * s * 0.58
        o.material.opacity = 0.84 * (1 - k ** 3)
      })
    }
  }
  function spiral(center, tint, gold) {
    for (let i = 0; i < 16; i++) {
      const a = (i * tau) / 16
      const m = new T.SpriteMaterial({
        color: tint,
        map: gold ? tex.coin : tex.glow,
        transparent: true,
        depthWrite: false,
      })
      const sprite = new T.Sprite(m)
      add(sprite, center, 0.74 + rand() * 0.28, (o, k) => {
        const r = (gold ? 2.72 : 1.27) * (0.34 + k)
        o.position.set(
          center.x + r * Math.cos(a + k * 4),
          center.y + 0.21 + k * (gold ? 5 : 2.8),
          center.z + r * Math.sin(a + k * 4),
        )
        o.scale.setScalar((gold ? 0.41 : 0.8) * Math.sin(k * Math.PI))
        m.rotation = a + k * 8
      })
    }
  }
  function cast(kind, center, targets, yaw, rank = 0) {
    if (kind === 'shards') {
      for (let i = 0; i < 12; i++) {
        const a = i * 2.4,
          r = 0.5 + rand() * 1.56
        mesh(spike, i % 2 ? 0xffb630 : 0xff6d4a, center, 0.72, (o, k) => {
          o.position.set(
            center.x + Math.cos(a) * r * k,
            0.12 + 6 * k * (1 - k),
            center.z + Math.sin(a) * r * k,
          )
          o.rotation.set(a + k * 6, a, k * 4)
          o.scale.setScalar(0.18 * (1 - k))
          o.material.opacity = 1 - k
        })
      }
    }
    if (['cast', 'frost', 'goldstorm', 'phase'].includes(kind)) {
      for (let i = 0; i < 2 + Math.floor(rank / 35); i++) {
        mesh(
          disk,
          i % 2 ? 0xffc258 : 0x72eaff,
          center,
          0.7,
          (o, k) => {
            o.rotation.y = (i % 2 ? -1 : 1) * k * 3
            o.position.y = 0.08 + i * 0.21 + k * 0.34
            o.scale.setScalar((3.7 + i) * Math.sin(k * 2.9))
            o.material.opacity = 0.56 * (1 - k)
          },
          tex.seal,
        )
      }
    }
    const ground = at(center, 0, 0.077, 0)
    const hand = at(center, -0.61 * Math.cos(yaw), 1.15, 0.61 * Math.sin(yaw))
    if (kind === 'cast' && targets.length) lightning(hand, targets[0])
    if (kind === 'swing' && targets.length) {
      const target = targets[0]
      flash(target, 0x2adeff, 2.2, 0.28)
      for (let i = 0; i < 2; i++) {
        mesh(arc, i ? 0x38caff : 0xd4fcff, target, 0.32, (o, k) => {
          o.rotation.set(-0.63, yaw + 0.3, k * 2.4 - i * 0.26, 'YXZ')
          o.scale.setScalar((i ? 1.24 : 1.08) * (0.13 + Math.sin(k * Math.PI * 0.74)))
          o.material.opacity = (1 - k) * 0.95
        })
      }
    }
    if (kind === 'frost') {
      pulse(ground, 0x29dfff, 9.8, 0.86)
      crown(ground, 0x29caff, 17, 1.76, 0.68)
      for (const p of targets) {
        flash(p, 0x50ddff, 3.66)
        crown(vec(p.x, 0.05, p.z), 0x37dfff, 6, 0.79, 0.57)
      }
    }
    if (kind === 'bomb') {
      pulse(ground, 0xff461a, 9.8)
      for (const p of targets) {
        flash(p, 0xff8826, 5)
        crown(vec(p.x, 0.05, p.z), 0xff5319, 8, 0.83, 0.49)
      }
    }
    if (kind === 'aegis' || kind === 'ether') {
      const tint = kind === 'aegis' ? 0x74ffc9 : 0x68aaff
      pulse(ground, tint, 2.2)
      spiral(ground, tint, false)
      if (kind === 'aegis') crown(ground, tint, 12, 1.35, 0.68)
    }
    if (kind === 'goldstorm') {
      pulse(ground, 0xff9e0e, 13, 0.9)
      spiral(ground, 0xffeaab, true)
      for (const target of targets) {
        flash(target, 0xffc328, 5, 0.73)
        mesh(spike, 0xffad1a, target, 0.65, (o, k) => {
          o.position.y = 3.4
          o.scale.set(0.59 * (1 - k), 6, 0.59 * (1 - k))
          o.material.opacity = 1 - k
        })
      }
    }
    if (['heal', 'loot', 'descend'].includes(kind)) {
      const tint = { heal: 0x3cff91, loot: 0xffba2d, descend: 0xc73aff }[kind]
      pulse(ground, tint, kind === 'descend' ? 6.5 : 1.8)
      spiral(ground, tint, false)
      flash(at(center, 0, 1, 0), tint, 3, 0.52)
    }
  }
  function update(dt) {
    for (let i = live.length - 1; i >= 0; i--) {
      const fx = live[i]
      fx.age += dt
      if (fx.age < fx.duration) {
        fx.motion(fx.object, fx.age / fx.duration)
        continue
      }
      const o = fx.object
      o.removeFromParent()
      if (!o.isSprite && !shared.has(o.geometry)) o.geometry.dispose()
      o.material.dispose()
      live.splice(i, 1)
    }
  }
  return { cast, update, clear: () => update(Infinity) }
}
