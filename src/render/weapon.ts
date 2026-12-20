import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { group } from './actors'
import type { Game } from '../game/game'
import { textures } from './assets'

const armor = 0x46525c,
  rubber = 0x111520,
  blued = 0x252f3c,
  steel = 0x95a3ab,
  signal = 0xff521d,
  ice = 0x4effe0
const paints = new Map<number, T.MeshStandardMaterial>()
function paint(c: number) {
  let m = paints.get(c)
  if (m) return m
  const cloth = c === rubber
  m = new T.MeshStandardMaterial({
    color: c,
    roughness: cloth ? 0.69 : 0.36,
    metalness: cloth ? 0.16 : 0.55,
    normalMap: textures['iron-n'] || null,
    normalScale: new T.Vector2(0.11, 0.11),
  })
  if (c === ice || c === signal) {
    m.emissive.setHex(c)
    m.emissiveIntensity = c === ice ? 2.8 : 0.69
  }
  paints.set(c, m)
  return m
}
function tool(parent: T.Object3D, long: boolean) {
  const base = group(parent),
    slide = group(base),
    mag = group(base),
    grip = group(base),
    support = group(base)
  const parts = new Map<T.Group, Map<number, T.BufferGeometry[]>>()
  function part(
    obj: T.Group,
    geom: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    c: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    geom.rotateX(rx)
    geom.rotateY(ry)
    geom.rotateZ(rz)
    geom.translate(x, y, z)
    if (!parts.has(obj)) parts.set(obj, new Map())
    const map = parts.get(obj)!
    if (!map.has(c)) map.set(c, [])
    map.get(c)!.push(geom.index ? geom.toNonIndexed() : geom)
  }
  function box(
    obj: T.Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    r = 0.002,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    part(obj, new RoundedBoxGeometry(w, h, d, 1, r), x, y, z, c, rx, ry, rz)
  }
  function pipe(
    obj: T.Group,
    y: number,
    z: number,
    r: number,
    d: number,
    c: number,
    x = 0,
  ) {
    part(obj, new T.CylinderGeometry(r, r, d, 20), x, y, z, c, Math.PI / 2)
  }
  const front = long ? -0.46 : -0.159,
    back = long ? 0.201 : 0.109
  pipe(base, 0, front + 0.048, 0.015, 0.15, blued)
  pipe(base, 0, front, 0.022, 0.048, rubber)
  for (let i = 0; i < 4; i++)
    pipe(
      base,
      0,
      front + 0.014 - i * 0.008,
      0.0225,
      0.003,
      i === 1 ? signal : armor,
    )
  box(base, 0, -0.038, 0.017, 0.065, 0.031, back * 1.52, blued, 0.007)
  box(base, 0, -0.098, 0.041, 0.054, 0.139, 0.074, rubber, 0.01, -0.19)
  for (let j = 0; j < 7; j++)
    box(
      base,
      0,
      -0.066 - 0.013 * j,
      0.037 + 0.002 * j,
      0.058,
      0.006,
      0.064,
      armor,
      0.002,
      -0.19,
    )
  box(base, 0, -0.059, -0.012, 0.013, 0.055, 0.013, steel, 0.003, -0.3)
  box(base, 0, -0.082, -0.031, 0.02, 0.008, 0.077, rubber)
  box(base, 0, -0.064, -0.066, 0.02, 0.044, 0.008, rubber)
  box(slide, 0, 0.003, 0, 0.072, 0.062, back * 2, armor, 0.008)
  box(slide, 0, 0.028, -0.008, 0.049, 0.015, back * 1.93, blued)
  box(slide, 0, 0, back, 0.058, 0.042, 0.014, rubber, 0.005)
  for (let j = 0; j < 3; j++)
    box(slide, 0, -0.01 + j * 0.01, back + 0.0075, 0.035, 0.003, 0.003, armor)
  for (const s of [-1, 1]) {
    box(slide, 0.036 * s, 0.001, -0.017, 0.006, 0.039, back * 0.96, blued)
    for (let j = 0; j < 6; j++)
      box(
        slide,
        0.036 * s,
        0.002,
        back - 0.016 - 0.009 * j,
        0.005,
        0.046,
        0.004,
        rubber,
        0.001,
        -0.35,
      )
    box(slide, 0.038 * s, -0.013, 0.003, 0.004, 0.006, 0.058, signal)
    box(slide, 0.022 * s, 0.043, back - 0.019, 0.015, 0.025, 0.032, rubber)
    box(slide, 0.02 * s, 0.046, back - 0.002, 0.006, 0.005, 0.003, ice)
    box(base, 0.031 * s, -0.036, 0.016, 0.006, 0.011, 0.033, steel)
    for (let j = 0; j < 3; j++)
      box(
        base,
        0.034 * s,
        -0.036,
        -0.052 - 0.009 * j,
        0.008,
        0.009,
        0.005,
        rubber,
      )
  }
  box(slide, 0, 0.044, -back + 0.017, 0.009, 0.024, 0.021, rubber)
  box(slide, 0, 0.052, -back + 0.005, 0.004, 0.006, 0.003, ice)
  if (long) {
    box(base, 0, -0.012, 0.291, 0.071, 0.1, 0.208, blued, 0.017)
    box(base, 0, 0.011, 0.303, 0.066, 0.059, 0.213, rubber, 0.011)
    pipe(base, 0, -0.302, 0.039, 0.249, armor)
    box(base, 0, 0.024, -0.216, 0.056, 0.028, 0.38, blued)
    for (let i = 0; i < 22; i++)
      box(
        base,
        0,
        0.041,
        -0.015 - i * 0.017,
        0.046,
        0.009,
        0.01,
        i === 3 ? signal : armor,
      )
    for (const s of [-1, 1]) {
      for (let j = 0; j < 9; j++)
        box(
          base,
          s * 0.039,
          0.004,
          -0.218 - j * 0.021,
          0.006,
          0.023,
          0.013,
          rubber,
        )
      box(base, s * 0.04, -0.017, -0.29, 0.005, 0.01, 0.16, signal)
      box(base, s * 0.033, 0.071, 0.029, 0.012, 0.062, 0.049, blued)
      box(base, s * 0.037, 0.075, 0.016, 0.009, 0.015, 0.02, steel)
    }
    box(base, 0, 0.104, 0.029, 0.077, 0.012, 0.048, armor)
    box(base, 0, 0.049, 0.035, 0.045, 0.009, 0.031, rubber)
    box(base, 0, 0.052, 0.054, 0.022, 0.004, 0.003, ice)
    box(base, 0, -0.043, -0.104, 0.069, 0.059, 0.099, blued, 0.008)
    box(mag, 0, -0.127, -0.119, 0.053, 0.17, 0.08, rubber, 0.005, 0.169)
    for (let i = 0; i < 8; i++)
      box(
        mag,
        0,
        -0.09 - i * 0.014,
        -0.112 - i * 0.0025,
        0.057,
        0.006,
        0.078,
        i === 4 ? signal : armor,
      )
    box(slide, -0.051, 0.004, -0.012, 0.046, 0.014, 0.017, steel)
  } else {
    box(base, 0, -0.038, -0.092, 0.058, 0.046, 0.103, blued, 0.005)
    pipe(base, -0.048, -0.142, 0.015, 0.023, rubber)
    box(mag, 0, -0.165, 0.05, 0.058, 0.025, 0.079, armor, 0.005, -0.19)
    box(mag, 0, -0.168, 0.052, 0.059, 0.006, 0.081, signal, 0.002, -0.19)
    box(slide, 0, 0.033, -0.023, 0.036, 0.009, 0.067, steel, 0.003)
    box(slide, 0, 0.038, -0.01, 0.026, 0.004, 0.035, rubber)
    for (let i = 0; i < 3; i++)
      box(slide, 0, 0.039, 0.015 + i * 0.009, 0.019, 0.004, 0.003, steel)
  }
  function hand(obj: T.Group, s: number, z: number, y: number) {
    const px = s * 0.043
    box(obj, px, y, z, 0.076, 0.103, 0.124, rubber, 0.027, -0.17, 0, 0.19 * s)
    box(obj, px + s * 0.031, y, z, 0.026, 0.084, 0.093, blued, 0.012, -0.14)
    for (let j = 0; j < 4; j++) {
      if (s === 1 && j === 0) {
        box(obj, 0.032, -0.059, -0.01, 0.025, 0.023, 0.099, rubber, 0.011)
        continue
      }
      const yp = y + 0.033 - j * 0.022
      box(
        obj,
        0.012 * s,
        yp,
        z - 0.056,
        0.081 - j * 0.005,
        0.024,
        0.041,
        rubber,
        0.011,
        0.07,
        -0.15 * s,
      )
      box(
        obj,
        0.041 * s,
        yp,
        z - 0.051,
        0.037,
        0.021,
        0.036,
        armor,
        0.008,
        0.05,
        -0.22 * s,
      )
    }
    box(
      obj,
      -0.038 * s,
      y + 0.034,
      z + 0.014,
      0.036,
      0.036,
      0.099,
      rubber,
      0.015,
      0.24,
      -0.05 * s,
    )
    box(
      obj,
      px + s * 0.02,
      y - 0.054,
      z + 0.075,
      0.106,
      0.112,
      0.084,
      blued,
      0.018,
      -0.22,
      -s * 0.36,
    )
    box(
      obj,
      px + s * 0.029,
      y - 0.061,
      z + 0.09,
      0.112,
      0.117,
      0.013,
      signal,
      0.003,
      -0.22,
      -s * 0.36,
    )
    box(
      obj,
      px + s * 0.082,
      y - 0.117,
      z + 0.183,
      0.147,
      0.152,
      0.298,
      rubber,
      0.048,
      0.4,
      0.52 * s,
    )
    box(
      obj,
      px + s * 0.111,
      y - 0.093,
      z + 0.19,
      0.144,
      0.082,
      0.175,
      armor,
      0.022,
      0.4,
      0.52 * s,
    )
  }
  hand(grip, 1, 0.063, -0.108)
  hand(support, -1, long ? -0.275 : 0.018, long ? -0.072 : -0.119)
  for (const [obj, sets] of parts)
    for (const [color, geos] of sets) {
      const mesh = new T.Mesh(mergeGeometries(geos), paint(color))
      obj.add(mesh)
    }
  const flame = new T.Mesh(
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial({ color: new T.Color(14, 6, 1) }),
  )
  flame.position.set(0, 0, front - 0.069)
  base.add(flame)
  return {
    base,
    update(g: Game, aspect: number, pulse: number) {
      const { p, b } = g,
        aim = b.ads,
        rise = Math.sin((Math.PI * b.reload) / b.gun.reload),
        slideIn = Math.sin((b.swap / 0.32) * Math.PI)
      const bob = p.onGround ? Math.min(1, p.speed * 0.29) * (1 - aim) : 0
      const side = Math.min(1, aspect / 1.53)
      base.position.set(
        (0.177 * side + 0.009 * bob * Math.sin(p.pace * 4)) * (1 - aim) -
          0.047 * rise,
        -(long ? 0.163 : 0.153) * (1 - aim) -
          (long ? 0.073 : 0.056) * aim -
          0.14 * slideIn -
          0.032 * rise +
          0.007 * bob * Math.cos(p.pace * 8),
        (long ? -0.614 : -0.431) + b.kick * 0.45 + 0.046 * rise,
      )
      base.rotation.set(
        -0.04 * (1 - aim) + b.kick * 1.2 + rise * 0.44,
        (1 - aim) * 0.128 + rise * 0.54,
        rise * 0.89 - 0.053 * slideIn,
      )
      slide.position.z = pulse * 0.67
      mag.position.y = -rise * 0.32
      mag.position.x = -rise * 0.063
      support.position.y = -rise * 0.18
      support.position.z = rise * (long ? 0.355 : 0.074)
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
