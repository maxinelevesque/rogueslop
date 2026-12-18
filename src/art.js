// Small pixel canvases supply the architectural details and moving light sources.
import * as T from 'three'

export function canvasMap(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'), w, h)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.magFilter = T.NearestFilter
  return texture
}
export function halo() {
  const t = canvasMap(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [r, a] of [
      [0, 1],
      [0.12, 0.72],
      [0.32, 0.36],
      [0.6, 0.12],
      [1, 0],
    ])
      g.addColorStop(r, 'rgba(255,255,255,' + a + ')')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  t.magFilter = T.LinearFilter
  return t
}
function line(c, color, width, ...points) {
  c.beginPath()
  c.lineWidth = width
  c.strokeStyle = color
  for (const [x, y] of points) c.lineTo(x, y)
  c.stroke()
}
export function standard() {
  return canvasMap(80, 176, (c) => {
    const colors = [
      '#310b41',
      '#6c1252',
      '#910f52',
      '#591048',
      '#81104e',
      '#af1657',
      '#661145',
      '#8e1347',
      '#340934',
    ]
    const g = c.createLinearGradient(0, 0, 80, 0)
    colors.forEach((v, i) => g.addColorStop(i / 8, v))
    c.fillStyle = g
    c.beginPath()
    c.moveTo(2, 0)
    c.lineTo(78, 0)
    c.lineTo(78, 141)
    c.lineTo(74, 138)
    c.lineTo(73, 146)
    c.lineTo(62, 156)
    c.lineTo(64, 137)
    c.lineTo(58, 149)
    c.lineTo(40, 176)
    c.lineTo(26, 156)
    c.lineTo(20, 129)
    c.lineTo(21, 152)
    c.lineTo(12, 146)
    c.lineTo(9, 124)
    c.lineTo(7, 142)
    c.lineTo(2, 135)
    c.fill()
    c.clip()
    const gold = '#f9ba63',
      shadow = '#ad514c'
    for (const x of [6, 74]) {
      line(c, gold, 2, [x, 0], [x, 131], [40, 165])
      line(c, shadow, 1, [x, 0], [x, 135], [40, 169])
      for (let j = 5; j < 130; j += 9) {
        c.fillStyle = gold
        c.fillRect(x - 1, j, 3, 3)
      }
    }
    for (let i = 0; i < 2; i++) {
      c.save()
      if (i) {
        c.translate(80, 0)
        c.scale(-1, 1)
      }
      line(c, gold, 2, [11, 68], [40, 48], [69, 68], [40, 88], [11, 68])
      line(
        c,
        gold,
        2,
        [15, 68],
        [26, 61],
        [40, 58],
        [54, 61],
        [65, 68],
        [54, 75],
        [40, 79],
        [26, 75],
        [15, 68],
      )
      line(c, gold, 2, [20, 49], [30, 51], [40, 25], [50, 51], [60, 49])
      line(c, gold, 2, [20, 87], [30, 85], [40, 111], [50, 85], [60, 87])
      line(c, gold, 2, [40, 110], [40, 136])
      line(c, gold, 2, [40, 117], [34, 126], [40, 135], [46, 126], [40, 117])
      for (const [x, y] of [
        [15, 41],
        [21, 101],
        [29, 32],
        [40, 16],
        [40, 144],
      ]) {
        c.fillStyle = gold
        c.fillRect(x - 1, y - 3, 2, 6)
        c.fillRect(x - 2, y - 1, 4, 2)
      }
      c.restore()
    }
    c.fillStyle = '#ffcf6f'
    c.beginPath()
    c.arc(40, 68, 10, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#4c1031'
    c.beginPath()
    c.ellipse(40, 68, 3, 9, 0, 0, Math.PI * 2)
    c.fill()
    const shade = c.createLinearGradient(0, 0, 0, 176)
    shade.addColorStop(0, '#16091eaa')
    shade.addColorStop(0.3, '#11071f00')
    shade.addColorStop(1, '#200a2855')
    c.fillStyle = shade
    c.fillRect(0, 0, 80, 176)
  })
}
export function seal() {
  return canvasMap(320, 320, (c) => {
    c.translate(160, 160)
    const gold = '#ffe6a9'
    c.strokeStyle = gold
    for (const [radius, w] of [
      [147, 1],
      [141, 3],
      [115, 2],
      [110, 1],
      [85, 1],
      [47, 1],
    ]) {
      c.lineWidth = w
      c.beginPath()
      c.arc(0, 0, radius, 0, Math.PI * 2)
      c.stroke()
    }
    for (let i = 0; i < 32; i++) {
      c.rotate(Math.PI / 16)
      line(c, gold, 2, [-4, 121], [-4, 135], [4, 130], [0, 126], [5, 121])
      if (i % 2) line(c, gold, 1, [0, 121], [0, 137], [-5, 129])
      if (i % 4 === 0) {
        line(c, gold, 2, [0, 110], [85, -72], [-106, 22], [106, 22], [-85, -72], [0, 110])
        c.fillStyle = gold
        c.fillRect(-3, 138, 6, 6)
      }
    }
  })
}
export function fireFrames() {
  return Array.from({ length: 9 }, (_, i) =>
    canvasMap(30, 52, (c) => {
      const t = (i * Math.PI * 2) / 9
      for (let x = 0; x < 30; x++)
        for (let y = 0; y < 52; y++) {
          const h = 1 - y / 52
          const f = Math.abs(x - 15 - h * (4 * Math.sin(t + h * 8) + 3 * Math.sin(h * 19 + t * 2))) / 14
          const v =
            1 -
            f -
            0.92 * h +
            0.13 * Math.sin(t * 2 - y * 0.51 + x * 0.32) +
            0.11 * Math.cos(x * 1.55 + t * 2 + y * 0.17) -
            Math.pow(1 - h, 19) * 0.5
          if (v < 0.069 || y > 50) continue
          c.fillStyle =
            v < 0.19
              ? '#ff3c0a'
              : v < 0.33
                ? '#ff7a0a'
                : v < 0.49
                  ? '#ffbe13'
                  : v < 0.57
                    ? '#fff389'
                    : '#fffde5'
          c.fillRect(x, y, 1, 1)
        }
    }),
  )
}
export function vortex(floor) {
  return new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, open: { value: 0 }, depth: { value: floor } },
    vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
    varying vec2 v;
    uniform float time,open,depth;
    void main(){
      vec2 p=(floor(v*192.)/192.-.5)*2.;
      float d=length(p), a=atan(p.y,p.x);
      float t=time*.6;
      float wave=0.;
      for(int i=1;i<=4;i++) {
        float k=float(i);
        wave+=sin(4.*a*k+15.*d*k-t*3.+sin(a*3.+d*8.+t)*2.)/(3.*k);
      }
      float r=d+.06*wave;
      float band=.6+.4*sin(18.*r+a*2.-t*4.);
      vec3 col=vec3(.03,.008,.16)+vec3(.41,.039,.89)*(.65+wave)*(.5+r)*band;
      col+=vec3(.52,.14,1.)*pow(r,3.)+vec3(.16,.04,.44)*pow(1.-d,3.);
      col+=vec3(.6,.45,.65)*smoothstep(.82,.96,r);
      if(depth>4.5) {
        float iris=1.-smoothstep(.24,.8,d);
        col=mix(col,vec3(1.,.22+.55*wave,.008),iris);
        col*=smoothstep(.18,.21,length(p*vec2(4.,.37)));
      } else if(depth>3.5)col=col.bgr*vec3(1.,.55,.53);
      else if(depth>2.5)col=col.grb*vec3(.48,1.4,1.);
      else if(depth>1.5)col=col.brg;
      col=mix(col,vec3(.04,col.b+.35,col.r+.29),open);
      gl_FragColor=vec4(col,1.);
    }`,
  })
}
