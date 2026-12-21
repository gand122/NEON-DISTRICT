import * as T from 'three'
import { flashSprite, Smoke } from './particles'
import type { Cue } from '../game/combat'
import type { V3 } from '../simulation/space'

const vec = (v: V3) => new T.Vector3(v.x, v.y, v.z)
const white = new T.Color(1, 1, 1)
const amount = 128
// Do not consume the random stream used for shot spread and enemy movement.
let seed = 1234567
const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const random = () => rand() - 0.5
const forward = new T.Vector3(0, 0, 1)

export class Impacts {
  private dust: Smoke
  private shards = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial(),
    amount,
  )
  private transform = new T.Object3D()
  private color = new T.Color()
  private travel = new T.Vector3()
  private particles = Array.from({ length: amount }, () => ({
    pos: new T.Vector3(),
    v: new T.Vector3(),
    tint: new T.Color(),
    width: 0,
    ttl: 0,
    age: 0,
    stretch: 0,
    gravity: 0,
  }))
  private flashes = Array.from({ length: 10 }, () => ({
    light: flashSprite(),
    life: 0,
  }))
  private next = 0
  private light = 0

  constructor(scene: T.Scene) {
    this.shards.count = 0
    this.shards.frustumCulled = false
    this.shards.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.shards.setColorAt(0, white)
    scene.add(this.shards)
    for (const f of this.flashes) scene.add(f.light)
    this.dust = new Smoke(scene, 24)
  }
  reset() {
    this.shards.count = 0
    for (const p of this.particles) p.ttl = 0
    for (const f of this.flashes) {
      f.life = 0
      f.light.visible = false
    }
    this.dust.reset()
  }
  private flash(at: T.Vector3, size: number) {
    const f = this.flashes[this.light++ % this.flashes.length]
    f.life = 0.062
    f.light.position.copy(at)
    f.light.material.rotation = this.light * 1.61
    f.light.scale.setScalar(size)
  }
  cue({ from, hit, at, weapon }: Cue) {
    if (!from) return
    if (at) this.flash(vec(from), 0.54)
    if (!hit) return
    const n = vec(hit.normal).normalize()
    const pos = vec(hit).addScaledVector(n, 0.018)
    const power = weapon === 0 ? 1.12 : 0.9
    const { kind } = hit,
      steel = kind === 'steel',
      body = kind === 'body'
    if (!body) {
      if (steel || kind === 'glass') this.flash(pos, 0.39 * power)
      const debris = kind === 'wood' ? 0xa17f53 : steel ? 0x707781 : 0xa09d91
      const v = n.clone().multiplyScalar(0.98)
      v.y += 0.46
      this.dust.emit(
        pos,
        v,
        debris,
        power * (steel ? 0.49 : 0.84),
        steel ? 0.35 : 0.59,
        0.63,
      )
    } else if (!at) {
      this.dust.emit(
        pos,
        n.clone().multiplyScalar(0.54),
        0x897d72,
        0.43 * power,
        0.31,
        0.52,
      )
    }
    // A compact moving segment avoids a persistent beam between barrel and hit.
    if (hit.distance > 4 && (!at || !body)) {
      const p = this.particles[this.next++ % amount]
      p.ttl = 0.044
      p.age = 0
      p.v.copy(pos).sub(vec(from)).multiplyScalar(14)
      p.pos.copy(pos).addScaledVector(p.v, -p.ttl)
      p.width = 0.005
      p.stretch = 0.0033
      p.tint.setRGB(3.2, 1.8, 0.66)
      p.gravity = 0
    }
    if (at && body) return
    for (let i = 0; i < (steel ? 15 : body ? 6 : 10); i++) {
      const p = this.particles[this.next++ % amount]
      p.age = 0
      p.ttl = (0.09 + rand() * 0.16) * (body ? 0.58 : 1)
      p.pos.copy(pos)
      p.v.set(random(), random(), random()).normalize()
      if (p.v.dot(n) < 0) p.v.reflect(n)
      p.v
        .addScaledVector(n, 0.29)
        .multiplyScalar(
          (steel ? 5 : body ? 1.9 : 3.3) * power * (0.35 + rand()),
        )
      p.v.y += steel ? 0.78 : 0.51
      p.gravity = 9.81
      p.width = steel ? 0.0065 : 0.011
      p.stretch = steel ? 0.021 : 0.005
      if (steel) p.tint.setRGB(12, 3.8 + rand() * 3, 0.68)
      else if (kind === 'glass') p.tint.setRGB(1.4, 2.1, 2.4)
      else if (body) p.tint.setRGB(1.6, 0.93, 0.53)
      else p.tint.setHex(kind === 'wood' ? 0xc29567 : 0xaeafb5)
    }
  }
  update(dt: number) {
    this.dust.update(dt)
    for (const f of this.flashes) {
      f.light.visible = f.life > 0
      if (!f.light.visible) continue
      f.light.material.opacity = f.life / 0.062
      f.life -= dt
    }
    let count = 0
    const obj = this.transform
    for (const p of this.particles) {
      if (!p.ttl) continue
      // Give a newly emitted spark one visible sample even on a long frame.
      const t = p.age || Math.min(dt, 0.012)
      const weight = 1 - t / p.ttl
      if (weight <= 0) {
        p.ttl = 0
        continue
      }
      obj.position.copy(p.pos).addScaledVector(p.v, t)
      obj.position.y -= p.gravity * t * t * 0.5
      obj.scale
        .set(p.width, p.width, p.v.length() * p.stretch)
        .multiplyScalar(Math.sqrt(weight))
      obj.quaternion.setFromUnitVectors(
        forward,
        this.travel.set(p.v.x, p.v.y - p.gravity * t, p.v.z).normalize(),
      )
      obj.updateMatrix()
      this.shards.setMatrixAt(count, obj.matrix)
      this.shards.setColorAt(
        count++,
        this.color.copy(p.tint).multiplyScalar(weight),
      )
      p.age += dt
    }
    this.shards.count = count
    if (count) {
      this.shards.instanceMatrix.needsUpdate = true
      this.shards.instanceColor!.needsUpdate = true
    }
  }
}
