import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
const vert =
  'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
export function target(hdr: boolean, depth = false) {
  const t = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: depth,
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
  })
  if (depth) t.depthTexture = new T.DepthTexture(1, 1)
  return t
}
export class Post {
  base
  small
  temp
  wide
  soft
  quad = new FullScreenQuad()
  blur
  final
  constructor(hdr: boolean) {
    this.base = target(hdr, true)
    this.small = target(hdr)
    this.temp = target(hdr)
    this.wide = target(hdr)
    this.soft = target(hdr)
    this.blur = new T.ShaderMaterial({
      uniforms: {
        img: { value: this.base.texture },
        axis: { value: new T.Vector2() },
        cut: { value: 0 },
      },
      vertexShader: vert,
      fragmentShader: `
 varying vec2 v;
 uniform sampler2D img;uniform vec2 axis;uniform float cut;
 vec3 sampleAt(vec2 uv){
  vec3 c=texture2D(img,uv).rgb;
  float b=max(max(c.r,c.g),c.b);
  return min(vec3(5.),c)*smoothstep(cut-.32,cut+.26,b);
 }
 void main(){
  vec3 a=.227027*sampleAt(v);
  a+=.316216*(sampleAt(v+1.384615*axis)+sampleAt(v-1.384615*axis));
  a+=.07027*(sampleAt(v+3.230769*axis)+sampleAt(v-3.230769*axis));
  gl_FragColor=vec4(a,1.);
 }`,
    })
    this.final = new T.ShaderMaterial({
      uniforms: {
        img: { value: this.base.texture },
        depth: { value: this.base.depthTexture },
        glow: { value: this.small.texture },
        mist: { value: this.wide.texture },
        bloom: { value: 1 },
        ao: { value: 1 },
        exposure: { value: 0.89 },
        pixel: { value: new T.Vector2() },
      },
      vertexShader: vert,
      fragmentShader: `
 varying vec2 v;
 uniform sampler2D img,depth,glow,mist;
 uniform vec2 pixel;
 uniform float ao,bloom,exposure;
 float z(vec2 uv){return .045/(1.00028133-texture2D(depth,uv).x);}
 float occlusion(){
   float d=z(v);if(d>52.)return 1.;
   vec2 px=pixel*clamp(124./d,2.,26.);
   float sum=0.;
   for(int i=0;i<6;i++){
    float a=float(i)*2.39996;vec2 p=vec2(cos(a),sin(a))*px*(.29+float(i)*.138);
    float h=d-z(v+p),k=d-z(v-p);
    float limit=.075+.019*d;
    sum+=clamp((h+k)/limit-.045,0.,1.)*(1.-smoothstep(.28,1.55,max(abs(h),abs(k))));
   }
   return 1.-sum*.105;
 }
 vec3 film(vec3 x){
   return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
 }
 void main(){
   vec3 a=texture2D(img,v).rgb;
   vec3 n=texture2D(img,v+vec2(0.,pixel.y)).rgb,s=texture2D(img,v-vec2(0.,pixel.y)).rgb;
   vec3 e=texture2D(img,v+vec2(pixel.x,0.)).rgb,w=texture2D(img,v-vec2(pixel.x,0.)).rgb;
   vec3 avg=(n+s+e+w)*.25;
   a=mix(a,avg,.42*smoothstep(.1,.6,length(avg-a)));
   if(ao>.5)a*=occlusion();
   a+=bloom*(.147*texture2D(glow,v).rgb+.218*texture2D(mist,v).rgb);
   a*=exposure*(1.-.83*dot(v-.5,v-.5));
   a=film(max(vec3(0.),a-.0024));
   a=pow(a,vec3(.46));
   a=mix(vec3(dot(a,vec3(.24,.68,.08))),a,1.075);
   a+=vec3(.006,.009,.019);
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   gl_FragColor=vec4(a+(grain-.5)*.021,1.);
 }`,
    })
  }
  size(x: number, y: number) {
    this.base.setSize(x, y)
    for (const t of [this.small, this.temp])
      t.setSize(Math.ceil(x / 3), Math.ceil(y / 3))
    for (const t of [this.wide, this.soft])
      t.setSize(Math.ceil(x / 9), Math.ceil(y / 9))
    this.final.uniforms.pixel.value.set(1 / x, 1 / y)
  }
  draw(renderer: T.WebGLRenderer, bloom: boolean, ao: boolean) {
    if (bloom) {
      this.quad.material = this.blur
      const pass = (
        from: T.WebGLRenderTarget,
        to: T.WebGLRenderTarget,
        x: number,
        y: number,
        cut: number,
      ) => {
        const u = this.blur.uniforms
        u.img.value = from.texture
        u.axis.value.set(x / to.width, y / to.height)
        u.cut.value = cut
        renderer.setRenderTarget(to)
        this.quad.render(renderer)
      }
      pass(this.base, this.temp, 0.94, 0, 0.76)
      pass(this.temp, this.small, 0, 0.94, -1)
      pass(this.small, this.soft, 1.31, 0, -1)
      pass(this.soft, this.wide, 0, 1.31, -1)
    }
    this.final.uniforms.bloom.value = +bloom
    this.final.uniforms.ao.value = +ao
    this.quad.material = this.final
    renderer.setRenderTarget(null)
    this.quad.render(renderer)
  }
}
