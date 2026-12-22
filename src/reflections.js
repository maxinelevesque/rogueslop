import * as T from 'three'

// Reflect the lit frame by marching in view space from upward-facing stone.
// Depth rejection and a soft edge fade suppress silhouettes outside the view.
export function polishedStone(renderer) {
  let buffer
  const screen = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    size = new T.Vector2()
  const mat = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      image: { value: null },
      depthMap: { value: null },
      projection: { value: null },
      unproject: { value: null },
      world: { value: null },
      time: { value: 0 },
      strength: { value: 0 },
    },
    vertexShader: `varying vec2 coord;
 void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 coord;
 uniform sampler2D image,depthMap;
 uniform mat4 projection,unproject,world;
 uniform float time,strength;
 vec3 viewAt(vec2 p){
  vec4 q=unproject*vec4(2.*p-1.,2.*texture2D(depthMap,p).r-1.,1.);
  return q.xyz/q.w;
 }
 void main(){
   vec3 p=viewAt(coord),n=normalize(cross(dFdx(p),dFdy(p)));
   vec3 src=texture2D(image,coord).rgb;
   vec3 w=(world*vec4(p,1.)).xyz;
   if(abs(w.y)<.12&&abs((mat3(world)*n).y)>.87&&p.z> -18.){
    vec3 d=reflect(normalize(p),n);
    d.x+=.009*sin(8.*w.z+time*2.);
    vec3 ray=p+vec3(0.,.04,0.);
    for(int j=0;j<14;j++){
      float stepSize=.17+.07*float(j);
      ray+=d*stepSize;
      vec4 v=projection*vec4(ray,1.);
      vec2 uv2=.5+.5*v.xy/v.w;
      float edge=max(abs(uv2.x-.5),abs(uv2.y-.5));
      if(edge>=.5||v.w<=0.)break;
      float gap=viewAt(uv2).z-ray.z;
      if(gap>0.&&gap<stepSize*1.8){
        vec3 reflected=texture2D(image,uv2).rgb;
        src+=reflected*strength*(1.-smoothstep(.32,.50,edge))*(1.-.65*abs(dot(n,normalize(p))));
        break;
      }
    }
   }
   gl_FragColor=vec4(src,1.);
   #include <colorspace_fragment>
 }`,
  })
  screen.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat))
  return (scene, eye, t, enabled, wet) => {
    if (!enabled) {
      if (buffer) {
        buffer.dispose()
        buffer = null
      }
      renderer.render(scene, eye)
      return
    }
    renderer.getDrawingBufferSize(size)
    if (!buffer || buffer.width !== size.x || buffer.height !== size.y) {
      buffer?.dispose()
      buffer = new T.WebGLRenderTarget(size.x, size.y, { depthTexture: new T.DepthTexture(size.x, size.y) })
    }
    const u = mat.uniforms
    u.image.value = buffer.texture
    u.depthMap.value = buffer.depthTexture
    u.projection.value = eye.projectionMatrix
    u.unproject.value = eye.projectionMatrixInverse
    u.world.value = eye.matrixWorld
    u.time.value = t
    u.strength.value = wet ? 0.32 : 0.17
    renderer.setRenderTarget(buffer)
    renderer.render(scene, eye)
    renderer.setRenderTarget(null)
    renderer.render(screen, camera)
  }
}
