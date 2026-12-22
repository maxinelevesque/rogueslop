import * as T from 'three'
import { random } from './generate.js'
import { TILE } from './camera.js'

// A moving lift carries the camera and the whole party through the entry nave.
// The first voluntary action cancels the ride. No animation consumes a turn.
export function passage(g, add, tex) {
  const mirror = g.side?.slot === 'mirror'
  const randomize = random(g.seed ^ Math.imul(g.floor, 713911))
  const metal = new T.MeshBasicMaterial({ color: mirror ? 0x791e54 : 0x5d414a })
  const plate = add(new T.Mesh(new T.CylinderGeometry(1.72, 1.58, 0.24, 12), metal), 0, -0.12, 0)
  const inlay = add(
    new T.Mesh(
      new T.CircleGeometry(1.6, 12),
      new T.MeshBasicMaterial({
        color: mirror ? 0xff506e : 0xffbc43,
        map: tex.seal,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
    0,
    0,
    0,
  )
  inlay.rotation.x = -Math.PI / 2
  const pillars = add(
    new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ color: 0xb58f69 }), 32),
    0,
    0,
    0,
  )
  const piece = new T.Object3D()
  for (let i = 0; i < 32; i++) {
    const a = ((i % 4) * Math.PI) / 2 + Math.PI / 4
    piece.position.set(1.54 * Math.cos(a), 0.3 + Math.floor(i / 4) * 0.62, 1.54 * Math.sin(a))
    piece.rotation.set(0, i % 2 ? Math.PI / 3 : 0, 0)
    piece.scale.set(0.062, 0.58, 0.062)
    piece.updateMatrix()
    pillars.setMatrixAt(i, piece.matrix)
  }
  let height = 0
  const lift = (rise) => {
    height = rise
    plate.visible = inlay.visible = pillars.visible = rise > 0.01
    plate.position.set(g.x * TILE, rise - 0.12, g.z * TILE)
    inlay.position.copy(plate.position)
    inlay.position.y += 0.135
    pillars.position.copy(inlay.position)
  }
  lift(0)
  const rain = mirror || g.road?.site === 3
  const up = g.road?.site === 2 || mirror
  const falls = up || rain
  let drops
  if (falls) {
    // Both ends carry the same phase. The shader moves the whole streak in
    // one draw call, even where hundreds fall on each side of the gate.
    const coords = [],
      endpoints = []
    for (let i = 0; i < 680; i++) {
      const sheet = up && (!rain || i % 2 === 0)
      const x = sheet ? (i % 4 < 2 ? -1 : 1) * (4.9 + randomize() * 0.57) : randomize() * 17 - 8.5
      const z = sheet ? -3 + randomize() * 4.3 : randomize() * 18 - 12
      const phase = randomize()
      for (const end of [0, 1]) {
        coords.push(x, phase, z)
        endpoints.push(end, Number(sheet))
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
    geo.setAttribute('ends', new T.Float32BufferAttribute(endpoints, 2))
    drops = add(
      new T.LineSegments(
        geo,
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
          uniforms: { clock: { value: 0 } },
          vertexShader: `attribute vec2 ends; uniform float clock; varying vec4 hue;
       void main(){
         float sheet=ends.y;
         float h=fract(position.y+clock*mix(-.72,.49,sheet));
         vec3 pos=vec3(position.x+.12*sheet*sin(15.*h+position.z),h*11.+ends.x*mix(.21,.82,sheet),position.z);
         hue=mix(vec4(1.,.025,.081,.46),vec4(.16,.73,1.,.34),sheet);
         hue.a*=smoothstep(.0,.08,h)*(1.-smoothstep(.77,1.,h));
         gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
       }`,
          fragmentShader: `varying vec4 hue;void main(){gl_FragColor=hue;}`,
        }),
      ),
      0,
      0,
      0,
    )
    drops.frustumCulled = false
  }
  return {
    lift,
    update(t, range) {
      if (drops) {
        drops.visible = !!t && range > 4 && Math.hypot(g.x, g.z) < 7
        drops.material.uniforms.clock.value = t
      }
      if (height) inlay.rotation.z = t * 0.4
    },
  }
}
