import * as T from 'three'
import { textures } from './assets'
import { u } from './lighting'
const vertexShader = `
varying vec3 P,N,tint;
varying vec2 vUv;
uniform vec3 dye;
void main(){
 mat4 m=modelMatrix;
 tint=dye;
 #ifdef USE_INSTANCING
 m=m*instanceMatrix;
 tint*=instanceColor;
 #endif
 vec3 n=normal;
 mat3 M=mat3(m);
 n/=vec3(dot(M[0],M[0]),dot(M[1],M[1]),dot(M[2],M[2]));
 N=normalize(M*n);
 P=(m*vec4(position,1.)).xyz;vUv=uv;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const fragmentShader = `
varying vec3 P,N,tint;
varying vec2 vUv;
uniform sampler2D diffuseMap,nMap,ormMap,lights,shade,mirror,shadowTex,noiseTex,panorama;
uniform mat4 shadowMatrix;
uniform vec4 crop;
uniform vec4 flash;
uniform vec2 resolution;
uniform float time,fog,emission,roughness,metal,texScale,strength,reflectOn,rainOn,shadows,shadowStep;
float sat(float v){return clamp(v,0.,1.);}
float visibility(){
 if(shadows<.5)return 1.;
 vec4 t=shadowMatrix*vec4(P+N*.035,1.);
 vec3 p=t.xyz*.5+.5;
 if(any(greaterThan(abs(p-.5),vec3(.497))))return 1.;
 float a=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  a+=smoothstep(-.002,.002, texture2D(shadowTex,p.xy+vec2(float(i),float(j))*shadowStep*1.35).r-p.z+.0005);
 }
 return a/9.;
}
vec3 fogged(vec3 rgb,float d){
 float up=sat(P.y*.042);
 vec3 air=mix(vec3(.019,.059,.087),vec3(.026,.079,.13),up);
 float f=d*(.013-up*.004)*fog;
 return mix(rgb,air,1.-exp(-f*(.36+f)));
}
vec3 perturb(vec3 n,vec2 uv,vec3 norm){
 vec3 px=dFdx(P),py=dFdy(P);
 vec2 a=dFdx(uv),b=dFdy(uv);
 vec3 r=cross(py,n),s=cross(n,px);
 vec3 t=r*a.x+s*b.x, v=r*a.y+s*b.y;
 float inv=inversesqrt(max(max(dot(t,t),dot(v,v)),1.e-12));
 return normalize(mat3(t*inv,v*inv,n)*norm);
}
vec3 fresnel(vec3 f,float v){return f+(1.-f)*pow(1.-v,5.);}
vec3 local(vec3 n,vec3 v,vec3 albedo,float r,float m,vec3 f0){
 float nv=max(.05,dot(n,v)),alpha=r*r,a2=alpha*alpha,k=(r+1.)*(r+1.)*.125;
 vec3 light=vec3(0.);
 ivec2 cell=ivec2(clamp(floor(P.xz*.5)+vec2(48.,32.),vec2(0.),vec2(95.,63.)));
 for(int i=0;i<8;i++){
   ivec2 id=ivec2(cell.x*16+i*2,cell.y+(P.y<-.3?64:0));
   vec4 lamp=texelFetch(lights,id,0);
   vec3 L=lamp.xyz-P;
   float d2=dot(L,L),nl=dot(n,L);
   if(d2>=lamp.w*lamp.w||nl<=0.)continue;
   L*=inversesqrt(d2);nl=sat(dot(n,L));
   vec3 h=normalize(v+L);
   float nh=sat(dot(n,h)),vh=sat(dot(v,h));
   float denom=nh*nh*(a2-1.)+1.;
   float D=a2/(3.14159*denom*denom+.00001);
   float vis=.25/((nv*(1.-k)+k)*(nl*(1.-k)+k));
   vec3 F=fresnel(f0,vh);
   vec3 spec=F*min(8.,D*vis);
   vec3 intensity=texelFetch(lights,id+ivec2(1,0),0).rgb;
   float fade=1.-d2/(lamp.w*lamp.w);
   float pulse=.975+.025*sin(time*4.+lamp.z)+.025*sin(17.*time+lamp.x);
   light+=((1.-F)*albedo*(1.-m)*.31831+spec)*nl*intensity*fade*fade*pulse/(d2+.62);
 }
 return light;
}
void main(){
 vec3 toEye=cameraPosition-P;
 float dist=length(toEye);
 vec3 V=toEye/dist,n=normalize(N);
 vec2 tc=vUv*crop.xy+crop.zw;
 #ifdef WORLD
 vec3 an=abs(n);
 tc=(an.y>max(an.x,an.z)?P.xz:(an.x>an.z?vec2(P.z,P.y):P.xy))/texScale;
 #endif
 vec3 c=tint;
 #ifdef MAP
 vec3 al=texture2D(diffuseMap,tc).rgb;
 c*=al*al;
 #endif
 #ifdef GLOW
 vec3 lit=c*emission;
 #ifdef GLASS
 vec3 reflected=reflect(-V,n);
 vec2 pane=vec2(atan(reflected.z,reflected.x)*.15915+.5,.45+asin(clamp(reflected.y,-1.,1.))*.37);
 vec3 ref=texture2D(panorama,pane).rgb;
 lit+=ref*ref*(.096+.28*pow(1.-sat(dot(n,V)),3.));
 #endif
 #ifdef LED
 lit*=1.+.045*sin(vUv.y*850.)*sat(8./dist);
 #endif
 gl_FragColor=vec4(fogged(lit,dist),1.);return;
 #endif
 float r=roughness,m=metal,ao=1.;
 #ifdef PBR
 vec3 orm=texture2D(ormMap,tc).rgb;
 vec3 bumps=texture2D(nMap,tc).xyz*2.-1.;
 #ifdef ARM
 ao*=.38+.62*orm.r;
 m*=.45+.55*orm.b;
 #endif
 r=clamp(r*(.48+.85*orm.g),.16,1.);
 bumps.xy*=strength;
 n=perturb(n,tc,bumps);
 #endif
 #ifdef WET
 float noise=texture2D(noiseTex,P.xz*.075).r*.68+texture2D(noiseTex,P.xz*.25).r*.32;
 float pool=smoothstep(.515,.612,noise);
 #ifdef ASPHALT
 float x=abs(P.x);
 float edges=step(3.91,x)*step(x,4.03);
 float stripe=step(.055,x)*step(x,.143)*step(.19,fract((P.z+1.)/5.6));
 float crosswalk=step(.48,fract((P.x+.31)/.93))*step(x,3.8)*step(abs(abs(P.z)-15.5),1.45);
 stripe*=1.-step(abs(abs(P.z)-15.5),2.1);
 float stopLine=step(x,3.84)*step(abs(abs(P.z)-17.7),.135);
 float wear=smoothstep(.13,.4,texture2D(noiseTex,P.xz*1.2).r+al.r-.35);
 c=mix(c,vec3(.92,.54,.092),max(edges,stripe)*wear*.82);
 c=mix(c,vec3(.89,.84,.71),max(stopLine,crosswalk)*wear*.73);
 #else
 pool*=.7;
 #endif
 n=normalize(mix(n,vec3(0.,1.,0.),pool*.85));
 r=mix(r,.125,pool);
 vec2 rip=texture2D(noiseTex,P.xz*.47+vec2(time*.03,0.)).gb-.5;
 vec2 drops=P.xz*1.64;
 vec2 id=floor(drops);
 float rnd=fract(52.982*fract(dot(id,vec2(.06711056,.00583715))));
 vec2 ring=fract(drops)-.5+.32*vec2(sin(rnd*75.),cos(rnd*46.));
 float t=fract(rnd*9.+time*1.46);
 float wave=(length(ring)-t*.32);
 vec2 slope=ring/(length(ring)+.0001);
 float ripple=sin(wave*116.)*exp(-abs(wave)*25.)*(1.-t);
 n.xz+=(rip*.025+slope*ripple*.162*(.4+pool))*rainOn*step(-.4,P.y);
 if(P.y>-.4) ao*=mix(1.,texture2D(shade,P.xz/vec2(192.,128.)+.5).r,shadows);
 #endif
 float hemi=sat(n.y*.48+.52);
 float sun=max(0.,dot(n,normalize(vec3(-.25,1.,-.37))));
 vec3 sky=mix(vec3(.029,.044,.065),vec3(.19,.30,.425),hemi);
 sky+=vec3(.19,.27,.39)*sun*visibility();
 if(P.y<-.48) sky*=.28;
 vec3 f0=mix(vec3(.04),c,m);
 vec3 R=reflect(-V,n);
 vec3 env=vec3(.043,.082,.14)*(.2+1.4*sat(R.y+.28));
 vec3 F=fresnel(f0,sat(dot(n,V)));
 #if defined(LACQUER) || defined(GLASS)
 vec2 rr=vec2(atan(R.z,R.x)*.15915+.5,.45+asin(clamp(R.y,-1.,1.))*.318);
 vec2 beads=texture2D(noiseTex,tc*2.7).gb-.5;
 float stain=texture2D(noiseTex,tc*vec2(1.1,.12)).r;
 rr+=beads*.004+stain*.013;
 vec3 refl=texture2D(panorama,rr).rgb;
 env+=refl*refl*1.25;
 #ifdef GLASS
 F=F*.72+.35;
 env+=vec3(.01,.02,.025)*stain;
 #else
 c*=.81+beads.x*.06+stain*.24;
 #endif
 #endif
 vec3 rgb=c*sky*(1.-m*.72)+env*F*(1.-.75*r);
 rgb+=local(n,V,c,r,m,f0);
 if(flash.w>0.){vec3 L=flash.xyz-P;rgb+=flash.w*vec3(1.,.51,.17)*sat(dot(normalize(L),n))*c/(dot(L,L)+.42);}
 #ifdef WORLD
 #ifndef WET
 float dirt=texture2D(noiseTex,tc*.38).r*.52+texture2D(noiseTex,tc*vec2(.65,.12)).r*.48;
 rgb*=.52+.72*dirt;
 #endif
 #endif
 #ifdef WET
 if(reflectOn>.5){
   vec2 st=gl_FragCoord.xy/resolution;st.x=1.-st.x;
   float f=sat(1.-V.y);
   vec2 uv=st+vec2(-n.x*.055,n.z*.128)*(1.+f);
   float lod=clamp(.65+r*4.-pool*1.15,0.,4.);
   vec3 ref=textureLod(mirror,uv,lod).rgb*.44;
   vec2 dy=vec2(0.,(.002+r*.027)*(1.-pool*.86));
   ref+=.19*(textureLod(mirror,uv+dy,lod).rgb+textureLod(mirror,uv-dy,lod).rgb);
   ref+=.09*(textureLod(mirror,uv+dy*2.,lod+.55).rgb+textureLod(mirror,uv-dy*2.,lod+.55).rgb);
   float weight=(.14+.68*pow(f,3.))*(.59+pool*.56);
   rgb=rgb*(1.-weight*.66)+ref*weight;
 }
 #endif
 gl_FragColor=vec4(fogged(rgb*ao+c*emission,dist),1.);
}`
export interface Surface {
  tex?: string
  world?: number
  pbr?: boolean
  arm?: boolean
  normal?: number
  rough?: number
  metal?: number
  emit?: number
  glow?: boolean
  wet?: boolean
  rect?: number[]
  led?: boolean
  lacquer?: boolean
  glass?: boolean
}
export function surface(o: Surface = {}, maps?: T.MeshStandardMaterial) {
  const defs: Record<string, number> = {}
  const tex = maps?.map || textures[o.tex || '']
  if (tex) defs.MAP = 1
  if (o.pbr || maps?.normalMap) defs.PBR = 1
  if (o.arm || maps) defs.ARM = 1
  if (o.glow) defs.GLOW = 1
  if (o.led) defs.LED = 1
  if (o.lacquer) defs.LACQUER = 1
  if (o.glass) defs.GLASS = 1
  if (o.world) defs.WORLD = 1
  if (o.wet) defs.WET = 1
  if (o.tex == 'road') defs.ASPHALT = 1
  if (maps?.map) maps.map.colorSpace = T.NoColorSpace
  return new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    defines: defs,
    uniforms: {
      ...u,
      dye: { value: new T.Color(1, 1, 1) },
      diffuseMap: { value: tex },
      nMap: { value: maps?.normalMap || textures[o.tex + '-n'] },
      ormMap: { value: maps?.roughnessMap || textures[o.tex + '-r'] },
      noiseTex: { value: textures.noise },
      panorama: { value: textures.panorama },
      emission: { value: o.emit ?? 0 },
      metal: { value: o.metal ?? 0.04 },
      strength: { value: o.normal ?? 0.65 },
      roughness: { value: o.rough ?? 0.57 },
      texScale: { value: o.world || 1 },
      crop: { value: new T.Vector4(...(o.rect ?? [1, 1, 0, 0])) },
    },
  })
}
