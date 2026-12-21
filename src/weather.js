import * as T from 'three'
import { random } from './generate.js'
import { clock } from './sky.js'
import { roads } from './roads.js'

export function townSky(g, group, scene) {
  const site = g.road.site,
    sky = roads[site].sky
  const background = document.createElement('canvas')
  background.width = 512
  background.height = 256
  const ctx = background.getContext('2d')
  const backdrop = new T.CanvasTexture(background)
  backdrop.colorSpace = T.SRGBColorSpace
  scene.background = backdrop
  const sun = new T.DirectionalLight('#ffddac', 2.15)
  const skyLight = new T.HemisphereLight('#fff1ff', '#be8fff', 1.7)
  group.add(sun, skyLight)
  const palettes = [
    sky,
    ['#090725', '#1d1246', sky[1], '#956eac'],
    [sky[0], sky[1], '#ff9d81', '#ffe398'],
    ['#2e4398', '#578fc9', '#98d7fa', '#fff1c6'],
  ]
  let last
  function repaint(hour) {
    last = hour
    const colors = palettes[hour]
    const gradient = ctx.createLinearGradient(0, 0, 0, 165)
    colors.forEach((v, i) => gradient.addColorStop(i / 3, v))
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 512, 256)
    const dice = random(g.seed + site * 337)
    if (hour < 2)
      for (let i = 0; i < 215; i++) {
        ctx.fillStyle = i % 3 ? '#fff8ee88' : '#fff5d8'
        ctx.fillRect(Math.floor(dice() * 512), Math.floor(dice() * 82), i % 7 ? 1 : 2, 1)
      }
    const x = [400, 320, 118, 196][hour],
      y = [81, 45, 76, 36][hour]
    const light = ctx.createRadialGradient(x, y, 4, x, y, 57)
    light.addColorStop(0, hour === 1 ? '#abd3ffaa' : '#ffe791ab')
    light.addColorStop(1, '#edd1ff00')
    ctx.fillStyle = light
    ctx.fillRect(x - 60, y - 60, 120, 120)
    for (let j = -12; j <= 12; j++) {
      const w = Math.floor(Math.sqrt(144 - j * j))
      ctx.fillStyle = hour === 1 ? '#cae9ff' : j > 4 ? '#ffd084' : '#fff5c6'
      ctx.fillRect(x - w, y + j, w * 2 + 1, 1)
    }
    for (let i = 0; i < 16; i++) {
      const x = dice() * 512,
        y = 35 + dice() * 65
      ctx.fillStyle = hour === 1 ? '#31234d80' : '#ffd9eb42'
      for (let j = 0; j < 6; j++)
        ctx.fillRect(
          Math.floor(x + dice() * 40),
          Math.floor(y - dice() * 9),
          16 + dice() * 25,
          2 + dice() * 5,
        )
    }
    scene.fog.color.set(colors[1])
    backdrop.needsUpdate = true
    sun.position.set([6, 2, -6, -2][hour], 10, 5)
    sun.color.set(['#ffd6a1', '#90bfff', '#ffb991', '#fff6e1'][hour])
    sun.intensity = [2.15, 1.15, 2.2, 2.45][hour]
    skyLight.intensity = [1.7, 1.14, 1.61, 1.9][hour]
  }
  repaint(clock(g))
  // One instanced draw for the entire weather layer. Use the same phase at
  // reduced motion, and leave the sky visible when particles are off.
  const count = site === 2 ? 380 : 226
  const motes = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      color: ['#f7ff86', '#ffb453', '#d5f8ff', '#ff91bb', '#dcc1ff'][site],
      transparent: true,
      opacity: site === 4 ? 0.65 : 0.86,
      depthWrite: false,
      side: T.DoubleSide,
      blending: site === 3 ? T.NormalBlending : T.AdditiveBlending,
    }),
    count,
  )
  const dice = random(g.seed + site * 199)
  const seeds = Array.from({ length: count }, () => [dice(), dice(), dice()])
  const obj = new T.Object3D()
  motes.frustumCulled = false
  group.add(motes)
  return {
    backdrop,
    update(t) {
      const hour = clock(g)
      if (hour !== last) repaint(hour)
      motes.visible = t > 0
      if (!t) return
      const speed = [0.022, 0.13, 0.086, 0.11, 0.32][site]
      for (let i = 0; i < count; i++) {
        const [a, b, c] = seeds[i]
        const phase = (a + t * speed * (0.65 + c * 0.6)) % 1
        const y =
          site === 0
            ? 1.5 + 1.26 * Math.sin(a * 12 + t * 0.72) + c
            : site === 1
              ? phase * 10
              : (1 - phase) * 10
        const drift = Math.sin(i + t * (0.56 + b)) * (site === 3 ? 1.67 : 0.55)
        obj.position.set(
          (b - 0.5) * 36 + drift + (site === 4 ? phase * 3 : 0),
          y,
          (c - 0.5) * 31 + Math.cos(a * 15 + t * 0.6),
        )
        const size = (0.056 + a * 0.077) * (site === 0 ? 0.5 + Math.abs(Math.sin(i + t)) * 0.5 : 1)
        obj.scale.set(size * 0.82, site === 4 ? 0.4 : site === 3 ? size * 1.65 : size, 1)
        obj.rotation.set(
          site === 3 ? t + b * 6 : 0,
          site === 3 ? i + t * 0.8 : c * 5,
          site === 4 ? 0.32 : t * 0.56 + i,
        )
        obj.updateMatrix()
        motes.setMatrixAt(i, obj.matrix)
      }
      motes.instanceMatrix.needsUpdate = true
    },
  }
}
