import * as T from 'three'
import { group } from './actors'
import type { Game } from '../game/game'
import { props } from './assets'
import { reflection } from './portrait'

// The moving parts retain their own pivots after mesh compression. Keep their
// imported rest transforms and animate offsets in the receiver's coordinates.
function tool(parent: T.Scene, long: boolean) {
  const base = group(parent),
    gun = props[long ? 'rifle' : 'sidearm'].clone(),
    gloves = props.hands.clone()
  const shell = props[long ? 'optic' : 'slidekit'].clone()
  base.add(gun, gloves, shell)
  if (!long) gun.rotation.y = Math.PI / 2
  const slide = gun.getObjectByName('Slide'),
    mag = gun.getObjectByName('Magazine')!,
    hammer = gun.getObjectByName('Hammer'),
    trigger = gun.getObjectByName('Trigger')!
  const support = group(base)
  for (const name of ['Support', 'SupportSleeve'])
    support.add(gloves.getObjectByName(name)!)
  const slideX = slide?.position.x || 0,
    magPos = mag.position.clone()
  const flame = new T.Mesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshBasicMaterial({ color: new T.Color(14, 6, 1) }),
  )
  flame.position.set(0, long ? 0.108 : 0.061, long ? -0.47 : -0.22)
  base.add(flame)
  // Collimated dot at the centre of the reflex housing.
  const dot = new T.Mesh(
    new T.CircleGeometry(0.0017, 16),
    new T.MeshBasicMaterial({ color: new T.Color(4, 0.13, 0.025) }),
  )
  dot.position.set(0, 0.215, 0.049)
  base.add(dot)
  return {
    base,
    update(g: Game, aspect: number, pulse: number) {
      const { p, b } = g,
        aim = b.ads,
        rise = Math.sin((Math.PI * b.reload) / b.gun.reload),
        slideIn = Math.sin((b.swap / 0.32) * Math.PI)
      const bob = p.onGround ? Math.min(1, p.speed * 0.29) * (1 - aim) : 0
      const side = Math.min(1, aspect / 1.53)
      const carry = long ? 0.286 : 0.169
      const sight = long ? 0.215 : 0.084
      base.position.set(
        ((long ? 0.15 : 0.149) * side + 0.009 * bob * Math.sin(p.pace * 4)) *
          (1 - aim) -
          0.038 * rise,
        -carry * (1 - aim) -
          sight * aim -
          0.17 * slideIn +
          (long ? 0.091 : 0.071) * rise +
          0.007 * bob * Math.cos(p.pace * 8),
        (long ? -0.536 : -0.334) -
          (long ? 0.004 : 0.096) * aim +
          b.kick * 0.45 -
          (long ? 0.12 : 0.028) * rise,
      )
      base.rotation.set(
        (long ? -0.033 : 0.006) * (1 - aim) +
          b.kick * 1.2 +
          rise * (long ? 0.27 : 0.64),
        (1 - aim) * (long ? 0.21 : 0.225) + rise * (long ? 0.51 : 0.66),
        rise * (long ? 0.48 : 0.23) - 0.053 * slideIn,
        'YXZ',
      )
      dot.visible = long && aim > 0.9
      if (slide && hammer) {
        shell.position.z = pulse * 0.52
        slide.position.x = slideX - shell.position.z
        hammer.rotation.z = pulse * 7
      }
      trigger.rotation[long ? 'x' : 'z'] = -pulse * 4
      mag.position.copy(magPos)
      mag.position.y -= rise * (long ? 0.235 : 0.183)
      if (!long) mag.position.x -= rise * 0.047
      support.position.set(
        long ? 0.016 : 0,
        -rise * (long ? 0.176 : 0.161),
        long ? -0.182 + 0.31 * rise : rise * 0.055,
      )
      flame.visible = pulse > 0.02
      flame.scale.set(0.043, 0.047, 0.115)
      flame.rotation.z = b.time * 484
    },
  }
}
export class Equipment {
  pulse = 0
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(54, 1, 0.014, 3)
  kits = [tool(this.scene, false), tool(this.scene, true)]
  flash = new T.PointLight(0xffab5b, 0, 1.3, 1)
  constructor() {
    this.scene.environment = reflection()
    this.scene.environmentIntensity = 0.83
    const key = new T.DirectionalLight(0xc9eaff, 2.1),
      rim = new T.DirectionalLight(0xff6253, 2.9)
    key.position.set(-1, 2, -1)
    rim.position.set(2, 0.8, -1.7)
    this.scene.add(
      key,
      rim,
      new T.HemisphereLight(0xafddff, 0xd58488, 1.29),
      this.flash,
    )
  }
  draw(g: Game, r: T.WebGLRenderer, aspect: number) {
    if (g.q.dialog || !g.p.hp) return
    this.kits.forEach(({ base, update }, i) => {
      if ((base.visible = g.b.slot === i)) update(g, aspect, this.pulse)
    })
    this.flash.position.set(0.1, 0.04, g.b.slot ? -1 : -0.61)
    this.flash.intensity = this.pulse * 12
    const camera = this.camera
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    const gl = r.getContext()
    r.autoClear = false
    gl.depthRange(0, 0.1)
    r.render(this.scene, camera)
    gl.depthRange(0, 1)
    r.autoClear = true
  }
}
