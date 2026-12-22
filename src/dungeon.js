import { passage } from './afterworld.js'
import { cathedral } from './cathedral.js'
import { terrainView } from './terrain-view.js'
import { buildLandmarks } from './landmarks.js'
import { theme, regionSeed } from './roads.js'
import { hues } from './ornaments.js'
import { roomTone } from './rooms.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { trueSight, visionRange } from './survival.js'
import { dirs, id, random, distance } from './game.js'
import { vortex } from './art.js'
import { TILE } from './camera.js'
const pi = Math.PI
const themes = [
  [0.55, 0.21, 1],
  [1, 0.22, 0.09],
  [0.03, 0.64, 1],
  [1, 0.06, 0.29],
  [0.8, 0.1, 0.89],
]
const warm = [1, 0.29, 0.025]
const violet = [0.37, 0.055, 1]
const blue = [0.02, 0.51, 1]

// Shade the masonry in palette space, with a short, camera-local list of lights.
function masonry(tex, floor) {
  const lights = Array.from({ length: 12 }, () => new T.Vector4())
  const colors = lights.map(() => new T.Vector3())
  return new T.ShaderMaterial({
    uniforms: {
      depth: { value: floor },
      linearPass: { value: 0 },
      traveler: { value: new T.Vector2() },
      sight: { value: 1000 },
      hero: { value: new T.Vector3(0, -1, 0) },
      stone: { value: tex.stone },
      slab: { value: tex.floor },
      lights: { value: lights },
      colors: { value: colors },
      time: { value: 0 },
      theme: { value: new T.Vector3(...themes[floor - 1]) },
    },
    vertexShader: `
      attribute vec4 paint;
      attribute vec2 anchor;
      uniform vec3 hero;
      varying float coverage;
      varying vec4 tint;
      varying vec3 pos,n;
      varying vec2 v;
      void main() {
        coverage=1.;
        if (hero.y>=0. && paint.w<.5) {
          // Per-primitive fade for pillars, sconces and low-hanging trim.
          // Structural walls, floors and ceilings never use this mask.
          vec2 arm=cameraPosition.xz-hero.xz;
          vec2 offset=anchor-hero.xz;
          float t=clamp(dot(offset,arm)/dot(arm,arm),0.,1.);
          float gap=length(offset-t*arm);
          coverage=smoothstep(.65,1.12,gap);
        }
        pos=(modelMatrix*vec4(position,1.)).xyz;
        n=mat3(modelMatrix)*normal; v=uv; tint=paint;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader: `
      varying vec3 pos,n;
      varying vec2 v;
      varying vec4 tint;
      varying float coverage;
      uniform sampler2D stone,slab;
      uniform vec4 lights[12];
      uniform vec3 colors[12],theme;
      uniform float time,depth,sight,linearPass;
      uniform vec2 traveler;
      void main(){
        if (coverage<1.) {
          vec2 pixel=floor(gl_FragCoord.xy*.5);
          if (coverage<=fract(52.982*fract(dot(pixel,vec2(.06711,.00584))))) discard;
        }
        bool ground=tint.w>.5 && tint.w<1.5;
        vec3 albedo=tint.w<-.5?vec3(.43):ground?texture2D(slab,v).rgb:texture2D(stone,v).rgb;
        albedo=pow(albedo,vec3(1.19))*1.25*tint.rgb;
        vec3 lot=cameraPosition-pos;
        float dist=length(lot);
        vec3 dir=normalize(lot);
        float ao=ground?1.:.66+.34*smoothstep(0.,1.,pos.y);
        float sky=1.-.6*smoothstep(3.,7.5,pos.y);
        vec3 light=(vec3(.085,.12,.31)+theme*.068+vec3(.092,.14,.26)*max(0.,n.y))*ao*sky;
        light+=vec3(.16,.27,.54)/(1.+.20*dist*dist);
        vec3 spec=vec3(0.);
        vec3 norm=normalize(cross(dFdx(pos),dFdy(pos)));
        if(ground) {
          vec2 j=vec2(.0045,0.);
          vec2 diff=vec2(texture2D(slab,v+j).r-texture2D(slab,v-j).r,texture2D(slab,v+j.yx).r-texture2D(slab,v-j.yx).r);
          norm=normalize(n+vec3(-diff.x,0.,diff.y)*1.2);
        }
        for(int i=0;i<12;i++){
          vec3 d=lights[i].xyz-pos;
          float r=dot(d,d);
          float flicker=1.+.038*sin(time*7.+lights[i].x)+.028*sin(time*13.+lights[i].z);
          vec3 c=colors[i]*lights[i].w*flicker/(.64+r);
          vec3 l=normalize(d);
          light+=c*(.17+.68*max(0.,dot(l,norm)));
          if(ground) {
            float s=max(0.,dot(norm,normalize(l+dir)));
            spec+=c*(.45*pow(s,12.)+1.55*pow(s,65.))*albedo.g;
          }
        }
        vec3 color=albedo*light+spec;
        color=color/(1.+color*.49);
        color+=vec3(.017,.006,.028);
        if(tint.g>1.22 && tint.b<.31)color+=vec3(.28,.109,.01);
        if(ground){
          color+=vec3(.005,.012,.059);
          // Iridescent water-light in the Drowned Halls, lava seams in the vaults.
          if(depth==3.){
            vec2 p=pos.xz;
            float a=sin(p.x*3.+sin(p.y*4.+time)+time*.83)+cos(p.y*2.8+sin(p.x*3.-time)-time*.81);
            color+=vec3(.011,.18,.24)*pow(1.-abs(a)*.5,14.);
          } else if(depth==2.){
            float cracks=1.-smoothstep(.065,.135,texture2D(slab,v).r);
            float ember=.5+.5*sin(time+pos.x+sin(pos.z*2.));
            color+=vec3(.75,.093,.006)*cracks*ember;
          } else if(depth==4.) {
            vec2 p=abs(fract((pos.xz+pos.zx*vec2(1.,-1.))*.16)-.5);
            float bevel=1.-smoothstep(.003,.014,min(p.x,p.y));
            color+=vec3(.41,.058,.18)*bevel*(.65+.32*sin(time+pos.x));
            color+=vec3(.14,.047,.17)*pow(max(0.,dot(norm,dir)),4.);
          } else if(depth==5.) {
            vec2 p=pos.xz*2.7;
            float stars=step(.937,fract(sin(dot(floor(p),vec2(37.7,65.9)))*4242.5));
            color+=vec3(.64,.45,1.)*stars*(1.-smoothstep(.0,.105,length(fract(p)-.5)))*(.7+.29*sin(time*2.+pos.x));
          }
        }
        if(!ground && tint.w<-.5) {
          vec2 st=floor(v*vec2(86.,103.));
          float grain=fract(sin(dot(st,vec2(41.31,16.3)))*4096.);
          color*=.92+.1*grain;
          float bands=smoothstep(.008,.025,abs(fract(pos.y*1.8)-.5));
          color*=.77+bands*.23;
        }
        float fog=1.-exp(-.0017*dist*dist);
        color=mix(color,vec3(.054,.042,.16)+theme*.082,fog);
        color=mix(color,vec3(.018,.006,.037),smoothstep(sight*.6,sight+1.,distance(pos.xz,traveler)));
        gl_FragColor=vec4(linearPass>.5?pow(max(color,vec3(0.)),vec3(2.2)):color,1.);
      }`,
  })
}

export function buildDungeon(scene, g, tex) {
  const opaque = new Map(),
    runes = [],
    lights = [],
    flames = [],
    glowing = [],
    spinners = [],
    shafts = [],
    pendants = [],
    pickups = [],
    burn = [],
    meshes = []
  const depth = theme(g)
  const rand = random(regionSeed(g) + g.floor)
  const aura = hues[depth - 1]
  const decor = random(regionSeed(g) ^ (g.floor * 51793))
  const ambient = g.side?.slot === 'mirror' ? [0.92, 0.06, 0.38] : themes[depth - 1]
  const add = (object, x, y, z) => {
    scene.add(object)
    object.position.set(x, y, z)
    meshes.push(object)
    return object
  }
  const stone = masonry(tex, depth)
  stone.uniforms.theme.value.set(...ambient)
  const elevator = passage(g, add, tex)
  const acid = { x: 0, y: 0.41, z: 0, color: [0.24, 1, 0.055], power: 0 }
  const treasure = { x: 0, y: 0.4, z: 0, color: [1, 0.48, 0.03], power: 0 }
  const flare = { x: 0, y: 1.45, z: 0, color: ambient, power: 0 }
  const spellLights = {
    cast: violet,
    swing: blue,
    frost: [0.04, 0.74, 1],
    goldstorm: warm,
    bomb: [1, 0.22, 0.04],
    aegis: [0.16, 1, 0.62],
    ether: blue,
    heal: [0.1, 1, 0.36],
    descend: ambient,
    loot: warm,
  }
  let previous = 0
  lights.push(acid, treasure, flare)
  const light = (x, y, z, color, power) => lights.push({ x, y, z, color, power })
  function bake(geo, x, y, z, color, style = 0, u = 1, v = 1) {
    const uv = geo.attributes.uv
    const paint = new Float32Array(uv.count * 4)
    const anchor = new Float32Array(uv.count * 2)
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v)
      paint.set([...color, style], i * 4)
      anchor[i * 2] = x
      anchor[i * 2 + 1] = z
    }
    geo.setAttribute('anchor', new T.BufferAttribute(anchor, 2))
    geo.setAttribute('paint', new T.BufferAttribute(paint, 4))
    geo.translate(x, y, z)
    // Batch by area to cull distant wings on mobile.
    const chunk = id(Math.floor(x / 14), Math.floor(z / 14))
    if (!opaque.has(chunk)) opaque.set(chunk, [])
    opaque.get(chunk).push(geo)
  }
  const rock = [0.9, 0.83, 1.03],
    edge = [1.17, 1.05, 1.17],
    dark = [0.47, 0.41, 0.59],
    gold = [2.45, 1.23, 0.28]
  function box(x, y, z, w, h, d, color = rock, solid = false, angle = 0, structural = false) {
    const geo = new T.BoxGeometry(w, h, d)
    if (angle) geo.rotateY(angle)
    bake(geo, x, y, z, color, structural ? 2 : solid ? -1 : 0, Math.max(w, d) / 3.45, h / 3.1)
  }
  function ring(x, y, z, r, h, color, n = 8) {
    const geo = new T.CylinderGeometry(r, r, h, n).rotateY(pi / n)
    bake(geo, x, y, z, color, -1)
  }
  function panel(map, x, y, z, w, h, tone = 0xffffff, rotation = 0) {
    const material = new T.MeshBasicMaterial({
      map,
      color: tone,
      side: T.DoubleSide,
      transparent: true,
      alphaTest: 0.05,
      depthWrite: false,
    })
    const obj = add(new T.Mesh(new T.PlaneGeometry(w, h), material), x, y, z)
    obj.rotation.y = rotation
    return obj
  }
  function billboard(map, x, y, z, w, h, tone = 0xffffff) {
    const obj = add(
      new T.Sprite(
        new T.SpriteMaterial({
          map,
          color: tone,
          transparent: true,
          depthWrite: false,
          alphaTest: 0.025,
          fog: true,
        }),
      ),
      x,
      y,
      z,
    )
    obj.scale.set(w, h, 1)
    return obj
  }
  function glow(x, y, z, size, tone, intensity = 0.68) {
    const obj = billboard(tex.glow, x, y, z, size, size, tone)
    obj.material.blending = T.AdditiveBlending
    obj.material.opacity = intensity
    obj.material.alphaTest = 0
    obj.renderOrder = 2
    glowing.push({ obj, intensity })
    return obj
  }
  function prop(type, x, z, height, y = 0, tone = 0xffffff) {
    const img = tex[type].image
    const w = (height * img.width) / img.height
    const sprite = billboard(tex[type], x, y + height / 2, z, w, height, tone)
    if (type === 'crystal') {
      light(x, y + 0.42, z, ambient, 2.2 * height)
      glow(x, y + height * 0.44, z, 2.2 * height, aura, 0.46)
    }
    if (type === 'candles') {
      light(x, y + height, z, warm, 1.9 * height)
      glow(x, y + height * 0.82, z, 2 * height, 0xff7d17, 0.5)
    }
    return sprite
  }
  function shadow(x, z, size) {
    const obj = panel(tex.shadow, x, 0.041, z, size, size * 0.55, 0x05010c)
    obj.material.opacity = 0.9
    obj.rotation.x = -pi / 2
    obj.renderOrder = -2
    return obj
  }
  function torch(x, y, z, scale = 1, cold = false) {
    if (depth === 3 || depth === 5) cold = !cold
    const shade = cold ? 0x38baff : 0xff7111
    const metal = [0.16, 0.12, 0.18]
    ring(x, y - 0.54 * scale, z, 0.093 * scale, 0.86 * scale, metal)
    ring(x, y - 0.93 * scale, z, 0.122 * scale, 0.105 * scale, gold)
    ring(x, y - 0.76 * scale, z, 0.114 * scale, 0.05 * scale, gold)
    ring(x, y - 0.37 * scale, z, 0.139 * scale, 0.11 * scale, gold)
    bake(
      new T.CylinderGeometry(0.294 * scale, 0.12 * scale, 0.27 * scale, 8),
      x,
      y - 0.22 * scale,
      z,
      metal,
      -1,
    )
    for (let j = 0; j < 6; j++) {
      const a = (j * pi) / 3
      const spike = new T.ConeGeometry(0.064 * scale, 0.34 * scale, 4)
      bake(
        spike,
        x + Math.sin(a) * 0.294 * scale,
        y + 0.091 * scale,
        z + Math.cos(a) * 0.294 * scale,
        metal,
        -1,
      )
    }
    ring(x, y - 0.17 * scale, z, 0.266 * scale, 0.047 * scale, gold)
    ring(x, y - 0.087 * scale, z, 0.292 * scale, 0.117 * scale, metal)
    ring(x, y - 0.02, z, 0.31 * scale, 0.036 * scale, gold)
    const fire = billboard(
      tex.fire[0],
      x,
      y + 0.41 * scale,
      z,
      0.69 * scale,
      1.03 * scale,
      cold ? 0x73eaff : 0xffffff,
    )
    flames.push({ fire, cold })
    glow(x, y + 0.43 * scale, z, 3.5 * scale, shade, 0.53)
    glow(x, y + 0.29 * scale, z, 1.25 * scale, cold ? 0x1e90ff : 0xff9b15, 0.35)
    light(x, y + 0.32 * scale, z, cold ? blue : warm, 6.4 * scale)
    burn.push({ x, y: y + 0.5 * scale, z, cold })
  }
  function pillar(x, z, r) {
    // Broad stepped plinth and clustered shafts.
    for (const [y, w, h, c] of [
      [0.16, 1.57, 0.32, dark],
      [0.39, 1.42, 0.17, edge],
      [0.61, 1.26, 0.29, rock],
      [0.84, 1.34, 0.16, edge],
      [0.98, 1.1, 0.12, gold],
      [4.5, 1.18, 0.12, gold],
      [4.68, 1.32, 0.23, edge],
      [4.94, 1.51, 0.3, rock],
      [5.17, 1.67, 0.16, edge],
      [6.6, 1.18, 2.76, rock],
    ]) {
      box(x, y, z, w * r, h, w * r, c, c === gold)
    }
    box(x, 2.73, z, r, 3.54, r, rock)
    for (const s of [-1, 1])
      for (const b of [-1, 1]) {
        ring(x + s * 0.47 * r, 2.75, z + b * 0.47 * r, 0.148 * r, 3.5, edge)
        for (const j of [1.12, 4.37]) ring(x + s * 0.47 * r, j, z + b * 0.47 * r, 0.175 * r, 0.13, gold)
      }
  }
  // Each wedge has radial joints and a projecting bevel at the spring line.
  function arch(x, y, z, inner, outer, depth, count, angle = 0, trim = false) {
    for (let i = 0; i < count; i++) {
      const geo = new T.BoxGeometry(1, 1, 1)
      const p = geo.attributes.position
      for (let k = 0; k < p.count; k++) {
        const a = ((i + 0.5 - p.getX(k) * 0.978) * pi) / count
        const r = p.getY(k) < 0 ? inner : outer
        p.setXYZ(k, Math.cos(a) * r, Math.sin(a) * r, p.getZ(k) * depth)
      }
      geo.computeVertexNormals()
      geo.rotateY(angle)
      const v = rand() * 0.25 + 0.88
      bake(geo, x, y, z, trim ? gold : [v, v * 0.93, v * 1.12], trim ? -1 : 0, 0.22, 0.18)
    }
  }
  function banner(x, z, top, width, angle = 0) {
    const h = width * 2.2
    panel(tex.banner, x, top - h / 2, z, width, h, 0xffe5ec, angle)
    box(x, top, z, width * 1.24, 0.082, 0.09, gold, true, angle)
    for (const s of [-1, 1])
      ring(
        x + s * Math.cos(angle) * width * 0.62,
        top,
        z - s * Math.sin(angle) * width * 0.62,
        0.105,
        0.19,
        gold,
      )
  }
  function chain(x1, y1, x2, y2, z, sag) {
    const n = Math.floor(Math.abs(x1 - x2) * 6)
    for (let i = 0; i < n; i++) {
      const k = i / n
      const geo = new T.TorusGeometry(0.106, 0.027, 4, 8)
      geo
        .scale(1.28, 0.78, 1)
        .rotateX(i % 2 ? 1.05 : 0)
        .rotateZ(Math.atan((y2 - y1 - sag * pi * Math.cos(k * pi)) / (x2 - x1)))
      bake(geo, x1 + k * (x2 - x1), y1 + k * (y2 - y1) - sag * Math.sin(k * pi), z, [0.25, 0.19, 0.33], -1)
    }
  }
  function wallDetail(kind, x, z, dx, dz, angle, i) {
    // Wall fixtures sit on the far edge of a walkable square, clear of the camera.
    const cx = x + dx * 1.31,
      cz = z + dz * 1.31
    // Silhouettes along the passage make the road recognizable even
    // before reaching a landmark. Keep all trim inside the wall margin.
    if (g.road && (!kind || kind === 'vault') && i % 4 === 1) {
      if (depth === 1) kind = 'crypt'
      if (depth === 2) kind = 'forge'
      if (depth === 3) {
        for (const side of [-1, 0, 1]) {
          const sx = cx + dz * side * 0.62,
            sz = cz + dx * side * 0.62
          const length = 2.9 - Math.abs(side) * 0.78
          ring(sx, 4.91 - length / 2, sz, 0.21, length, [0.68, 1.45, 2.63], 6)
          ring(sx, 4.94 - length, sz, 0.245, 0.16, gold, 6)
        }
        glow(cx - dx * 0.4, 2.43, cz - dz * 0.4, 2.55, 0x4acaff, 0.61)
        return true
      }
      if (depth === 4) {
        panel(tex.glass, cx, 2.47, cz, 1.97, 3.52, 0xff88bb, angle)
        for (const s of [-1, 1]) {
          box(cx + dz * s * 1.03, 2.47, cz + dx * s * 1.03, 0.12, 3.62, 0.21, gold, true, angle)
          box(cx, 2.47 + s * 1.79, cz, 2.2, 0.13, 0.21, gold, true, angle)
        }
        panel(tex.seal, cx - dx * 0.09, 2.44, cz - dz * 0.09, 1.9, 1.9, 0xff4477, angle)
        return true
      }
      if (depth === 5) {
        const voidStar = panel(tex.seal, cx, 2.89, cz, 2.38, 2.38, 0xec97ff, angle)
        voidStar.rotation.order = 'YXZ'
        spinners.push(voidStar)
        panel(tex.rune, cx - dx * 0.1, 2.89, cz - dz * 0.1, 1.5, 1.5, 0xc1a4ff, angle)
        glow(cx - dx * 0.22, 2.89, cz - dz * 0.22, 2.44, 0x9f47ff, 0.42)
        return true
      }
      i = 0
    }
    if (!kind) return false
    if (kind === 'library' && i % 3 !== 0) {
      panel(tex.bookshelf, cx, 2.54, cz, 2.65, 3.96, 0xffebff, angle)
      box(cx, 4.57, cz, 2.76, 0.19, 0.5, gold, true, angle)
      if (i % 2 === 0) prop('candles', x + dx * 0.97, z + dz * 0.97, 0.48)
      return true
    }
    if (kind === 'forge' && i % 2 === 0) {
      panel(tex.furnace, cx, 1.71, cz, 2.53, 2.54, 0xffffff, angle)
      box(cx, 3.05, cz, 2.78, 0.34, 0.75, dark, true, angle)
      for (const sign of [-1, 1]) {
        box(cx + sign * dz * 1.22, 1.68, cz + sign * dx * 1.22, 0.23, 2.57, 0.51, dark, true, angle)
      }
      glow(x + dx, 1.34, z + dz, 3.77, 0xff4e08, 0.62)
      light(x + dx * 0.7, 1.25, z + dz * 0.7, warm, 6)
      return true
    }
    if (kind === 'roost' && i % 2 === 0) {
      panel(tex.eyes, cx, 3.4, cz, 2.6, 1.72, 0xffffff, angle)
      return true
    }
    if (kind === 'crypt' && i % 2 === 0) {
      const bx = x + dx * 0.97,
        bz = z + dz * 0.97
      box(bx, 0.53, bz, 2.17, 1.06, 0.8, rock, false, angle)
      box(bx, 1.12, bz, 2.33, 0.18, 0.96, edge, true, angle)
      prop('bones', bx, bz, 0.79, 1.18, 0xd8eec3)
      prop('candles', bx + dz * 0.79, bz + dx * 0.79, 0.52, 1.18)
      return true
    }
    if (kind === 'cavern' && i % 2 === 0) {
      prop('crystal', x + dx * 1.03, z + dz * 1.03, 1.6 + rand() * 1.9)
      return true
    }
    if (kind === 'treasury' && i % 2 === 0) {
      for (let j = -2; j <= 2; j++) {
        const bx = x + dx * 0.93 + dz * j * 0.37,
          bz = z + dz * 0.93 + dx * j * 0.37
        const h = 0.14 + rand() * 0.42
        ring(bx, h / 2, bz, 0.2, h, gold, 10)
        ring(bx, h, bz, 0.21, 0.04, [3.8, 2.42, 0.3], 10)
      }
      return true
    }
    return false
  }
  function windowLight(x, z, dx, dz, angle, tint = aura) {
    const px = x + dx * 1.32,
      pz = z + dz * 1.32
    panel(tex.glass, px, 3.14, pz, 2.14, 3.54, tint, angle)
    box(px, 1.32, pz, 2.5, 0.18, 0.72, edge, false, angle)
    box(px, 1.18, pz, 2.27, 0.09, 0.56, gold, true, angle)
    const ray = panel(tex.rays, px - dx * 1.65, 1.88, pz - dz * 1.65, 3.28, 5.3, tint, angle)
    ray.rotateX((dx || dz) * 0.77)
    ray.material.alphaTest = 0
    ray.material.blending = T.AdditiveBlending
    shafts.push(ray)
    glow(px - dx * 0.2, 3.24, pz - dz * 0.2, 4.58, tint, 0.5)
    light(px - dx * 0.88, 2.66, pz - dz * 0.88, ambient, 7.1)
  }
  function pendant(x, z, tone) {
    ring(x, 7.08, z, 0.037, 1.92, dark, 5)
    for (const [y, w, h] of [
      [4.76, 0.22, 0.16],
      [4.52, 0.36, 0.08],
      [3.56, 0.23, 0.07],
    ])
      ring(x, y + 1.55, z, w, h, gold)
    const gemShape = new T.OctahedronGeometry(0.37)
    const normals = gemShape.attributes.normal
    const tones = []
    for (let i = 0; i < normals.count; i++) {
      const k = 0.79 + normals.getX(i) * 0.44 + normals.getY(i) * 0.55
      const c = new T.Color(tone).multiplyScalar(k)
      if (normals.getZ(i) > 0.1 && normals.getY(i) > 0) c.lerp(new T.Color(0xffefe8), 0.36)
      tones.push(c.r, c.g, c.b)
    }
    gemShape.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
    const gem = add(new T.Mesh(gemShape, new T.MeshBasicMaterial({ vertexColors: true })), x, 5.6, z)
    gem.scale.y = 1.44
    pendants.push(gem)
    glow(x, 5.61, z, 2.6, tone, 0.51)
    light(x, 5.35, z, ambient, 5)
  }
  function rubble(x, z, dx, dz) {
    const n = 2 + Math.floor(decor() * 4)
    for (let j = 0; j < n; j++) {
      const side = (decor() - 0.5) * 2.5,
        depth = 0.7 + decor() * 0.43
      const w = 0.09 + decor() * 0.21
      const geo = new T.DodecahedronGeometry(w, 0).scale(1, 0.51, 0.77).rotateY(decor() * pi)
      // Dodecahedra are nonindexed, while the masonry batches are indexed.
      geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, i) => i))
      bake(
        geo,
        x + dx * depth + dz * side,
        w * 0.21,
        z + dz * depth + dx * side,
        decor() > 0.5 ? edge : dark,
        -1,
      )
    }
  }
  // All traversable surfaces have matching walls, even in narrow bent passages.
  for (const key in g.tiles) {
    const [a, b] = key.split(',').map(Number),
      x = a * TILE,
      z = b * TILE
    const room = g.rooms.find((r) => Math.abs(a - r.x) <= r.w && Math.abs(b - r.z) <= r.d)
    const gray = 0.84 + rand() * 0.15
    if (!room && b < 0 && (a * 5 + b * 3) % 4 === 0) pendant(x, z, aura)
    bake(new T.PlaneGeometry(TILE, TILE).rotateX(-pi / 2), x, 0, z, [gray, gray, gray * 1.06], 1, 1, 1)
    const height = room && (room.kind === 'entry' || room.kind === 'vault' || room.wonder != null) ? 15 : 8
    box(x, height - 0.05, z, TILE, 0.1, TILE, dark, false, 0, true)
    for (const [i, [dx, dz]] of dirs.entries()) {
      if (g.tiles[id(a + dx, b + dz)]) continue
      const px = x + dx * (TILE / 2 + 0.13),
        pz = z + dz * (TILE / 2 + 0.13)
      const ang = dx ? pi / 2 : 0
      box(px, height / 2, pz, TILE + 0.01, height, 0.26, rock, false, ang, true)
      for (const [y, h, w, c] of [
        [0.22, 0.44, 0.56, dark],
        [0.5, 0.1, 0.64, edge],
        [4.95, 0.26, 0.54, edge],
        [5.2, 0.22, 0.63, dark],
      ])
        box(px, y, pz, TILE, h, w, c, true, ang)
      const entry = Math.abs(a) <= 2 && b >= -4
      if (decor() < 0.36) rubble(x, z, dx, dz)
      if (entry) {
        if ((dx && b === -2) || (!dx && Math.abs(a) === 1 && b === 1)) windowLight(x, z, dx, dz, ang)
        continue
      }
      if (wallDetail(room?.kind, x, z, dx, dz, ang, Math.abs(a * 7 + b * 13 + i))) continue
      const xx = px - dx * 0.59,
        zz = pz - dz * 0.59
      if ((a * 3 + b * 5 + i) % 7 === 0) windowLight(x, z, dx, dz, ang)
      else if (!room && (a + b + i) % 3 === 0) {
        for (const s of [-1, 1]) {
          box(px + dz * 1.12 * s, 2.26, pz + dx * 1.12 * s, 0.25, 3.44, 0.62, edge, false, ang)
          box(px + dz * 1.12 * s, 3.9, pz + dx * 1.12 * s, 0.34, 0.12, 0.67, gold, true, ang)
        }
        arch(px, 3.91, pz, 0.98, 1.29, 0.54, 9, ang)
        panel(tex.web, px - dx * 0.35, 4.03, pz - dz * 0.35, 2.48, 1.87, 0xcdbaff, ang)
        torch(xx, 2.13, zz, 0.78, g.floor % 2 === 0)
      } else if ((a + b + i * 3) % 6 === 0) torch(xx, 2.1, zz, 0.78)
      else if (rand() < 0.09) banner(xx, 4.9, zz, 1.28, (-i * pi) / 2)
      else if (rand() < 0.19) prop(rand() < 0.5 ? 'bones' : 'candles', xx, zz, 0.52, 0, 0xd4beff)
    }
  }

  for (const s of [-1, 1]) {
    // Processional path into the portal, with small votive lights on each side.
    for (let j = 0; j < 3; j++) {
      const inlay = panel(tex.border, s * 1.62, 0.019, -0.48 - 4.05 * j, 0.45, 4.05, 0xffc57a)
      inlay.rotation.x = -pi / 2
      inlay.material.opacity = 0.67
      inlay.renderOrder = -2
    }
    for (let j = 0; j < 3; j++) {
      const x = s * (2.05 + 0.28 * j),
        z = -1.77 - 0.16 * j
      ring(x, 0.12, z, 0.24, 0.24, dark, 6)
      ring(x, 0.24, z, 0.22, 0.04, gold, 6)
      prop('candles', x, z, 0.35 + 0.14 * j, 0.25)
    }
    pendant(s * 2.62, -6.94, aura)
    pillar(4.5 * s, -6.16, 1.08)
    pillar(4.5 * s, -11.43, 1)
    pillar(4.5 * s, 2.57, 1.05)
    torch(4.5 * s, 2.03, -5.27, 1.14)
    torch(4.5 * s, 2.3, 1.81, 0.85)
    banner(s * 3.26, -10.02, 6.26, 1.5)
    banner(s * 6.72, -4.08, 5.15, 1.68, pi / 2)
    arch(4.5 * s, 4.98, -8.79, 1.97, 2.62, 0.9, 13, pi / 2)
    arch(4.5 * s, 4.6, -1.8, 3.65, 4.37, 1, 19, pi / 2)
    // Gold-banded columns frame the exit.
    for (const [y, r, h, c] of [
      [0.62, 0.51, 1.24, dark],
      [1.22, 0.52, 0.18, edge],
      [1.41, 0.39, 0.14, gold],
      [2.28, 0.31, 1.67, edge],
      [3.14, 0.42, 0.14, gold],
      [3.26, 0.49, 0.18, rock],
    ])
      ring(2.02 * s, y, -12.06, r, h, c)
    torch(s * 2.06, 1.45, -11.48, 0.9, true)
    prop('crystal', s * 3.64, -5.05, s === 1 ? 1.32 : 1.22)
    prop('crystal', s * 5.39, -6.16, 1.35)
    prop('crystal', s * 2.94, -11.19, 0.86)
    prop('candles', s * 3.33, -4.8, 0.49)
    prop('candles', s * 1.75, -10.5, 0.62)
    prop('bones', s * 2.74, -4.28, 0.39, 0, 0xb5a2d9)
    prop('bones', s * 5.47, -9.17, 0.49, 0, 0xb5a2d9)
    torch(s * 6.36, 2.6, -9.42, 0.82)
    chain(s * 4.48, 5.46, s * 0.02, 6.88, -10.48, 1.48)
    chain(s * 4.5, 5.65, s * 1.9, 7.73, -7.6, 1.6)
  }
  arch(0, 4.67, -6.16, 3.87, 4.49, 1.14, 21)
  arch(0, 4.67, -6.16, 3.79, 3.89, 1.19, 21, 0, true)
  arch(0, 3.29, -12.07, 1.72, 2.36, 0.95, 15)
  arch(0, 3.29, -12.07, 1.65, 1.76, 1, 15, 0, true)
  for (let i = 0; i < 3; i++)
    box(0, 0.095 + i * 0.17, -11.75 - i * 0.29, 4.55 - i * 0.42, 0.19, 1.63 - i * 0.31, edge)
  box(0, 2.1, -12.35, 3.4, 3.2, 0.22, dark, true)
  const gate = add(new T.Mesh(new T.CircleGeometry(1.7, 64), vortex(depth)), 0, 2.78, -12.18)
  gate.scale.y = 1.26
  const sigil = panel(tex.seal, 0, 2.79, -12.14, 3.23, 3.23, 0xffcbff)
  sigil.material.opacity = g.boss ? 0.32 : 0.87
  sigil.material.blending = T.AdditiveBlending
  spinners.push(sigil)
  glow(0, 2.8, -11.95, 8.2, aura, 0.34)
  light(0, 2, -10.85, g.floor === 1 ? violet : ambient, 21)
  const circle = panel(tex.seal, 0, 0.025, -5.6, 5.32, 5.32, aura)
  circle.rotation.x = -pi / 2
  circle.material.blending = T.AdditiveBlending
  circle.material.opacity = 0.6
  circle.renderOrder = -1
  light(0, 0.56, -5.6, themes[depth - 1], 4.4)
  for (const room of g.rooms.slice(1)) {
    const x = room.x * TILE,
      z = room.z * TILE
    const px = (room.w + 0.24) * TILE,
      pz = (room.d + 0.23) * TILE
    if (roomTone[room.kind]) {
      const [tint, color] = roomTone[room.kind]
      pendant(x, z, tint)
      if (room.kind === 'crypt' || room.kind === 'roost') {
        for (const s of [-1, 1])
          panel(tex.web, x + s * (px - 1.55), 4.4, z - pz, 3.3, 2.45, 0xc0ace4, s > 0 ? pi : 0)
      }
      const spring = room.kind === 'spring'
      const roost = room.kind === 'roost'
      const mark = panel(tex.seal, x, 0.024, z, spring ? 5.4 : 3.9, spring ? 5.4 : 3.9, tint)
      mark.rotation.x = -pi / 2
      mark.material.blending = T.AdditiveBlending
      mark.material.opacity = 0.63
      light(x, 1.78, z, color, roost ? 3 : 8.8)
      // Keep room ornaments off all paths, even around a clipped corner.
      if (room.shape === 'hall' || room.shape === 'cloister') {
        for (const sign of [-1, 1]) {
          pillar(x + sign * px, z - pz, 0.66)
          torch(x + sign * (px - 0.62), 1.94, z - pz + 0.58, 0.85, spring)
          prop(roost ? 'bones' : 'candles', x + sign * px, z + pz, 0.74)
        }
      }
      if (spring) {
        ring(x, 0.1, z, 1.18, 0.2, dark, 16)
        ring(x, 0.235, z, 1.08, 0.07, gold, 16)
        ring(x, 0.329, z, 0.99, 0.13, [0.23, 1.9, 2.2], 16)
        glow(x, 0.57, z, 3.4, 0x1bffea, 0.67)
        for (const sign of [-1, 1]) torch(x + sign * 1.5, 1.57, z, 0.8, true)
      } else if (room.kind === 'forge') {
        box(x, 0.235, z, 1.55, 0.47, 0.9, dark, true)
        box(x, 0.63, z, 0.82, 0.47, 0.7, dark, true)
        box(x, 0.97, z, 1.66, 0.29, 0.86, edge, true)
        box(x, 1.14, z, 1.71, 0.06, 0.9, gold, true)
        glow(x, 1.28, z, 2.7, 0xff5415, 0.61)
      } else if (roost) {
        chain(x - px, 5.68, x + px, 5.8, z, 1.2)
        chain(x - px, 5.22, x + px, 5.64, z - 0.42, 2.3)
      } else if (room.kind === 'treasury') {
        for (let j = 0; j < 3; j++)
          ring(x, 0.12 + 0.16 * j, z, 1.17 - 0.18 * j, 0.17, j === 1 ? gold : edge)
        glow(x, 0.68, z, 3.3, 0xffbb48, 0.54)
      }
      continue
    }
    for (const s of [-1, 1]) {
      pillar(x + px * s, z - pz, 0.78)
      torch(x + (px - 0.54) * s, 2.1, z - pz + 0.55, 0.94)
      prop('crystal', x + px * s, z + pz, 1.24)
      prop('candles', x + (px - 1.28) * s, z - pz, 0.68)
    }
    const shrine = room === g.rooms[1]
    if (shrine) {
      arch(x, 3.54, z - pz, 2.53, 3.2, 0.84, 17)
      for (const s of [-1, 1]) {
        banner(x + 2.75 * s, z - pz + 0.1, 5.54, 1.51)
        prop('crystal', x + s * 1.95, z - pz, 1.78)
        prop('bones', x + s * 1.62, z - pz + 0.84, 0.45, 0, 0xcbb6e5)
        prop('candles', x + s * 1.18, z - pz + 0.84, 0.66)
      }
      const star = panel(tex.seal, x, 3.14, z - pz + 0.01, 4.89, 4.89, aura)
      star.material.blending = T.AdditiveBlending
      spinners.push(star)
      glow(x, 2.85, z - pz + 0.14, 9, aura, 0.58)
      light(x, 3, z - pz + 1, ambient, 17)
    }
    const mark = panel(tex.seal, x, 0.022, z, shrine ? 7 : 4, shrine ? 7 : 4, aura)
    mark.rotation.x = -pi / 2
    mark.material.opacity = 0.53
    light(x, 2, z, themes[depth - 1], 7)
  }
  // Retain each fixture's own opacity, including dim glows and light shafts.
  const fixtures = meshes
    .filter((m) => m.material.transparent && m.position.y > 0.1)
    .map((m) => ({ m, opacity: m.material.opacity }))
  for (const trap of g.traps || []) {
    const x = trap.x * TILE,
      z = trap.z * TILE
    const mark = panel(tex.rune, x, 0.06, z, 2.42, 2.42)
    mark.rotation.x = -pi / 2
    const warning = billboard(tex.rune, x, 0.56, z, 0.65, 0.65)
    const fire = glow(x, 0.21, z, 2.64, 0xff2411, 0.48)
    runes.push({ trap, mark, warning, fire })
  }
  const nave = cathedral(g, tex, { add, box, ring, arch, glow, light, panel, prop, gold, dark, edge, aura })
  const showTerrain = terrainView(g, add)
  const showLandmarks = buildLandmarks(g, tex, { add, panel, glow, ring })
  const marks = g.units
    .filter((u) => u.boss || ['seer', 'dragon'].includes(u.type))
    .flatMap((unit) =>
      Array.from({ length: unit.boss ? 12 : unit.type === 'dragon' ? 6 : 1 }, (_, index) => {
        const ring = panel(tex.rune, 0, 0.085, 0, 2.75, 2.75, 0xff7668)
        ring.rotation.x = -pi / 2
        return { unit, ring, index }
      }),
    )
  function addPickup(item) {
    // Reuse a collected sprite when the same vial or scroll is set down again.
    const old =
      (item.label || item.gear) &&
      pickups.find(
        (p) =>
          p.item.gear?.id === item.gear?.id &&
          p.item.label === item.label &&
          p.item.ward === item.ward &&
          !g.loot.includes(p.item),
      )
    if (old) {
      old.item = item
      for (const part of [old.sprite, old.shine, old.shade]) {
        part.position.x = item.x * TILE
        part.position.z = item.z * TILE
      }
      return
    }
    const x = item.x * TILE,
      z = item.z * TILE,
      box = item.type === 'chest',
      key = item.type === 'key' || item.type === 'errand'
    const forge = item.type === 'sword',
      spring = item.type === 'spring'
    const raised = box && g.rooms.some((r) => r.kind === 'treasury' && r.x === item.x && r.z === item.z)
    const size = item.type === 'relic' ? 1.68 : box ? 1.05 : key ? 1.18 : forge ? 1.5 : 0.78
    const sprite = prop(
      item.type === 'relic'
        ? 'relic' + g.road.site
        : spring
          ? 'frost'
          : item.gear
            ? 'item-' + item.gear.slot
            : item.label || item.type,
      x,
      z,
      size,
      box ? (raised ? 0.46 : 0) : forge ? 1.32 : 0.74,
    )
    const shine = glow(
      x,
      0.6,
      z,
      item.type === 'relic' ? 5 : box ? 2.68 : 2.14,
      item.type === 'potion'
        ? 0xff164b
        : item.label || item.type === 'coffer'
          ? 0xdb73ff
          : item.type === 'ration'
            ? 0x9fff69
            : spring
              ? 0x2affed
              : 0xffad12,
      0.38,
    )
    const shade = item.ward
      ? panel(tex.seal, x, 0.08, z, 2.7, 2.7, 0x56ffff)
      : shadow(x, z, box ? 1.72 : 1.16)
    if (item.ward) shade.rotation.x = -pi / 2
    pickups.push({ sprite, shine, shade, item, y: sprite.position.y })
  }
  g.loot.forEach(addPickup)
  for (const chunk of opaque.values()) {
    add(new T.Mesh(mergeGeometries(chunk), stone), 0, 0, 0)
    for (const geo of chunk) geo.dispose()
  }
  opaque.clear()
  return {
    illuminate(kind, origin) {
      if (!spellLights[kind]) return
      flare.color = spellLights[kind]
      flare.x = origin.x
      flare.z = origin.z
      flare.power = kind === 'swing' ? 6 : kind === 'goldstorm' ? 32 : 17
    },
    lift: elevator.lift,
    pickups,
    addPickup,
    burn,
    update(t, cam, player, linear = false) {
      stone.uniforms.linearPass.value = Number(linear)
      if (player) stone.uniforms.hero.value.copy(player)
      else stone.uniforms.hero.value.y = -1
      for (const { m, opacity } of fixtures) m.material.opacity = opacity
      flare.power = t === 0 ? 0 : flare.power * Math.exp(-Math.max(0, t - previous) * 6)
      previous = t
      const u = stone.uniforms
      const range = visionRange(g)
      showLandmarks(t, range)
      showTerrain(t, range)
      nave(t, player, range)
      elevator.update(t, range)
      u.sight.value = Math.min(range, 100) * TILE
      u.traveler.value.set(g.x * TILE, g.z * TILE)
      u.time.value = t
      const slime = g.units.find(
        (u) => u.type === 'slime' && Math.hypot(u.x * TILE - cam.x, u.z * TILE - cam.z) < 9,
      )
      const chest = g.loot.find(
        (u) => u.type === 'chest' && Math.hypot(u.x * TILE - cam.x, u.z * TILE - cam.z) < 9,
      )
      for (const [l, item] of [
        [acid, slime],
        [treasure, chest],
      ]) {
        l.power = item ? 2.14 : 0
        if (item) {
          l.x = item.x * TILE
          l.z = item.z * TILE + 0.18
        }
      }
      for (const a of lights) a.d = !a.power ? 1e5 : (a.x - cam.x) ** 2 + (a.z - cam.z) ** 2
      lights.sort((a, b) => a.d / Math.sqrt(a.power + 0.01) - b.d / Math.sqrt(b.power + 0.01))
      for (let i = 0; i < u.lights.value.length; i++) {
        const l = lights[i]
        u.lights.value[i].set(l.x, l.y, l.z, l.power)
        u.colors.value[i].set(...l.color)
      }
      for (const [i, w] of shafts.entries()) w.material.opacity = 0.32 + 0.11 * Math.sin(t * 1.42 + i)
      for (const [i, o] of pendants.entries()) {
        o.position.y = 5.64 + 0.075 * Math.sin(t * 2.34 + i)
        o.rotation.y = t * 1.2 + i
      }
      gate.material.uniforms.time.value = t
      gate.material.uniforms.open.value = Number(g.key)
      for (const [i, { fire, cold }] of flames.entries()) {
        fire.material.map = (cold ? tex.blueFire : tex.fire)[(Math.floor(t * 12) + i * 4) % 9]
      }
      for (const [i, { obj, intensity }] of glowing.entries())
        obj.material.opacity = intensity * (1 + 0.085 * Math.sin(t * 5 + i))
      if (player) {
        const dx = cam.x - player.x,
          dz = cam.z - player.z
        const length2 = dx * dx + dz * dz
        for (const { m } of fixtures) {
          const x = m.position.x - player.x,
            z = m.position.z - player.z
          const along = Math.min(1, Math.max(0, (x * dx + z * dz) / length2))
          const gap2 = (x - along * dx) ** 2 + (z - along * dz) ** 2
          m.material.opacity *= T.MathUtils.smoothstep(gap2, 0.42, 1.24)
        }
      }
      for (const obj of spinners) obj.rotation.z = t * 0.16
      for (const { trap, mark, warning, fire } of runes) {
        mark.visible =
          warning.visible =
          fire.visible =
            g.traps.includes(trap) && (!trap.hidden || trueSight(g)) && distance(g, trap) <= range
        warning.position.y = 0.58 + 0.09 * Math.sin(t * 3)
      }
      for (const { unit, ring, index } of marks) {
        const point = unit.mark?.line?.[index] || (!index && unit.mark)
        ring.visible = !!point && distance(g, point) <= range && unit.hp > 0
        if (ring.visible) {
          ring.position.set(point.x * TILE, 0.085, point.z * TILE)
          ring.rotation.z = t * 1.4
        }
      }
      for (const { sprite, shine, shade, item, y } of pickups) {
        shade.visible = g.loot.includes(item) && distance(g, item) <= range
        sprite.visible = shine.visible = shade.visible && (item.x !== g.x || item.z !== g.z)
        if (item.type !== 'chest') sprite.position.y = y + Math.sin(t * 2.8) * 0.09
      }
    },
    dispose() {
      stone.dispose()
      for (const mesh of meshes) {
        scene.remove(mesh)
        if (mesh.isInstancedMesh) mesh.dispose()
        if (!mesh.isSprite) mesh.geometry.dispose()
        if (mesh.material !== stone) mesh.material.dispose()
      }
    },
  }
}
