import { buildStreets } from './streets.js'
import { allClasses as classes } from './saves.js'
import { roads } from './roads.js'
import { labels, obscured, visionRange } from './survival.js'
import { findIcon } from './catalog.js'
import { looks } from './creatures.js'
import { paintIcon } from './item-art.js'
import { stainedGlass, shaft, border, cobweb } from './ornaments.js'
import { sorcery } from './sorcery.js'
import { atlas3d } from './atlas3d.js'
import { followers } from './followers.js'
import { polishedStone } from './reflections.js'
import { glory } from './marvels.js'
import { heroModel } from './hero.js'
import { roomTextures } from './rooms.js'
import * as T from 'three'
import { spriteURL } from './assets.js'
import { canvasMap, fireFrames, halo, seal, standard } from './art.js'
import { buildDungeon } from './dungeon.js'
import { TILE, movement, followCamera } from './camera.js'
import { clear, distance, nameOf, monsters } from './game.js'

async function textures() {
  const loader = new T.TextureLoader()
  const names = [
    'floor',
    'stone',
    ...Object.keys(looks),
    ...new Set(classes.map((c) => c.icon)),
    'candles',
    'bones',
    'crystal',
    'chest',
    'potion',
    'key',
    'coin',
    'sword',
    'scroll',
    'frost',
  ]
  const shadow = canvasMap(96, 96, (c) => {
    const grad = c.createRadialGradient(48, 48, 0, 48, 48, 48)
    grad.addColorStop(0, '#fff')
    grad.addColorStop(0.54, '#ffffffed')
    grad.addColorStop(1, '#fff0')
    c.fillStyle = grad
    c.fillRect(0, 0, 96, 96)
  })
  const t = {
    ...roomTextures(),
    ration: canvasMap(16, 16, (c) => paintIcon(c, 'ration', '#ed923b', '#9d472b')),
    coffer: canvasMap(16, 16, (c) => paintIcon(c, 'coffer', '#ef8fff', '#6528ac')),
    glass: stainedGlass(),
    rays: shaft(),
    border: border(),
    web: cobweb(),
    shadow,
    glow: halo(),
    seal: seal(),
    banner: standard(),
    fire: fireFrames(),
  }
  for (const name of ['weapon', 'armor', 'boots', 'ring', 'helm', 'amulet', 'quiver'])
    t['item-' + name] = canvasMap(16, 16, (c) => paintIcon(c, name, '#ffc155', '#92264c'))
  roads.forEach(
    (site, i) =>
      (t['relic' + i] = canvasMap(16, 16, (c) => paintIcon(c, 'amulet', site.color, site.shade))),
  )
  t.errand = canvasMap(16, 16, (c) => paintIcon(c, 'folio', '#9ff9ff', '#27668b'))
  t.band = t['item-ring']
  t.quiver = t['item-quiver']
  t.cache = t.coffer
  for (const [label, [, color, shade]] of Object.entries(labels)) {
    t[label] = canvasMap(16, 16, (c) => paintIcon(c, findIcon(label), color, shade))
  }
  t.blueFire = t.fire.map((frame) =>
    canvasMap(30, 52, (c) => {
      c.filter = 'hue-rotate(175deg)'
      c.drawImage(frame.image, 0, 0)
    }),
  )
  await Promise.all(
    names.map(async (name) => {
      const map = await loader.loadAsync(spriteURL(name))
      map.magFilter = T.NearestFilter
      if (name === 'floor' || name === 'stone') {
        map.wrapS = map.wrapT = T.RepeatWrapping
        map.anisotropy = 4
      } else map.colorSpace = T.SRGBColorSpace
      t[name] = map
    }),
  )
  return t
}
const pi = Math.PI
const species = Object.keys(monsters)
const dustColors = [
  [0.37, 0.94, 0.68],
  [1, 0.38, 0.09],
  [0.41, 0.87, 1],
  [1, 0.25, 0.52],
  [0.72, 0.53, 1],
]
const lerp = T.MathUtils.lerp
const vec = () => new T.Vector3()
const ndc = (v) => ({ x: (v.x * 0.5 + 0.5) * innerWidth, y: (0.5 - v.y * 0.5) * innerHeight })

