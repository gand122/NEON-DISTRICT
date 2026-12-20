import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { surface } from './surfaces'
import { type Game } from '../game/game'
import { Guard, type Person } from '../game/combat'
import { dist, floor } from '../simulation/space'
const dark = 0x202431,
  jet = 0x0d111b,
  metal = 0x75848b
const coats = [
  0x302937, 0x353544, 0xd3ddd9, 0x282c3a, 0xcd6425, 0xf6a027, 0x366978,
  0x872d49, 0x525780, 0xb29769,
]
const hairs = [0x73223b, 0x553832, 0xa7a6ab, jet, 0x293133, 0x41246c]
const trims = [0xf62c31, 0xc68032, 0x48ffd2, 0xecbe76, 0xff9633, 0xda64ff]
const skin = [0xb68b78, 0x724634, 0xb88b74, 0xb38b7c, 0xa4795e, 0xdca386]
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
// Keep animation joints on the CPU and stream one instance buffer per surface.
function pool(scene: T.Scene, geometry: T.BufferGeometry, emit = 0.12) {
  const mesh = new T.InstancedMesh(
    geometry,
    surface({ rough: 0.52, metal: 0.17, emit }),
    680,
  )
  mesh.count = 0
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  return mesh
}
function faceGeometry() {
  const geo = new T.SphereGeometry(1, 24, 16, 0, Math.PI)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++)
    geo.attributes.uv.setXY(
      i,
      0.5 + 0.48 * pos.getX(i),
      0.5 + 0.5 * pos.getY(i),
    )
  return geo
}
export class CastView {
  batches: T.InstancedMesh[]
  bodies: ReturnType<CastView['make']>[]
  face = faceGeometry()
  constructor(public scene: T.Scene) {
    this.batches = [
      pool(scene, new RoundedBoxGeometry(1, 1, 1, 1, 0.105)),
      pool(scene, new T.SphereGeometry(0.5, 12, 9)),
      pool(scene, new T.BoxGeometry(), 1.7),
    ]
    this.bodies = Array.from({ length: 15 }, (_, i) => this.make(i))
  }
  make(i: number) {
    const guard = i >= 10,
      merc = i === 12 || i === 14,
      c = guard ? (merc ? 0x6a695d : 0x39435b) : coats[i]
    const trim = guard ? (merc ? 0xff8222 : 0xff2035) : trims[i] || 0x41c7ea,
      female = [0, 2, 5, 7].includes(i),
      mass = female ? 0.86 : guard ? 1.13 : 1
    const root = new T.Group(),
      torso = group(root, 0, 0.91),
      head = group(torso, 0, 0.7),
      arms: { arm: T.Group; fore: T.Group; s: number }[] = [],
      legs: { leg: T.Group; shin: T.Group; s: number }[] = []
    const parts: { m: T.Object3D; color: T.Color; kind: number }[] = []
    const shape = (
      obj: T.Object3D,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      tint: number,
      kind = 0,
    ) => {
      const m = group(obj, x, y, z)
      m.scale.set(w, h, d)
      parts.push({ m, color: new T.Color(tint), kind })
      return m
    }
    const shade = new T.Mesh(
      new T.PlaneGeometry(1.05, 0.67),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader:
          'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec2 v;void main(){gl_FragColor=vec4(.001,.002,.006,.76*(1.-smoothstep(.06,.5,length(v-.5))));}',
      }),
    )
    shade.rotation.x = -Math.PI * 0.5
    this.scene.add(shade)
    shape(torso, 0, 0, 0, 0.361 * mass, 0.24, 0.235, dark)
    shape(torso, 0, 0.252, 0, 0.399 * mass, 0.534, 0.263, c, 1)
    shape(torso, 0, 0.345, 0, 0.448 * mass, 0.313, 0.26, c)
    shape(torso, 0, 0.128, 0, 0.34 * mass, 0.32, 0.222, c)
    shape(torso, 0, 0.06, 0, 0.401 * mass, 0.074, 0.267, jet)
    shape(torso, 0, 0.065, 0.142, 0.094, 0.053, 0.019, metal)
    shape(torso, 0, 0.51, 0, 0.147, 0.202, 0.155, skin[i] || dark, 1)
    shape(torso, 0, 0.32, 0.14, 0.012, 0.39, 0.015, metal)
    for (const s of [-1, 1]) {
      const leg = group(root, s * 0.104 * mass, 0.88)
      const shin = group(leg, 0, -0.39)
      legs.push({ leg, shin, s })
      shape(leg, 0, -0.173, 0, 0.192 * mass, 0.503, 0.21, dark, 1)
      shape(leg, 0, -0.27, 0, 0.17 * mass, 0.267, 0.189, dark)
      shape(shin, 0, -0.16, -0.015, 0.15, 0.415, 0.166, i === 2 ? c : dark)
      shape(shin, 0, -0.336, -0.01, 0.168, 0.162, 0.183, jet)
      shape(shin, 0, -0.414, 0.052, 0.17, 0.126, 0.302, jet)
      shape(shin, 0, -0.468, 0.052, 0.175, 0.038, 0.303, 0x3f454e)
      if (guard || i === 0 || i === 4) {
        shape(shin, 0, -0.02, 0.089, 0.147, 0.17, 0.07, guard ? 0x535f69 : jet)
        shape(leg, 0.086 * s, -0.202, 0.028, 0.051, 0.16, 0.17, jet)
      }
      const arm = group(torso, 0.243 * s * mass, 0.414),
        fore = group(arm, 0, -0.29)
      arms.push({ arm, fore, s })
      shape(arm, 0, -0.095, 0, 0.176 * mass, 0.405, 0.198, c, 1)
      shape(arm, 0, -0.202, 0, 0.135, 0.16, 0.145, c)
      shape(fore, 0, -0.119, 0, 0.148, 0.349, 0.16, c, 1)
      shape(fore, 0, -0.219, 0, 0.132, 0.068, 0.144, jet)
      shape(
        fore,
        0,
        -0.304,
        0.008,
        0.102,
        0.164,
        0.112,
        guard || female ? jet : skin[i] || dark,
        1,
      )
      shape(
        arm,
        0.078 * s * mass,
        -0.064,
        0,
        0.024,
        0.094,
        0.118,
        guard ? trim : dark,
      )
      shape(torso, s * 0.12, 0.472, 0.034, 0.075, 0.187, 0.241, c).rotation.z =
        s * 0.48
      shape(
        torso,
        s * 0.11,
        0.422,
        0.142,
        0.032,
        0.141,
        0.029,
        trim,
      ).rotation.z = -s * 0.48
      shape(
        torso,
        s * 0.125,
        0.22,
        0.141,
        0.115,
        0.098,
        0.039,
        i === 3 ? dark : c,
      )
      shape(torso, s * 0.125, 0.265, 0.161, 0.113, 0.016, 0.02, jet)
      if (guard) {
        shape(arm, 0, 0.015, 0, 0.229, 0.197, 0.249, dark)
        shape(torso, s * 0.117, 0.33, 0.158, 0.209, 0.266, 0.085, 0x202b34)
        for (let j = 0; j < 2; j++)
          shape(
            torso,
            s * (0.053 + j * 0.096),
            0.158,
            0.187,
            0.083,
            0.15,
            0.078,
            0x3f4b52,
          )
        shape(torso, s * 0.135, 0.343, 0.202, 0.1, 0.021, 0.014, trim, 2)
      }
    }
    let face: T.Mesh | undefined
    if (i < 6) {
      const [w, h, dx, dy] = [
        [0.4, 0.624, 0.516, 0.453],
        [0.419, 0.708, 0.51, 0.404],
        [0.376, 0.63, 0.521, 0.461],
        [0.401, 0.672, 0.51, 0.416],
        [0.471, 0.66, 0.508, 0.448],
        [0.397, 0.588, 0.536, 0.446],
      ][i]
      face = new T.Mesh(
        this.face,
        surface({
          tex: 'faces',
          rect: [
            w / 3,
            h / 2,
            ((i % 3) + dx - w / 2) / 3,
            1 - (Math.floor(i / 3) + dy + h / 2) / 2,
          ],
          emit: 0.53,
        }),
      )
      face.scale.set(0.119, 0.155, 0.129)
      face.matrixAutoUpdate = false
      this.scene.add(face)
      const hair = hairs[i]
      shape(head, 0, 0, -0.021, 0.247, 0.322, 0.24, hair, 1)
      if (i !== 1) {
        shape(head, 0, 0.108, -0.009, 0.269, 0.148, 0.267, hair, 1)
        if (i === 2)
          shape(head, 0.021, 0.186, -0.094, 0.13, 0.136, 0.128, hair, 1)
        if (i === 0 || i === 5)
          for (const s of [-1, 1])
            shape(
              head,
              s * 0.108,
              0.004,
              -0.028,
              0.071,
              0.338,
              0.195,
              hair,
              1,
            ).rotation.z = 0.081
        if (i === 4) shape(head, 0, 0.095, 0, 0.278, 0.061, 0.282, hair)
        if (i === 5)
          for (const s of [-1, 1])
            shape(head, s * 0.143, 0, -0.004, 0.047, 0.115, 0.1, jet)
      }
      if (i === 1) shape(torso, 0, 0.175, 0.168, 0.326, 0.537, 0.044, 0x74312d)
      if (i === 3) shape(torso, 0, 0.327, 0.16, 0.041, 0.3, 0.012, jet)
      if (i === 2) {
        shape(torso, 0.105, 0.32, 0.171, 0.089, 0.027, 0.014, 0x24cdaf)
        shape(torso, 0.105, 0.32, 0.17, 0.027, 0.089, 0.014, 0x24cdaf)
      }
    } else {
      shape(head, 0, 0.026, -0.012, 0.302, 0.35, 0.313, guard ? 0x273342 : c, 1)
      shape(head, 0, -0.028, 0.076, 0.222, 0.241, 0.179, jet)
      shape(head, 0, 0.03, 0.146, 0.235, 0.072, 0.062, 0x424554)
      shape(head, 0, 0.032, 0.182, 0.208, 0.022, 0.021, trim, 2)
      shape(head, 0, 0.093, 0.083, 0.291, 0.051, 0.209, dark)
      for (let j = 0; j < 3; j++)
        shape(
          head,
          0,
          -0.048 - j * 0.026,
          0.167,
          0.11 - j * 0.016,
          0.013,
          0.008,
          metal,
        )
    }
    if (guard) {
      shape(torso, 0, 0.336, 0.464, 0.104, 0.116, merc ? 0.51 : 0.26, jet)
      shape(torso, 0, 0.361, 0.525, 0.112, 0.063, merc ? 0.42 : 0.223, metal)
      shape(torso, 0, 0.331, 0.684, 0.061, 0.065, merc ? 0.34 : 0.084, dark)
      shape(torso, 0, 0.219, 0.427, 0.073, 0.189, 0.077, dark)
      shape(torso, 0, 0.423, 0.389, 0.038, 0.041, 0.08, jet)
    }
    return (a: Person, t: number, talking: boolean, active: boolean) => {
      shade.visible = active
      if (face) face.visible = active
      if (!active) return
      const enemy = a instanceof Guard ? a : null,
        fall = enemy?.fall || 0
      const step = a.moving ? Math.sin(a.walk) : 0,
        idle = Math.sin(2.4 * t + i),
        crouch = a.duck ? 1 : 0
      root.position.set(a.x, floor(a.x, a.z) + fall * 0.134, a.z)
      root.rotation.set(-fall * 1.564, a.yaw + Math.PI, 0, 'YXZ')
      shade.position.set(a.x, floor(a.x, a.z) + 0.012, a.z)
      torso.position.y =
        0.91 + 0.009 * idle - 0.52 * crouch + 0.015 * step * step
      torso.rotation.set(
        0.16 * crouch + (enemy?.flinch || 0) * -1,
        0.04 * step,
        talking ? 0.047 * idle : 0,
      )
      head.rotation.set(
        talking ? 0.087 * Math.sin(t * 7) : idle * 0.023,
        0.086 * Math.sin(t * 1.4 + i),
        0,
      )
      for (const { leg, shin, s } of legs) {
        leg.position.y = 0.88 - 0.52 * crouch
        leg.rotation.x = step * s * 0.56 - 1.11 * crouch
        shin.rotation.x = Math.max(0, step * s * 0.55) + 2.12 * crouch
      }
      for (const { arm, fore, s } of arms) {
        arm.rotation.z = guard ? s * 0.145 : s * 0.1
        arm.rotation.x = guard ? -0.63 : -s * step * 0.46
        fore.rotation.x = guard
          ? -1.66 + (enemy?.loading ? 0.76 : 0)
          : talking && s === 1
            ? -0.82 - 0.34 * idle
            : -0.23
        fore.rotation.z = guard ? -s * 0.89 : -s * 0.139
      }
      root.updateMatrixWorld()
      if (face)
        face.matrix.multiplyMatrices(
          head.matrixWorld,
          new T.Matrix4().makeScale(0.119, 0.155, 0.129),
        )
      if (face) face.matrixWorldNeedsUpdate = true
      for (const part of parts) {
        const m = this.batches[part.kind],
          k = m.count++
        m.setMatrixAt(k, part.m.matrixWorld)
        m.setColorAt(k, part.color)
      }
    }
  }
  update(g: Game, time: number) {
    for (const m of this.batches) m.count = 0
    for (const person of [...g.b.people, ...g.b.guards]) {
      this.bodies[person.id](
        person,
        time,
        g.q.dialog?.npc === person.id,
        !g.b.range &&
          dist(person, g.p) < 36 &&
          (dist(person, g.p) > 0.32 ||
            (person instanceof Guard && person.hp === 0)),
      )
    }
    for (const m of this.batches) {
      m.visible = !!m.count
      if (m.count) {
        m.instanceMatrix.needsUpdate = true
        m.instanceColor!.needsUpdate = true
      }
    }
  }
}
