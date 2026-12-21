import * as T from 'three'
import { group } from './actors'
import type { Game } from '../game/game'
import { props } from './assets'
import { reflection } from './portrait'
import { Handling, pose } from './handling'
import { flashSprite, Smoke } from './particles'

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
  const gripSleeve = gloves.getObjectByName('GripSleeve')!
  const supportSleeve = support.getObjectByName('SupportSleeve')!
  const flame = flashSprite()
  flame.position.set(0, long ? 0.108 : 0.061, long ? -0.463 : -0.191)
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
    flame,
    update(g: Game, aspect: number, pulse: number, motion = new Handling()) {
      const b = g.b
      const m = pose(b, aspect, pulse, motion)
      base.position.set(m.x, m.y, m.z)
      base.rotation.set(m.pitch, m.yaw, m.roll, 'YXZ')
      // The reticle stays on the ballistic ray while the housing moves.
      dot.visible = long && b.ads > 0.95
      if (dot.visible) {
        const z = base.position.z + 0.049
        base.worldToLocal(dot.position.set(0, 0, z))
      }
      if (slide && hammer) {
        shell.position.z = m.slide * 0.036
        slide.position.x = slideX - shell.position.z
        hammer.rotation.z = m.slide * 0.49
      }
      trigger.rotation[long ? 'x' : 'z'] = -m.punch * 0.25
      mag.position.copy(magPos)
      mag.position.y -= m.pull * (long ? 0.205 : 0.161)
      if (!long) mag.position.x -= m.pull * 0.041
      // The off hand leaves the foregrip before the magazine is released.
      support.position.set(
        long ? 0.016 - 0.027 * m.reach : -0.012 * m.reach,
        -m.pull * (long ? 0.173 : 0.15) - m.reach * 0.036 + 0.005 * m.punch,
        long ? -0.182 + 0.282 * m.reach : 0.034 * m.pull,
      )
      support.rotation.set(-0.04 * m.wrist + 0.14 * m.pull, 0, 0.086 * m.reach)
      gripSleeve.rotation.x = -0.072 * m.wrist
      supportSleeve.rotation.x = -0.11 * m.wrist + 0.07 * m.seatHit
      flame.visible = pulse > 0.01
      flame.scale.setScalar((long ? 0.29 : 0.247) * (0.62 + 0.52 * pulse))
      flame.material.opacity = pulse * (1 - 0.54 * b.ads)
      flame.material.rotation = b.shots * 2.39
    },
  }
}
export class Equipment {
  pulse = 0
  motion = new Handling()
  private shot = false
  private session?: Game['b']
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(54, 1, 0.014, 3)
  kits = [tool(this.scene, false), tool(this.scene, true)]
  flash = new T.PointLight(0xffab5b, 0, 1.3, 1)
  smoke = new Smoke(this.scene, 9)
  private muzzle = new T.Vector3()
  private ejections: T.Mesh[] = []
  private casing = 0
  constructor() {
    const brass = new T.MeshStandardMaterial({
      color: 0xe8a552,
      metalness: 0.74,
      roughness: 0.27,
    })
    const shell = new T.LatheGeometry(
      [
        new T.Vector2(0, -0.013),
        new T.Vector2(0.005, -0.013),
        new T.Vector2(0.005, -0.011),
        new T.Vector2(0.004, -0.01),
        new T.Vector2(0.005, -0.009),
        new T.Vector2(0.0048, 0.012),
        new T.Vector2(0.0038, 0.012),
        new T.Vector2(0.0038, 0.006),
        new T.Vector2(0, 0.006),
      ],
      12,
    )
    for (let i = 0; i < 4; i++) {
      const m = new T.Mesh(shell, brass)
      m.visible = false
      this.scene.add(m)
      this.ejections.push(m)
    }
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
  update(g: Game, dt: number, shot: boolean) {
    if (this.session !== g.b) {
      this.session = g.b
      this.smoke.reset()
      this.ejections.forEach((m) => (m.visible = false))
    }
    this.shot = shot
    this.motion.update(g.b, dt)
    this.smoke.update(dt)
    for (const m of this.ejections) {
      if (!m.visible) continue
      const t = (m.userData.age += dt)
      m.visible = t < 0.29
      m.position.copy(m.userData.origin).addScaledVector(m.userData.velocity, t)
      m.position.y -= 4.905 * t * t
      m.rotation.set(3 + t * 36, t * 23, t * 17)
    }
  }
  draw(g: Game, r: T.WebGLRenderer, aspect: number) {
    if (g.q.dialog || !g.p.hp) return
    const { b } = g
    this.kits.forEach(({ base }, i) => (base.visible = b.slot === i))
    const kit = this.kits[b.slot]
    kit.update(g, aspect, this.pulse, this.motion)
    kit.flame.getWorldPosition(this.muzzle)
    this.flash.position.copy(this.muzzle)
    this.flash.intensity = this.pulse * 0.84
    if (this.shot) {
      this.shot = false
      const weight = b.slot ? 0.69 : 1
      const drift = ((b.shots % 3) - 1) * 0.067
      this.smoke.emit(
        this.muzzle,
        new T.Vector3(drift, 0.32, -0.32),
        0xafc3cc,
        0.23,
        b.gun.handling.smoke,
        weight * 0.41,
      )
      this.smoke.emit(
        this.muzzle,
        new T.Vector3(0.08, 0.14, -0.47),
        0xc6c2b9,
        0.32,
        0.27,
        weight * 0.34,
      )
      const m = this.ejections[this.casing++ % this.ejections.length]
      m.visible = true
      m.scale.y = b.slot ? 1.54 : 0.85
      m.userData.age = 0
      m.userData.origin = kit.base.localToWorld(
        new T.Vector3(0.038, b.slot ? 0.119 : 0.063, b.slot ? 0.022 : -0.049),
      )
      m.userData.velocity = new T.Vector3(
        2.23 + drift * 4,
        1.09 + drift * 4,
        0.44,
      )
      m.position.copy(m.userData.origin)
    }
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