export async function createView(canvas, g, settings) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: 'high-performance',
  })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(63, 1, 0.035, 55)
  scene.background = new T.Color(0x10081f)
  scene.fog = new T.FogExp2(0x230e40, 0.036)
  const tex = await textures()
  const magic = sorcery(scene, tex)
  const polish = polishedStone(renderer)
  let impactTime = 0,
    ride = 0
  let mode = 'home',
    stage,
    player,
    spinTo = 0,
    swing = 0,
    spell = 0,
    travel,
    chase
  const pivot = vec(),
    showroom = new T.Scene()
  const showcase = new T.PerspectiveCamera(35, 1, 0.1, 18)
  const sealMat = new T.MeshBasicMaterial({
    map: tex.seal,
    color: 0xce74ff,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const base = new T.Mesh(new T.PlaneGeometry(3.65, 3.65), sealMat)
  base.rotation.x = -pi / 2
  showroom.add(base)
  const shade = new T.Mesh(
    new T.PlaneGeometry(2.22, 1.38),
    new T.MeshBasicMaterial({ map: tex.shadow, color: 0x050012, transparent: true, depthWrite: false }),
  )
  shade.rotation.x = -pi / 2
  shade.position.y = 0.043
  let party
  function stop() {
    party?.dispose()
    party = null
    mode = 'home'
    magic.clear()
    hall?.dispose()
    particles.visible = false
    hall = null
    player?.dispose()
    player = null
    shade.removeFromParent()
    characters.forEach(disposeCharacter)
    characters = []
    for (const b of bursts) {
      scene.remove(b)
      b.material.dispose()
    }
    bursts.length = 0
    document.querySelector('#labels').replaceChildren()
    canvas.style.cursor = 'default'
  }
  function preview(hero, container) {
    const starting = mode !== 'create'
    if (starting) stop()
    const angle = starting ? Math.PI + 0.32 : player.root.rotation.y
    if (starting) spinTo = angle
    player?.dispose()
    player = heroModel(hero)
    mode = 'create'
    stage = container
    stage.append(canvas)
    shade.visible = true
    showroom.add(player.root, shade)
    player.root.rotation.y = angle
    resize()
    startFrames()
  }
  let frames = 0,
    slow = 0,
    quality = 1
  let hall,
    characters = [],
    knock = 0,
    time = 0,
    last = 0,
    focus = null
  const motion = () => settings.motion
  const bits = new T.BufferGeometry()
  const count = 2200
  const pos = new T.BufferAttribute(new Float32Array(count * 3), 3)
  const col = new T.BufferAttribute(new Float32Array(count * 3), 3)
  bits.setAttribute('position', pos)
  bits.setAttribute('color', col)
  const particles = new T.Points(
    bits,
    new T.PointsMaterial({
      vertexColors: true,
      size: 0.039,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  particles.frustumCulled = false
  scene.add(particles)
  const seeds = Array.from({ length: count }, () => [Math.random(), Math.random(), Math.random()])
  const bursts = []
  function dust(t) {
    const palette = dustColors[g.road?.site ?? 0]
    particles.visible = motion()
    const total = quality < 1 || !settings.splendor ? 370 : count
    bits.setDrawRange(0, total)
    for (let i = 0; i < total; i++) {
      const [a, b, c] = seeds[i],
        p = hall.burn[i % hall.burn.length]
      const phase = (c + t * (a * 0.34 + 0.27)) % 1
      if (i < 190) {
        pos.setXYZ(
          i,
          p.x + (a - 0.5) * 0.48 + Math.sin(t * 2 + b * 25) * phase * 0.24,
          p.y + phase * 1.54,
          p.z + (b - 0.5) * 0.37,
        )
        const f = 1 - phase
        col.setXYZ(i, p.cold ? 0.1 : f, p.cold ? f : 0.4 * f, p.cold ? 1 : 0.022)
      } else {
        pos.setXYZ(
          i,
          Math.round(pivot.x / 24 - a + 0.5) * 24 + (a - 0.5) * 24 + Math.cos(t * 0.55 + i) * 0.4,
          (c * 7 + t * (g.road?.site === 1 ? 0.83 : g.road?.site === 2 ? 2.7 : 0.14)) % 7,
          Math.round(pivot.z / 24 - b + 0.5) * 24 + (b - 0.5) * 24,
        )
        const f = 0.48 + 0.43 * Math.sin(i + t * 2.1)
        col.setXYZ(i, palette[0] * f, palette[1] * f, palette[2] * f)
      }
    }
    pos.needsUpdate = col.needsUpdate = true
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i],
        age = t - b.born
      if (age > 0.55) {
        scene.remove(b)
        b.material.dispose()
        bursts.splice(i, 1)
        continue
      }
      b.position.copy(b.origin).addScaledVector(b.velocity, age)
      b.position.y -= 3.8 * age * age
      if (b.material.map === tex.coin) b.material.rotation = age * 9
      b.material.opacity = 1 - age / 0.55
    }
  }
  function burst(point, color, shower) {
    for (let i = 0; i < 18; i++) {
      const b = new T.Sprite(
        new T.SpriteMaterial(
          shower
            ? { map: tex.coin, transparent: true }
            : { color, transparent: true, blending: T.AdditiveBlending },
        ),
      )
      b.born = time
      b.origin = point.clone()
      b.velocity = vec().set(Math.random() * 4 - 2, Math.random() * 4 - 1, Math.random() * 4 - 2)
      b.scale.setScalar(shower ? 0.23 : 0.065 + Math.random() * 0.066)
      b.position.copy(point)
      bursts.push(b)
      scene.add(b)
    }
  }
  function likeness(unit) {
    return unit.boss && !g.side ? roads[g.road?.site ?? 0].guardianArt : unit.type
  }
  function spawn(unit) {
    const map = tex[likeness(unit)]
    const model = new T.Mesh(
      new T.PlaneGeometry(1, 1).translate(0, 0.5, 0),
      new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.12, depthWrite: false }),
    )
    model.position.set(unit.x * TILE, 0, unit.z * TILE)
    const shadow = new T.Mesh(
      new T.PlaneGeometry(1.26, 0.6),
      new T.MeshBasicMaterial({
        map: tex.shadow,
        color: 0x06000e,
        transparent: true,
        depthWrite: false,
      }),
    )
    shadow.rotation.x = -pi / 2
    shadow.renderOrder = -0.5
    const tag = document.createElement('div')
    tag.className = unit.boss ? 'target boss' : unit.elite ? 'target elite' : 'target'
    tag.innerHTML = '<span></span><i><b></b></i>'
    tag.firstChild.textContent = nameOf(unit)
    document.querySelector(unit.boss ? '#location' : '#labels').append(tag)
    scene.add(model, shadow)
    return { unit, model, shadow, tag, hit: 0, attack: 0, dying: false }
  }
  function disposeCharacter(c) {
    scene.remove(c.model, c.shadow)
    c.tag.remove()
    c.model.geometry.dispose()
    c.model.material.dispose()
    c.shadow.geometry.dispose()
    c.shadow.material.dispose()
  }
  let portrait
  function dress() {
    player?.dispose()
    player = heroModel(g.hero, g)
    player.root.scale.multiplyScalar(0.88)
    scene.add(player.root)
    portrait = null
  }
  // Render the equipped figure once per pose, on the existing WebGL context.
  // The dungeon stays paused behind the dialog, including on small phones.
  function inspect(target, rotation) {
    if (portrait?.rotation !== rotation) {
      const size = 384
      const surface = new T.WebGLRenderTarget(size, size)
      surface.texture.colorSpace = T.SRGBColorSpace
      const camera = new T.PerspectiveCamera(34, 1, 0.1, 12)
      camera.position.set(0, 1.75, 4.65)
      camera.lookAt(0, 1.18, 0)
      const figure = heroModel(g.hero, g)
      figure.root.rotation.y = Math.PI + 0.32 + (rotation * Math.PI) / 2
      figure.pose(0)
      showroom.add(figure.root)
      const image = new ImageData(size, size)
      renderer.setRenderTarget(surface)
      renderer.render(showroom, camera)
      renderer.readRenderTargetPixels(surface, 0, 0, size, size, new Uint8Array(image.data.buffer))
      renderer.setRenderTarget(null)
      surface.dispose()
      figure.dispose()
      portrait = { image, rotation }
    }
    target.getContext('2d').putImageData(portrait.image, 0, 0)
  }
  let plan, sightlines
  function explore() {
    stop()
    document.querySelector('#game').prepend(canvas)
    mode = 'atlas'
    hall = atlas3d(g)
    resize()
    startFrames()
  }
  function village(layout, p) {
    stop()
    plan = layout
    document.querySelector('#game').prepend(canvas)
    mode = 'town'
    dress()
    scene.add(shade)
    party = followers(scene, g, true)
    hall = buildStreets(scene, plan, g.road.site, tex, g)
    travel = movement(p)
    sightlines = { tiles: { ...plan.tiles } }
    for (const gate of plan.stops.slice(3)) sightlines.tiles[gate.x + ',' + gate.z] = true
    const walls = { ...plan.tiles }
    for (const o of plan.stops) delete walls[o.x + ',' + o.z]
    chase = followCamera(walls, 1.05)
    camera.rotation.order = 'YXZ'
    knock = spell = swing = 0
    resize()
    startFrames()
  }
  const marker = vec()
  function signs() {
    const placed = []
    const eye = { x: pivot.x / TILE, z: pivot.z / TILE }
    const compact = innerHeight < 520
    for (const el of document.querySelectorAll('#town .streetSign')) {
      const i = Number(el.dataset.stop),
        point = plan.stops[i]
      marker.set(point.x * TILE, i < 3 ? 2.89 : 5.75, point.z * TILE)
      const distance = marker.distanceTo(camera.position)
      marker.project(camera)
      const { x, y } = ndc(marker)
      const outOfView =
        marker.z > 1 ||
        marker.z < -1 ||
        x < 42 ||
        x > innerWidth - 42 ||
        y < 86 ||
        y > innerHeight * 0.76 ||
        distance > 32 ||
        !clear(sightlines, eye, point) ||
        (Math.abs(x - innerWidth / 2) > innerWidth * 0.19 && y > innerHeight - 174)
      const crowded =
        (y < 161 && Math.abs(x - innerWidth / 2) < 140) ||
        placed.some(([a, b]) => Math.abs(a - x) < 92 && Math.abs(b - y) < 54)
      const badge =
        i === 2 &&
        crowded &&
        y > 125 &&
        !placed.some(([a, b]) => Math.abs(a - x) < 60 && Math.abs(b - y) < 46)
      el.classList.toggle('questMark', badge)
      el.hidden = outOfView || (crowded && !badge) || (!compact && y < 104)
      if (!el.hidden) {
        placed.push([x, y])
        el.style.transform =
          'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%,-100%)'
      }
    }
  }
  function floor(arriving = false) {
    stop()
    ride = arriving && motion() ? 1 : 0
    document.querySelector('#game').prepend(canvas)
    mode = 'play'
    dress()
    scene.add(shade)
    party = followers(scene, g, false)
    hall = buildDungeon(scene, g, tex)
    characters = g.units.map(spawn)
    travel = movement(g)
    chase = followCamera(g.tiles)
    pivot.set(g.x * TILE, 0, g.z * TILE)
    camera.rotation.order = 'YXZ'
    camera.rotation.y = (-g.dir * pi) / 2
    focus = null
    knock = spell = swing = 0
    resize()
    startFrames()
  }
  function resize() {
    const staging = mode === 'create'
    const width = staging ? stage.clientWidth : innerWidth
    const height = staging ? stage.clientHeight : innerHeight
    if (!width || !height) return
    const aspect = width / height
    camera.aspect = aspect
    camera.fov = settings.thirdPerson
      ? T.MathUtils.clamp(91 - 17 * aspect, 61, 84)
      : Math.max(58, Math.min(86, (2 * Math.atan(1.02 / aspect) * 180) / pi))
    camera.updateProjectionMatrix()
    showcase.aspect = aspect
    showcase.position.set(0, 1.95, 4.95)
    showcase.lookAt(0, 1.145, 0)
    showcase.updateProjectionMatrix()
    renderer.setPixelRatio(quality * Math.min(devicePixelRatio, staging ? 2 : 1.35, 1800 / width))
    renderer.setSize(width, height, false)
  }
  function follow(dt, t) {
    const pose = travel.advance(dt, motion())
    pivot.set(pose.x, 0, pose.z)
    const y = pose.yaw
    camera.rotation.y = y
    const third = settings.thirdPerson
    player.root.visible = shade.visible = third
    const bounce = Math.abs(pose.stride)
    const hit = motion() ? Math.sin(knock * pi) : 0
    if (third) {
      const { back, height, pitch } = chase(pose, camera.aspect, camera.fov, dt, motion())
      camera.position.set(pivot.x + Math.sin(y) * back, height, pivot.z + Math.cos(y) * back)
      camera.rotation.x = -pitch + 0.018 * hit + (mode === 'town' ? Math.min(0.046, back * 0.01) : 0)
      player.root.position.copy(pivot)
      player.root.rotation.y = y
      player.pose(
        t,
        pose.stride,
        motion() ? Math.sin(swing * pi) : 0,
        motion() ? Math.sin(spell * pi) : 0,
        hit,
      )
      shade.position.set(pivot.x, 0.045, pivot.z)
    } else {
      camera.position.set(pivot.x, 1.62 + 0.062 * bounce + 0.006 * Math.sin(t * 1.9), pivot.z)
      camera.rotation.x = -0.048 + 0.044 * hit
    }
    if (mode === 'play' && ride) {
      ride = motion() ? Math.max(0, ride - dt * 1.15) : 0
      const height = 4.8 * ride * ride * (3 - 2 * ride)
      camera.position.y += height
      player.root.position.y = height
      shade.position.y = 0.045 + height
      hall.lift(height)
    }
    party?.update(t, pivot, y, pose.stride, ride ? shade.position.y - 0.045 : 0)
    if (motion() && impactTime > 0) {
      impactTime = Math.max(0, impactTime - dt * 3.4)
      camera.translateZ(-0.29 * Math.sin(Math.PI * impactTime))
      camera.rotation.z = 0.025 * Math.sin(impactTime * 6.28)
    } else camera.rotation.z = 0
    camera.updateMatrixWorld()
  }
  function updateCharacters(dt, t) {
    const range = visionRange(g)
    let named = false
    for (let i = characters.length - 1; i >= 0; i--) {
      const c = characters[i],
        { model: m, shadow: s, unit: u, tag } = c
      c.hit = Math.max(0, c.hit - dt * 3.4)
      c.attack = Math.max(0, c.attack - dt * 3.5)
      if (c.dying && !c.hit) {
        disposeCharacter(c)
        characters.splice(i, 1)
        continue
      }
      const hidden = obscured(g, u)
      const chest = hidden && u.disguised
      m.visible = s.visible = distance(g, u) <= range && (!hidden || !!chest)
      const real = likeness(u)
      const mask = g.visions && !u.boss ? species[(g.turn + u.uid * 13) % species.length] : real
      const map = chest
        ? tex.chest
        : u.veteran
          ? tex[classes.find((c) => c.name === u.veteran)?.icon || classes[0].icon]
          : u.echo && !g.visions
            ? tex[classes.find((c) => c.name === g.hero.role).icon]
            : tex[mask]
      // Refit both the silhouette and its shadow on reveals, polymorphs and visions.
      const [height, hover] = looks[mask]
      const h = chest ? 1.05 : height * (u.boss && g.side ? 1.5 : u.elite ? 1.18 : 1)
      const w = (map.image.width / map.image.height) * h
      const floating = chest ? 0 : u.echo ? 0.35 : hover
      m.material.map = map
      const label = mask !== real ? '???' : nameOf(u) + (u.boss && u.hp * 2 <= u.max ? ' · II' : '')
      if (tag.firstChild.textContent !== label) tag.firstChild.textContent = label
      const phase = motion() && !u.frozen ? t * 3 + u.uid * 1.7 : 0
      const fly = floating > 0,
        jelly = u.type === 'slime'
      const breath = Math.sin(phase) * (jelly ? 0.035 : 0.012)
      const lunge = motion() ? Math.sin(pi * c.attack) * 0.53 : 0
      const factor = c.dying ? c.hit : 1
      const k = motion() ? 1 - Math.exp(-dt * 16) : 1
      c.x = lerp(c.x ?? m.position.x, u.x * TILE, k)
      c.z = lerp(c.z ?? m.position.z, u.z * TILE, k)
      const dx = g.x - u.x,
        dz = g.z - u.z
      m.position.set(c.x + lunge * dx, floating + (fly ? 0.137 * Math.sin(phase) : 0), c.z + lunge * dz)
      m.rotation.order = 'YXZ'
      m.rotation.y = camera.rotation.y
      m.rotation.z = motion() ? Math.sin(phase) * (fly ? 0.061 : 0.01) + Math.sin(c.hit * pi * 3) * 0.09 : 0
      m.scale.set(w * (1 - breath) * factor, h * (1 + breath) * factor, 1)
      s.scale.setScalar(w)
      m.material.color.set(
        chest
          ? 0xffffff
          : u.frozen
            ? 0x72eaff
            : u.echo
              ? 0xff70ce
              : u.boss && u.hp * 2 <= u.max
                ? 0xff9977
                : u.elite
                  ? 0xffbe65
                  : 0xffffff,
      )
      if (c.hit > 0.4) m.material.color.multiplyScalar(2.5)
      s.position.set(c.x, 0.046, c.z)
      if (!fly) {
        const offset = 0.065
        s.position.x += offset * (c.x - camera.position.x)
        s.position.z += offset * (c.z - camera.position.z)
      }
      s.material.opacity = (fly ? 0.45 : 0.8) * factor
      const top = m.position.clone()
      top.y += m.scale.y
      const screen = top.project(camera)
      const visible =
        m.visible &&
        !chest &&
        screen.z < 1 &&
        screen.z > -1 &&
        Math.abs(screen.x) < 1.12 &&
        (u.boss || screen.y < 1) &&
        distance(u, g) < 7 &&
        clear(g, u, g) &&
        !c.dying
      const special = u.awake && monsters[u.type].trait
      const crowded = innerHeight < 500 || innerWidth < 370
      tag.hidden = !(
        visible &&
        (focus === c ||
          u.boss ||
          ((!crowded || !named) && (special || u.hp < u.max || u.frozen || u.elite)))
      )
      if (!tag.hidden && !u.boss) named = true
      if (!tag.hidden) {
        if (!u.boss) {
          const { x, y } = ndc(screen)
          const left = Math.max(46, Math.min(innerWidth - 46, x))
          const title = document.getElementById('location')
          const showTitle = !title.classList.contains('quiet') || title.querySelector('.boss:not([hidden])')
          const bottom = Math.max(showTitle ? title.getBoundingClientRect().bottom + 40 : 54, y - 9)
          tag.style.transform = 'translate(-50%, -100%) translate(' + left + 'px, ' + bottom + 'px)'
        }
        tag.lastChild.firstChild.style.width = (100 * u.hp) / u.max + '%'
      }
    }
  }
  let running = false
  function startFrames() {
    if (running) return
    running = true
    last = performance.now()
    requestAnimationFrame(render)
  }
  function render(ms) {
    if (mode === 'home') {
      running = false
      return
    }
    if (
      document.querySelector('dialog[open]') ||
      (mode === 'town' && !document.body.classList.contains('walking'))
    ) {
      last = ms
      requestAnimationFrame(render)
      return
    }
    if (mode !== 'create' && frames++ < 90 && ms - last > 47 && ++slow === 30) {
      quality = 0.75
      resize()
    }
    // A frame timestamp can predate startFrames() after a long floor build.
    // A negative delta would start every idle combat animation at once.
    const dt = T.MathUtils.clamp((ms - last) * 0.001, 0, 0.08)
    last = ms
    time += dt
    const t = motion() ? time : 0
    const k = motion() ? 1 - Math.exp(-dt * 18) : 1
    knock = Math.max(0, knock - dt * 4.5)
    if (mode === 'atlas') {
      hall.render(renderer, dt, t)
      requestAnimationFrame(render)
      return
    }
    if (mode === 'create') {
      player.root.rotation.y = lerp(player.root.rotation.y, spinTo, k)
      player.pose(t)
      base.rotation.z = t * 0.16
      renderer.render(showroom, showcase)
      requestAnimationFrame(render)
      return
    }
    swing = Math.max(0, swing - dt * 3.1)
    spell = Math.max(0, spell - dt * 2.3)
    follow(dt, t)
    if (mode === 'town') {
      hall.update(t, pivot)
      signs()
      renderer.render(scene, camera)
      requestAnimationFrame(render)
      return
    }
    const wet = settings.splendor && quality >= 1 && motion()
    hall.update(t, camera.position, settings.thirdPerson ? pivot : null, wet)
    updateCharacters(dt, t)
    dust(time)
    magic.update(dt)
    polish(scene, camera, t, wet, g.road?.site === 2)
    requestAnimationFrame(render)
  }
  const ray = new T.Raycaster()
  function pick(x, y) {
    ray.setFromCamera(new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera)
    if (mode === 'town') {
      const i = hall.pick(ray)
      return i >= 0 && clear(sightlines, { x: pivot.x / TILE, z: pivot.z / TILE }, plan.stops[i]) ? i : -1
    }
    const hits = ray.intersectObjects(
      [...characters.map((c) => c.model), ...hall.pickups.map((p) => p.sprite)],
      false,
    )
    for (const { object } of hits) {
      const c = characters.find((c) => c.model === object)
      const p = hall.pickups.find((p) => p.sprite === object)
      if (c && c.model.visible && !c.dying && clear(g, c.unit, g))
        return obscured(g, c.unit) ? { item: c.unit } : c
      if (p && p.sprite.visible && clear(g, p.item, g)) return p
    }
    return null
  }
  function impact(kind, x, y) {
    if (!['cast', 'swing', 'frost'].includes(kind)) return
    const element = document.createElement('div')
    element.className = 'impact ' + kind
    element.style.left = x + 'px'
    element.style.top = y + 'px'
    document.querySelector('#labels').append(element)
    if (kind === 'cast') {
      const arm = document.querySelector('#leftHand').getBoundingClientRect()
      const dx = arm.left + 0.5 * arm.width - x,
        dy = arm.top + 0.35 * arm.height - y
      element.animate(
        [
          { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(1.6)' },
          { transform: 'translate(0,0) scale(1)', opacity: 1, offset: 0.5 },
          { transform: 'translate(0,0) scale(2.4)', opacity: 0 },
        ],
        { duration: 360, fill: 'forwards' },
      )
    }
    setTimeout(() => element.remove(), 420)
  }
  function effects(list) {
    if (list.some((f) => f.kind === 'descend')) return floor(true)
    if (list.some((f) => f.kind === 'rebuild')) return floor()
    if (ride) {
      ride = 0
      hall.lift(0)
    }
    focus = null
    const targets = []
    for (const fx of list) {
      if (fx.crit && motion()) impactTime = 1
      if (fx.kind === 'debris' && motion())
        magic.cast('shards', vec().set(fx.x * TILE, 0, fx.z * TILE), [], 0)
      if (fx.kind === 'summon') {
        const unit = g.units.find((u) => u.uid === fx.uid)
        if (unit) characters.push(spawn(unit))
      }
      if (['phase', 'debris'].includes(fx.kind) && motion())
        burst(vec().set(fx.x * TILE, 1.8, fx.z * TILE), 0xff9933, true)
      const c = characters.find((o) => o.unit.uid === fx.uid)
      if (fx.kind === 'turn' || fx.kind === 'step') travel.push(g)
      if (fx.kind === 'swing') swing = 1
      if (['cast', 'frost', 'heal', 'goldstorm'].includes(fx.kind)) spell = 1
      if (fx.kind === 'drop') hall.addPickup(fx.item)
      if (fx.kind === 'ouch') {
        knock = 1
        if (c) c.attack = 1
      }
      if (c && fx.kind === 'hit') {
        c.hit = 1
        const point = c.model.position.clone()
        point.y += c.model.scale.y * 0.6
        targets.push(point.clone())
        if (motion()) burst(point, looks[likeness(c.unit)][2], list[0]?.kind === 'goldstorm')
        const { x, y } = ndc(point.project(camera))
        if (motion() && !settings.thirdPerson) impact(list[0]?.kind, x, y)
        if (x < 0 || x > innerWidth || y < 0 || y > innerHeight) continue
        const label = document.createElement('b')
        label.className = fx.crit ? 'damage critical' : 'damage'
        label.style.left = x + 'px'
        label.style.top = y + 'px'
        label.textContent = '−' + fx.amount + (fx.crit ? '!' : '')
        document.querySelector('#labels').append(label)
        setTimeout(() => label.remove(), 750)
      }
      if (c && fx.kind === 'kill') c.dying = true
    }
    if (!motion()) return
    const origin = vec().set(g.x * TILE, 0, g.z * TILE)
    for (const { kind } of list) {
      // Prefer the restorative effect when a moonwell also sends a loot event.
      if (kind === 'loot' && list.some((f) => f.kind === 'heal')) continue
      magic.cast(kind, origin, targets, (-g.dir * pi) / 2, glory(g))
      hall.illuminate(kind, origin)
    }
  }
  window.addEventListener('resize', resize)
  return {
    effects,
    inspect,
    creatureImage(type) {
      return tex[type].image.src
    },
    dress,
    preview,
    stop,
    resize,
    spin(direction) {
      spinTo += (direction * pi) / 2
    },
    floor,
    village,
    explore,
    walk(p) {
      travel.push(p)
    },
    pick,
    hover(x, y) {
      focus = pick(x, y)
      canvas.style.cursor = focus ? 'pointer' : 'default'
    },
  }
}
