import * as T from 'three'
import { rand, textures } from './assets'
import { u } from './lighting'
import type { World } from '../world/builder'

export function weather(world: World) {
  const count = 9200
  const rainGeo = new T.BufferGeometry(),
    r = []
  for (let i = 0; i < count; i++) {
    const x = rand() * 24,
      y = rand() * 14,
      z = rand() * 24
    r.push(x, y, z, x, y, z)
  }
  rainGeo.setAttribute('position', new T.Float32BufferAttribute(r, 3))
  const rain = new T.LineSegments(
    rainGeo,
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { time: u.time },
      vertexShader: `
  uniform float time;
  varying float a;
  void main(){
   vec3 p=position;
   float t=float(gl_VertexID%2);
   p.y=mod(p.y-time*(8.4+3.*fract(p.x)),14.);
   p.x+=.6*time;
   p.xz=mod(p.xz-cameraPosition.xz+12.,24.)-12.+cameraPosition.xz;
   float d=distance(p,cameraPosition);
   a=(1.-t)*smoothstep(.4,2.,d)*(1.-smoothstep(8.,12.,d))*(.023+.196*fract(position.z));
   if(abs(p.x)>5.92&&abs(p.x)<16.&&p.y<3.)a=0.;
 if(p.x>65.||(abs(p.x+40.)<8.&&abs(p.z-33.)<6.)||(abs(p.x+42.)<7.&&abs(p.z+4.)<5.)||(abs(p.x-44.5)<6.5&&abs(p.z+40.)<5.))a=0.;
   if((p.x<-45.45&&p.z>2.45&&p.z<9.06&&p.y<8.5)||(p.x>45.4&&p.z>18.95&&p.z<26.05&&p.y<5.)
   ||(p.y<3.22&&((abs(p.x+25.)<3.12&&abs(p.z-11.3)<1.86)||(abs(p.x+36.)<3.15&&abs(p.z-17.4)<2.35))))a=0.;
   p+=t*vec3(-.017,.11+.13*fract(position.y),0.);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
      fragmentShader:
        'varying float a;void main(){gl_FragColor=vec4(.55,.76,.98,a);}',
    }),
  )
  rain.frustumCulled = false
  rain.layers.set(1)
  world.scene.add(rain)
  const steam = new T.Group()
  for (const [x, y, z] of world.vents) {
    const mat = new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { time: u.time, noise: { value: textures.noise } },
      vertexShader: `
    varying vec2 v;
    void main(){
     v=uv; vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
     center.xy+=position.xy*vec2(2.4,2.95);
     gl_Position=projectionMatrix*center;
    }`,
      fragmentShader: `
    varying vec2 v;uniform sampler2D noise; uniform float time;
    void main(){
     vec2 q=v;
     q.y-=time*.21;
     float f=texture2D(noise,q*.7).r+.49*texture2D(noise,q*1.67-vec2(.06*time,0.)).r;
     float x=v.x-.5-(f-.72)*.32*v.y-.12*v.y;
     float t=1.-smoothstep(.0,.11+v.y*.35,abs(x));
     gl_FragColor=vec4(.48,.65,.76,t*max(f-.52,0.)*pow(1.-v.y,1.9)*.81);
    }`,
    })
    const plume = new T.Mesh(new T.PlaneGeometry(), mat)
    plume.position.set(x, y + 1.45, z)
    plume.layers.set(1)
    plume.geometry.boundingSphere = new T.Sphere(new T.Vector3(), 2.3)
    steam.add(plume)
  }
  world.scene.add(steam)
  const haloGeo = new T.InstancedBufferGeometry().copy(
    new T.PlaneGeometry() as unknown as T.InstancedBufferGeometry,
  )
  const pos = [],
    rgb = []
  for (const [x, y, z, c, size] of world.halos) {
    pos.push(x, y, z, size)
    const light = new T.Color(c)
    rgb.push(light.r, light.g, light.b)
  }
  haloGeo.instanceCount = world.halos.length
  haloGeo.setAttribute(
    'place',
    new T.InstancedBufferAttribute(new Float32Array(pos), 4),
  )
  haloGeo.setAttribute(
    'hue',
    new T.InstancedBufferAttribute(new Float32Array(rgb), 3),
  )
  const halos = new T.Mesh(
    haloGeo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
   attribute vec4 place; attribute vec3 hue;
   varying vec3 c; varying vec2 st;
   void main(){
    vec4 p=viewMatrix*vec4(place.xyz,1.);
    c=hue*smoothstep(.15,2.,-p.z)*exp(.022*p.z);st=uv-.5;
    p.xy+=position.xy*place.w;gl_Position=projectionMatrix*p;
   }`,
      fragmentShader: `
   varying vec3 c; varying vec2 st;
   void main(){float r=length(st);gl_FragColor=vec4(c,.136*pow(max(0.,1.-r*2.),3.));}
  `,
    }),
  )
  halos.frustumCulled = false
  world.scene.add(halos)
  return { rain, steam, halos }
}
