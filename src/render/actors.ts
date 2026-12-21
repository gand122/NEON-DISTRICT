import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { props } from './assets'
import { reflection } from './portrait'
import { type Game } from '../game/game'
import { Guard, type Person } from '../game/combat'
import { dist, floor } from '../simulation/space'

export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
const { sin, cos, PI } = Math
const { damp, lerp, clamp, smoothstep } = T.MathUtils
const models = [
  'lika',
  'sol',
  'yuna',
  'mori',
  'rook',
  'nika',
  'mori',
  'nika',
  'sol',
  'rook',
  'patrol',
  'patrol',
  'warden',
  'patrol',
  'warden',
  'rook',
  'lika',
  'mori',
  'nika',
  'rook',
]
const vertical = new T.Vector3(0, 1, 0)
const plane = new T.PlaneGeometry(1.05, 0.72)
const contact = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  vertexShader:
    'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:
    'varying vec2 v;void main(){gl_FragColor=vec4(.001,.002,.006,.79*(1.-smoothstep(.06,.5,length(v-.5))));}',
})
const vec = () => new T.Vector3()
// Two-bone solve. The MakeHuman twist bones split each limb into two
// weighted segments. Their translations together give the bind direction.
class Arm {
  shoulder: T.Bone
  elbow: T.Bone
  hand: T.Bone
  upper: T.Vector3
  fore: T.Vector3
  grip = new T.Quaternion()
  rotation = new T.Quaternion()
  constructor(
    bones: Record<string, T.Bone>,
    private sign: number,
    private equipped: boolean,
  ) {
    const k = sign === 1 ? '_L' : '_R'
    this.shoulder = bones['upperarm01' + k]
    this.elbow = bones['lowerarm01' + k]
    this.hand = bones['wrist' + k]
    this.upper = this.elbow.position
      .clone()
      .add(bones['upperarm02' + k].position)
    this.fore = this.hand.position.clone().add(bones['lowerarm02' + k].position)

    if (!equipped) return
    // Directions in weapon space, starting with the proximal phalanx.
    // The trigger finger stays extended, the other three curl around the grip.
    this.grip
      .setFromEuler(new T.Euler(0.85, -sign * 0.25, 0, 'YXZ'))
      .multiply(new T.Quaternion().setFromAxisAngle(vertical, PI))
    const thumb = [
      [-0.78, 0.44, -0.58],
      [-0.12, 0.06, -1],
      [0.08, -0.13, -1],
    ]
    const trigger = [
      [0.24, 0.07, -1],
      [-0.38, -0.16, -1],
      [-1, -0.28, 0.08],
    ]
    for (let i = 1; i <= 5; i++) {
      const targets =
        i === 1
          ? thumb
          : i === 2 && sign < 0
            ? trigger
            : [
                [-0.3 - 0.13 * (i - 3), -0.07, -1],
                [-1, 0, 0.03],
                [-0.34, 0.04, 1],
              ]
      const cumulative = this.grip.clone()
      for (let n = 1; n <= 3; n++) {
        const finger = bones['finger' + i + '_' + n + k]
        const axis = bones[
          'finger' + i + '_' + (n === 3 ? 3 : n + 1) + k
        ].position
          .clone()
          .normalize()
        const [x, y, z] = targets[n - 1]
        const goal = new T.Vector3(-x * sign, y, z)
          .normalize()
          .applyQuaternion(cumulative.clone().invert())
        finger.quaternion.setFromUnitVectors(axis, goal)
        cumulative.multiply(finger.quaternion)
      }
    }
  }
  reach(mount: T.Group, offset: T.Vector3, blend = 1) {
    const goal = mount.localToWorld(offset)
    const { shoulder, elbow, upper, fore, hand, sign } = this
    const to = shoulder.parent!.worldToLocal(goal).sub(shoulder.position)
    const l = upper.length(),
      r = fore.length()
    const d = clamp(to.length(), Math.abs(l - r) + 0.001, l + r - 0.001)
    const unit = to.normalize(),
      axis = new T.Vector3(sign * 0.49, -1, -0.28)
    axis.addScaledVector(unit, -axis.dot(unit)).normalize()
    const along = (l * l - r * r + d * d) / (2 * d)
    const bend = axis
      .multiplyScalar(Math.sqrt(Math.max(0, l * l - along * along)))
      .addScaledVector(unit, along)
    const wrist = unit.multiplyScalar(d).sub(bend).normalize()
    const initialArm = blend < 1 ? shoulder.quaternion.clone() : null
    const initialElbow = blend < 1 ? elbow.quaternion.clone() : null
    shoulder.quaternion.setFromUnitVectors(
      upper.clone().normalize(),
      bend.normalize(),
    )
    const inverse = shoulder.quaternion.clone().invert()
    elbow.quaternion.setFromUnitVectors(
      fore.clone().normalize(),
      wrist.applyQuaternion(inverse),
    )
    if (initialArm && initialElbow) {
      shoulder.quaternion.slerp(initialArm, 1 - blend)
      elbow.quaternion.slerp(initialElbow, 1 - blend)
    }
    if (!this.equipped) return
    // Cancel shoulder and elbow rotations so the grip stays fixed in recoil.
    hand.parent!.getWorldQuaternion(hand.quaternion).invert()
    hand.quaternion
      .multiply(mount.getWorldQuaternion(this.rotation))
      .multiply(this.grip)
  }
}
class Performer {
  root: T.Group
  joint: Record<string, T.Bone> = {}
  shade = new T.Mesh(plane, contact)
  details: T.Object3D[] = []
  arms: Arm[]
  mount?: T.Group
  talk = 0
  stride = 0
  run = 0
  low = 0
  alert = 0
  load = 0
  hit = 0
  private work = 0
  private serve = 0
  private order = 0
  private nod = 0
  private cold = 0
  private brace = 0
  private check = 0
  private tool?: T.Group
  private reader?: T.Group
  private observed?: Person
  constructor(scene: T.Scene, id: number) {
    this.root = clone(props[models[id]]) as T.Group
    const guard = id >= 10 && id < 15
    this.root.traverse((n) => {
      if (n instanceof T.Bone) this.joint[n.name] = n
      if (n instanceof T.SkinnedMesh) {
        n.boundingSphere = new T.Sphere(new T.Vector3(0, 0.92, 0), 1.27)
        if (/eye|Channel|Signal|Bus|glasses|headset|high-poly/.test(n.name))
          this.details.push(n)
        if (id >= 6 && !guard && !/Body|eye|hair|high-poly/.test(n.name)) {
          n.material = n.material.clone()
          n.material.color.multiply(
            new T.Color(
              [
                0x84bace, 0xacebba, 0x9875ca, 0x6bb2c8, 0xffcb76, 0x98caff,
                0xc892ff, 0xff9390, 0x68d4d2,
              ][id < 10 ? id - 6 : id - 11],
            ),
          )
        }
      }
    })
    this.arms = [new Arm(this.joint, -1, guard), new Arm(this.joint, 1, guard)]
    if (guard) {
      this.mount = group(this.root)
      const rifle = models[id] === 'warden'
      const gun = props[rifle ? 'rifle' : 'sidearm'].clone()
      if (!rifle) gun.rotation.y = PI / 2
      this.mount.add(gun)
      if (rifle) {
        const optic = props.optic.clone()
        this.mount.add(optic)
        this.details.push(optic)
      }
    }
    if (id === 19) {
      this.tool = group(this.joint.wrist_R, 0, 0.079, 0)
      const wrench = props.adjustable_wrench.clone()
      wrench.position
        .copy(new T.Box3().setFromObject(wrench).getCenter(vec()))
        .negate()
      this.tool.rotation.set(1.48, 0.19, 0.3)
      this.tool.add(wrench)
    }
    if (id === 10) {
      this.reader = group(this.joint.wrist_L, 0, 0.058, 0)
      const unit = new T.Mesh(
        new T.BoxGeometry(0.091, 0.142, 0.028),
        new T.MeshStandardMaterial({ color: 0x151b26 }),
      )
      const display = new T.Mesh(
        new T.BoxGeometry(0.072, 0.093, 0.032),
        new T.MeshBasicMaterial({ color: 0x52e9aa }),
      )
      this.reader.add(unit, display)
    }
    this.shade.rotation.x = -PI / 2
    scene.add(this.root, this.shade)
  }
  update(a: Person, t: number, g: Game, dt: number) {
    const r = this.root,
      j = this.joint,
      enemy = a instanceof Guard ? a : null
    const distance = dist(a, g.p)
    r.visible = this.shade.visible =
      !g.b.range &&
      g.p.feet > -2.6 &&
      distance < (a.id >= 15 ? 24 : 36) &&
      (distance > 0.32 || !!(enemy && !enemy.hp))
    if (!r.visible) return
    for (const detail of this.details) detail.visible = distance < 14
    const smooth = (v: number, target: number, speed = 10) =>
      this.observed === a ? damp(v, target, speed, dt) : target
    const action = a.activity
    this.talk = smooth(
      this.talk,
      +(g.q.dialog?.npc === a.id || action === 'speak'),
      8,
    )
    this.work = smooth(this.work, +(action === 'repair'), 6)
    this.serve = smooth(this.serve, +(action === 'serve'))
    this.order = smooth(this.order, +(action === 'buy'))
    this.nod = smooth(this.nod, +(action === 'listen'))
    this.cold = smooth(this.cold, +(action === 'shelter'))
    this.brace = smooth(this.brace, +(action === 'flinch'))
    this.check = smooth(this.check, +(action === 'check'))
    if (this.tool) this.tool.visible = this.work > 0.35
    if (this.reader) this.reader.visible = this.check > 0.38
    this.low = smooth(this.low, +a.duck, 10)
    this.stride = smooth(this.stride, +a.moving, 12)
    this.run = smooth(this.run, +(a.fear > 0 || !!enemy?.aware), 7)
    this.alert = smooth(this.alert, +(!!enemy?.seen || !!enemy?.aware), 12)
    this.load = smooth(this.load, +!!enemy?.loading, 12)
    this.hit = smooth(this.hit, enemy?.flinch || 0, 25)
    this.observed = a
    // A civilian takes a short impact, rests on the ground, then braces
    // and pushes up before running. Locomotion never plays over this curve.
    const recovery = a.recovery
    const fall = enemy
      ? smoothstep(enemy.fall, 0, 1)
      : smoothstep(recovery, 0.18, 1.08) * (1 - smoothstep(recovery, 2.1, 2.65))
    const rise =
      smoothstep(recovery, 0, 0.36) * (1 - smoothstep(recovery, 0.72, 1.26))
    const kneel = Math.min(
      0.91,
      this.work * 0.76 + this.brace * 0.37 + rise * 0.74,
    )
    const wave = sin(t * 3.2 + a.id)
    const prep = this.serve * (0.5 + 0.5 * wave)
    const service =
      prep * 0.23 +
      this.work * (0.48 + 0.07 * sin(8 * t)) +
      this.order * 0.16 +
      rise * 0.32 +
      this.brace * 0.23

    const life = 1 - fall,
      low = this.low * life,
      hit = this.hit * life
    // Convert the impulse to the torso axes. Hits on opposite shoulders
    // apply opposite moments, a low hit flexes a knee instead of the neck.
    const impulse = enemy?.impact
    const lateral = impulse
      ? -cos(a.yaw) * impulse.x + sin(a.yaw) * impulse.z
      : 0
    const depth = impulse ? -sin(a.yaw) * impulse.x - cos(a.yaw) * impulse.z : 0
    const bend =
      hit * (depth || (!lateral ? -1 : 0)) * (impulse?.lower ? 0.43 : 1)
    const twist = hit * (impulse?.torque ?? 0)
    const lean = hit * lateral
    const buckle = impulse?.lower ? hit : 0
    const idle = life * sin(2.35 * t + a.id),
      sway = life * sin(1.37 * t + a.id * 5)
    const speech = this.talk,
      move = recovery > 0 ? 0 : this.stride * (1 - fall),
      run = this.run
    const step = sin(a.walk) * move,
      bob = Math.abs(cos(a.walk)) * move
    const pivot = Math.min(
      0.47,
      0.46 * low + 0.39 * buckle + 0.395 * kneel * life,
    )
    const y = floor(a.x, a.z)
    const fallDirection = enemy
      ? depth || lateral
        ? Math.atan2(lateral, depth)
        : PI
      : a.fallYaw - a.yaw
    const heading = a.yaw + PI + fallDirection
    const reach = 0.81 * sin((fall * PI) / 2)
    this.shade.position.set(
      a.x + sin(heading) * reach,
      y + 0.012,
      a.z + cos(heading) * reach,
    )
    this.shade.rotation.set(
      -PI / 2,
      Math.atan2(sin(heading), cos(heading)) * smoothstep(fall, 0, 0.32),
      0,
      'YXZ',
    )
    this.shade.scale.set(1 + 0.34 * fall, 1 + reach * 3.75, 1)
    r.position.set(
      a.x,
      y + 0.113 * fall - pivot - 0.017 * bob - 0.012 * move,
      a.z,
    )
    // Keep the impulse direction, then roll off the shoulder to settle flat.
    r.rotation.set(0, a.yaw + PI, 0)
    if (fall) {
      const angle = Math.atan2(sin(fallDirection), cos(fallDirection))
      const flat = cos(angle) > 0 ? 0 : Math.sign(angle) * PI
      r.rotateY(fallDirection)
      r.rotateX(fall * 1.566)
      r.rotateY(-lerp(angle, flat, smoothstep(fall, 0.28, 1)))
    }
    j.spine02.rotation.set(
      idle * 0.014 +
        0.26 * low +
        service * life +
        0.13 * move * run +
        bend * 0.94 +
        fall * 0.026,
      0.093 * step +
        0.021 * sway +
        twist * 1.13 +
        0.21 * prep -
        0.09 * this.work * wave,
      speech * 0.033 * idle - lean * 0.92,
    )
    j.spine01.rotation.x = idle * 0.011 + speech * 0.018 * sin(t * 3)
    j.head.rotation.set(
      idle * 0.022 +
        0.046 * speech * sin(t * 5) +
        0.12 * this.nod * wave +
        0.15 * this.work +
        0.26 * prep +
        0.18 * this.cold +
        0.38 * this.check -
        0.14 * low +
        bend * (impulse?.head ? 0.88 : -0.5) +
        0.048 * fall,
      0.053 * sway - 0.072 * step + 0.26 * fall + twist * 0.63,
      0.033 * idle + speech * 0.048 - lean * (impulse?.head ? 1.1 : 0.39),
    )
    j.jaw.rotation.x =
      speech * (0.048 + 0.036 * sin(t * 24) + 0.012 * sin(t * 14))
    const blink =
      fall + life * Math.pow(Math.max(0, cos(t * 1.81 + a.id + 1.7)), 230)
    for (const s of [-1, 1]) {
      const k = s === 1 ? '_L' : '_R'
      j['eye' + k].rotation.y = -s * 0.067 - 0.043 * sway
      j['orbicularis03' + k].rotation.x = 0.32 * blink
      j['orbicularis04' + k].rotation.x = -0.11 * blink
      j['oculi01' + k].rotation.x = -0.037 * speech * (1 + sin(t * 3.1))
      const knee = Math.min(
        2.12,
        (0.1 + 0.58 * Math.max(0, cos(a.walk) * s) * move) * (1 - low) +
          1.97 * low +
          kneel * (1.75 + s * 0.22) * life +
          buckle * (s * lateral > 0 ? 3.5 : 1.75) +
          fall * (0.11 + 0.13 * s) +
          1.35 * fall * life,
      )
      const thigh =
        -step * s * lerp(0.4, 0.64, run) * (1 - 0.67 * low) - knee * 0.48
      j['upperleg01' + k].rotation.set(thigh, 0, -s * 0.065 + fall * s * 0.18)
      j['lowerleg01' + k].rotation.x = knee
      j['foot' + k].rotation.x = -0.76 * (thigh + knee) + 0.29 * fall
      if (enemy) continue
      const gesture =
        speech * (s === 1 ? 1.13 : 0.46) * (0.74 + 0.26 * sin(t * 4 + s))
      const palm =
        s === 1
          ? this.order * (0.47 + 0.3 * wave)
          : this.serve * (0.43 + 0.64 * prep)
      const wrench = this.work * (s > 0 ? 0.47 : 0.89 + 0.15 * sin(t * 9))
      const cover =
        this.brace * (0.92 + 0.08 * s) + this.cold * (s === 1 ? 0.92 : 0.74)
      const reach = (0.88 * palm + wrench + 0.62 * cover + 0.67 * rise) * life
      j['upperarm01' + k].rotation.set(
        0.095 +
          step * s * (0.52 + 0.27 * run) -
          gesture * 0.28 -
          reach -
          0.09 * fall,
        0.03 * s,
        -s *
          (0.55 -
            0.09 * gesture -
            0.024 * idle -
            0.21 * fall +
            cover * 0.15 -
            0.17 * rise),
        'ZXY',
      )
      j['lowerarm01' + k].rotation.set(
        0.32 -
          gesture * 1.04 -
          move * (0.34 + 0.87 * run) -
          (palm * 0.78 + wrench * 0.57 + 1.68 * cover + this.nod * 0.34) *
            life -
          0.3 * fall,
        0,
        s * (0.035 + 0.48 * cover + 0.15 * reach),
      )
      j['wrist' + k].rotation.set(0.07 + gesture * 0.18, s * 0.04, 0)
      // Pin the hands near the temples or the coat collar while bracing.
      // Blend the solve out before the locomotion cycle takes over.
      const protect = Math.max(this.brace, this.cold) * life * (1 - move)
      if (protect > 0.01) {
        this.arms[s === 1 ? 1 : 0].reach(
          r,
          vec().set(
            s * (0.089 + 0.065 * this.brace),
            1.28 + 0.19 * this.brace + 0.027 * s * wave,
            0.236 + 0.067 * this.brace,
          ),
          protect,
        )
      }
      for (let i = 2; i <= 5; i++)
        for (let n = 1; n <= 3; n++)
          j['finger' + i + '_' + n + k].rotation.y = -s * (0.22 + idle * 0.03)
    }
    if (enemy && this.mount) {
      const mount = this.mount,
        ready = this.alert * life,
        reload = this.load * life
      const raise = enemy.flash * 1.12
      mount.position.set(
        -0.079 + this.check * 0.13 + lean * 0.42 + twist * 0.23,
        1.235 +
          0.213 * ready -
          0.1 * reload -
          0.22 * this.check -
          0.55 * low +
          0.016 * step -
          hit * 0.18 -
          buckle * 0.34 +
          raise,
        0.325 + bend * 0.27 + 0.076 * ready - (enemy.merc ? 0.082 : 0),
      )
      mount.rotation.set(
        0.26 * (1 - ready) -
          0.085 * ready -
          0.39 * reload -
          raise -
          bend * 0.34,
        PI + twist * 0.71,
        0.36 * reload - lean * 0.56,
        'YXZ',
      )
      const release = smoothstep(fall, 0.13, 0.96)
      if (release) {
        mount.position.lerp(vec().set(-0.49, 1.04, -0.015), release)
        mount.rotation.set(
          lerp(mount.rotation.x, 0, release),
          lerp(mount.rotation.y, PI + 0.44, release),
          lerp(mount.rotation.z, 1.54, release),
          'YXZ',
        )
      }
      this.arms[0].reach(mount, vec().set(0.007, -0.029, 0.087))
      const palm = vec().set(
        enemy.merc ? -0.011 : -0.02,
        (enemy.merc ? -0.04 : -0.05) - reload * 0.155,
        enemy.merc ? -0.106 + 0.24 * reload : 0.069,
      )
      if (this.check > 0.001) {
        const scan = r.localToWorld(vec().set(0.19, 1.31 + 0.048 * wave, 0.36))
        palm.lerp(mount.worldToLocal(scan), this.check)
      }
      if (release) {
        // The support arm breaks contact and sinks beside the torso.
        const rest = r.localToWorld(vec().set(0.39, 0.92, 0))
        palm.lerp(mount.worldToLocal(rest), release)
      }
      this.arms[1].reach(mount, palm)
    }
  }
}
export class CastView {
  bodies: Performer[]
  key = new T.DirectionalLight(0xffdfd4, 1.48)
  rim = new T.DirectionalLight(0x31caff, 2.4)
  edge = new T.DirectionalLight(0xff395c, 1.85)
  constructor(public scene: T.Scene) {
    scene.environment = reflection()
    scene.environmentIntensity = 0.47
    this.bodies = models.map((_, i) => new Performer(scene, i))
    scene.add(
      this.key,
      this.rim,
      this.edge,
      new T.HemisphereLight(0xc3e6ff, 0xd18a94, 0.64),
    )
  }
  update(g: Game, time: number, dt: number) {
    const yaw = g.p.yaw
    this.key.position.set(-0.59, 1.13, 1).applyAxisAngle(vertical, yaw)
    this.rim.position.set(1, 0.7, -0.85).applyAxisAngle(vertical, yaw)
    this.edge.position.set(-1, 0.52, -1).applyAxisAngle(vertical, yaw)
    for (const actor of [...g.b.people, ...g.b.guards])
      this.bodies[actor.id].update(actor, time, g, dt)
  }
}
