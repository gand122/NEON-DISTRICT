import { Fieldwork } from './fieldwork'
import * as T from 'three'
import { CastView, group } from './actors'
import { Impacts } from './impacts'
import { Equipment } from './weapon'
import { targets, spots } from '../game/places'
import { type Cue } from '../game/combat'
import type { Game } from '../game/game'
import { type V3 } from '../simulation/space'
import { u } from './lighting'
import { paint } from './assets'
const forward = new T.Vector3(0, 0, 1)
const vec = (p: V3) => new T.Vector3(p.x, p.y, p.z)
function simple(
  g: T.Object3D,
  geom: T.BufferGeometry,
  col: number,
  x: number,
  y: number,
  z: number,
  brightness = 1,
) {
  const m = new T.Mesh(
    geom,
    new T.MeshBasicMaterial({
      color: new T.Color(col).multiplyScalar(brightness),
    }),
  )
  m.position.set(x, y, z)
  g.add(m)
  return m
}
function rangeTarget(parent: T.Group, x: number, z: number) {
  const g = group(parent, x, 1.746, z)
  simple(g, new T.BoxGeometry(0.061, 1.71, 0.091), 0x526372, 0, -0.766, -0.1)
  simple(g, new T.BoxGeometry(0.8, 0.14, 0.56), 0x374649, 0, -1.53, 0)
  const plate = group(g)
  const circle = (r: number, i: number, color: number) =>
    simple(plate, new T.CircleGeometry(r, 48), color, 0, 0, i * 0.003)
  circle(0.443, 0, 0xf6d995)
  circle(0.407, 1, 0x151920)
  circle(0.322, 2, 0xdedbc8)
  circle(0.306, 3, 0x344351)
  circle(0.211, 4, 0xecc78f)
  circle(0.195, 5, 0x1e1b25)
  const center = circle(0.112, 6, 0xff3d06)
  return {
    plate,
    update(time: number) {
      center.material.color
        .setHex(time ? 0x63ffe1 : 0xff3d06)
        .multiplyScalar(time ? 5 : 1.55)
      const age = 0.28 - time
      plate.rotation.x = time * Math.sin(age * 34) * 0.84
    },
  }
}
export class ActionView {
  equipment = new Equipment()
  fieldwork: Fieldwork
  cast: CastView
  targets
  range
  box
  panel
  marks: T.InstancedMesh
  marksNext = 0
  impacts: Impacts
  private plateMarks: T.Mesh[] = []
  private plateNext = 0
  private lastShot = 0
  private session?: Game['b']
  constructor(
    public scene: T.Scene,
    public game: Game,
  ) {
    this.impacts = new Impacts(scene)
    this.cast = new CastView(scene)
    this.fieldwork = new Fieldwork(scene)
    this.range = group(scene)
    this.targets = targets.map((q) => rangeTarget(this.range, q.x, q.z))
    this.box = group(scene, spots.core.x, 0.878, spots.core.z)
    simple(
      this.box,
      new T.BoxGeometry(0.67, 0.293, 0.407),
      0x262b35,
      0,
      0.118,
      0,
    )
    for (const s of [-1, 1]) {
      simple(
        this.box,
        new T.BoxGeometry(0.082, 0.304, 0.415),
        0xa67533,
        s * 0.241,
        0.117,
        0,
      )
      simple(
        this.box,
        new T.BoxGeometry(0.29, 0.048, 0.025),
        0xffb03e,
        0,
        0.143,
        s * 0.213,
        4,
      )
    }
    const labels = [
      'К О Н Т Р О Л Ь',
      'Д О П У С К',
      'Т Р Е В О Г А',
      'Р Е М О Н Т',
      'З А Б А С Т О В К А',
      'О П Е Ч А Т А Н О',
    ]
    this.panel = labels.map((msg, i) => {
      const map = paint('status' + i, 768, 100, (c) => {
        c.fillStyle = '#061017'
        c.fillRect(0, 0, 768, 100)
        c.fillStyle = [
          '#ffd880',
          '#71ffdb',
          '#ff3f1e',
          '#75e7ff',
          '#ffbf44',
          '#f86646',
        ][i]
        c.textAlign = 'center'
        c.font = 'bold 54px Arial'
        c.fillText(msg, 384, 69)
      })
      const plane = new T.Mesh(
        new T.PlaneGeometry(4.95, 0.57),
        new T.MeshBasicMaterial({ map }),
      )
      plane.position.set(34, 3.396, -7.453)
      scene.add(plane)
      return plane
    })
    const mark = paint('impact', 96, 96, (c) => {
      c.translate(48, 48)
      c.fillStyle = '#ccc'
      c.beginPath()
      for (let i = 0; i < 42; i++) {
        let r = 20 + Math.random() * 27
        c.lineTo(Math.cos(0.15 * i) * r, Math.sin(0.15 * i) * r)
      }
      c.fill()
      c.fillStyle = '#080604'
      c.beginPath()
      c.arc(0, 0, 21, 0, Math.PI * 2)
      c.fill()
    })
    this.marks = new T.InstancedMesh(
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({
        map: mark,
        alphaTest: 0.5,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
      80,
    )
    this.marks.frustumCulled = false
    this.marks.count = 0
    scene.add(this.marks)
    const scorch = new T.MeshBasicMaterial({
      map: mark,
      alphaTest: 0.5,
      color: 0x73635b,
    })
    for (let i = 0; i < 32; i++) {
      const decal = new T.Mesh(this.marks.geometry, scorch)
      decal.scale.setScalar(0.061)
      this.plateMarks.push(decal)
    }
  }
  cue(c: Cue) {
    if (this.session !== this.game.b) this.reset()
    this.impacts.cue(c)
    const { from, hit, target } = c
    if (!from || !hit || hit.kind === 'body') return
    const dest = vec(hit)
    if (target !== undefined && target >= 0) {
      const decal = this.plateMarks[this.plateNext++ % this.plateMarks.length]
      this.targets[target].plate.add(decal)
      decal.position.set(
        hit.x - targets[target].x,
        hit.y - 1.746,
        0.019 + (this.plateNext % 32) * 0.00005,
      )
      decal.rotation.z = this.plateNext * 1.57
      return
    }
    const m = this.marks,
      i = this.marksNext++ % 80,
      n = vec(hit.normal),
      s = hit.kind === 'stone' ? 0.142 : 0.096
    m.setMatrixAt(
      i,
      new T.Matrix4().compose(
        dest.addScaledVector(n, 0.013),
        new T.Quaternion().setFromUnitVectors(forward, n),
        new T.Vector3(s, s, 1),
      ),
    )
    m.setColorAt(
      i,
      new T.Color(
        { stone: 0x9a8b7b, steel: 0xb8cdda, wood: 0xb16b31, glass: 0xb4ffff }[
          hit.kind
        ],
      ),
    )
    m.count = Math.min(this.marksNext, 80)
    m.instanceMatrix.needsUpdate = m.instanceColor!.needsUpdate = true
  }
  private reset() {
    this.session = this.game.b
    this.lastShot = 0
    this.marksNext = this.marks.count = 0
    this.impacts.reset()
    for (const m of this.plateMarks) m.removeFromParent()
    this.plateNext = 0
  }
  update(dt: number, time: number) {
    const { b, p, q } = this.game
    if (this.session !== b) this.reset()
    this.cast.update(this.game, time, dt)
    this.fieldwork.update(this.game, dt)
    this.range.visible = b.range
    this.targets.forEach((f, i) => f.update(b.targetFlash[i]))
    this.box.visible = !q.s.core
    this.panel.forEach(
      (mesh, i) =>
        (mesh.visible =
          i === (q.s.ending ? 2 + q.s.ending : b.danger ? 2 : b.pass ? 1 : 0)),
    )
    const flash = b.guards.find((g) => g.flash > 0.018)
    // Short flashes may expire inside one long simulation frame.
    const shot = b.shots !== this.lastShot && b.shotAge < 0.12
    this.equipment.pulse = Math.max(
      b.flash / b.gun.handling.flash,
      shot ? 0.52 : 0,
    )
    this.lastShot = b.shots
    this.equipment.update(this.game, dt, shot)
    if (this.equipment.pulse) {
      const r = (1 - b.ads) * 0.13
      u.flash.value.set(
        p.x - 0.72 * Math.sin(b.yaw) + r * Math.cos(b.yaw),
        p.y - 0.12 + 0.64 * Math.sin(b.pitch),
        p.z - 0.72 * Math.cos(b.yaw) - r * Math.sin(b.yaw),
        this.equipment.pulse * (b.slot ? 6 : 8),
      )
    } else if (flash)
      u.flash.value.set(flash.x, 1.51, flash.z, flash.flash * 70)
    else u.flash.value.w = 0
    this.impacts.update(dt)
  }
}
