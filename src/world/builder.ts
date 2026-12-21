import * as T from 'three'
import type { Substance } from '../simulation/space'
import { Player } from '../simulation/player'
import { props } from '../render/assets'
import { color, Lighting } from '../render/lighting'
import { surface, type Surface } from '../render/surfaces'
type Zone = 'street' | 'shaft' | 'underground' | 'home' | 'garage'
type Batch = {
  zone: Zone
  geo: T.BufferGeometry
  mat: T.Material
  poses: T.Matrix4[]
  colors: T.Color[]
  detail: boolean
  ground: boolean
}
const cube = new T.BoxGeometry(),
  fruit = new T.SphereGeometry(1, 9, 7),
  quad = new T.PlaneGeometry(),
  rod = new T.CylinderGeometry(1, 1, 1, 12),
  strand = new T.CylinderGeometry(1, 1, 1, 5)
const axis = new T.Vector3(0, 1, 0)
const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
export const steel = 0x46525b,
  trim = 0x222933,
  black = 0x12161a,
  ash = 0x8d9996,
  ivory = 0xc9c9b9,
  yellow = 0xf6ac39
export const red = 0xff2a1c,
  cyan = 0x4df8ff,
  amber = 0xff9a41
export const PI = Math.PI
export class World {
  scene = new T.Scene()
  player = new Player()
  lights = new Lighting()
  materials: Record<string, T.ShaderMaterial> = {}
  batches = new Map<string, Batch>()
  sectors: {
    batch: Batch
    mesh?: T.InstancedMesh
    x: number
    z: number
    r: number
  }[] = []
  solid: T.InstancedMesh[] = []
  previous = new T.Vector3(1e6, 0, 0)
  lastRange = 0
  vents: number[][] = []
  halos: number[][] = []
  transform = new T.Matrix4()
  detail = false
  zone: Zone = 'street'
  within(zone: Zone, fn: () => void) {
    const was = this.zone
    this.zone = zone
    fn()
    this.zone = was
  }
  constructor() {
    this.mat('plain', {})
    for (const [tex, world, rough] of [
      ['oak', 2.45, 0.38],
      ['wood', 2.05, 0.48],
      ['cracks', 3.24, 0.68],
      ['sheet', 3.85, 0.44],
      ['plaster', 2.86, 0.66],
    ] as const)
      this.mat(tex, {
        tex,
        world,
        rough,
        metal: tex === 'sheet' ? 0.65 : 0.045,
        pbr: true,
        arm: true,
      })
    this.mat('drain', {
      tex: 'cracks',
      pbr: true,
      world: 3.24,
      arm: true,
      wet: true,
      rough: 0.4,
    })
    this.mat('steel', { metal: 0.56, rough: 0.36 })
    this.mat('glass', { rough: 0.135, metal: 0.64, glass: true })
    this.mat('paint', { rough: 0.215, metal: 0.47, lacquer: true })
    this.mat('lit', { glow: true, emit: 1 })
    this.mat('wall', { tex: 'wall', pbr: true, world: 4.2 })
    this.mat('iron', {
      tex: 'iron',
      pbr: true,
      world: 3.1,
      arm: true,
      metal: 0.69,
      rough: 0.5,
    })
    this.mat('shutter', {
      tex: 'shutter',
      pbr: true,
      world: 3.8,
      arm: true,
      metal: 0.7,
    })
    this.mat('road', {
      tex: 'road',
      pbr: true,
      wet: true,
      rough: 0.38,
      world: 5.7,
      normal: 0.55,
    })
    this.mat('walk', {
      tex: 'walk',
      pbr: true,
      wet: true,
      arm: true,
      rough: 0.44,
      world: 2.55,
      normal: 0.5,
    })
    this.mat('windows', { tex: 'windows', world: 25, emit: 1.55, glow: true })
    this.mat('dry', { tex: 'walk', world: 2.1, pbr: true, arm: true })
    for (let i = 0; i < 6; i++)
      this.mat('tile' + i, {
        tex: 'district',
        rect: [0.324, 0.486, ((i % 3) + 0.014) / 3, i < 3 ? 0.507 : 0.007],
        emit: [0.68, 0.46, 0.39, 0.01, 0.46, 0.19][i],
        metal: 0.12,
      })
    this.mat('room', { tex: 'room', emit: 0.82, glow: true })
    for (const [tex, cols, rows, glow] of [
      ['ads', 2, 2, 2.1],
      ['shops', 2, 2, 1.05],
      ['machinery', 3, 2, 0],
    ] as const) {
      for (let j = 0; j < rows * cols; j++) {
        const emitter = tex == 'machinery' ? (j == 3 ? 0.88 : 0.018) : glow
        this.mat(tex + j, {
          tex,
          glow: emitter > 0.1,
          emit: emitter,
          glass: tex == 'shops',
          led: tex == 'ads',
          metal: 0.22,
          rect: [
            0.976 / cols,
            0.976 / rows,
            ((j % cols) + 0.012) / cols,
            1 - (Math.floor(j / cols) + 0.988) / rows,
          ],
        })
      }
    }
  }
  mat(key: string, o: Surface) {
    this.materials[key] = surface(o)
    return key
  }
  frame(x: number, z: number, angle: number, fn: () => void) {
    const prev = this.transform
    this.transform = prev
      .clone()
      .multiply(new T.Matrix4().makeRotationY(angle).setPosition(x, 0, z))
    fn()
    this.transform = prev
  }
  fine(fn: () => void) {
    const was = this.detail
    this.detail = true
    fn()
    this.detail = was
  }
  point(x: number, y: number, z: number) {
    return vec(x, y, z).applyMatrix4(this.transform)
  }
  block(
    x: number,
    z: number,
    w: number,
    d: number,
    angle = 0,
    k = 0.85,
    top = 6,
    kind: Substance = 'stone',
    low = -1,
  ) {
    const p = this.point(x, 0, z),
      t = this.transform.elements
    angle += Math.atan2(t[8], t[10])
    this.player.block(p.x, p.z, w, d, angle, top, kind, low)
    if (low > 0 || top < 0) return
    this.lights.contact(p.x, p.z, w, d, angle, k)
  }
  lamp(
    x: number,
    y: number,
    z: number,
    rgb: number,
    power: number,
    radius = 9,
    glow = 0,
  ) {
    const p = this.point(x, y, z)
    this.lights.lamp(p.x, y, p.z, rgb, power, radius)
    if (glow) this.halos.push([p.x, y, p.z, rgb, glow])
  }
  add(geo: T.BufferGeometry, material: string, t: T.Matrix4, c: T.Color) {
    const pose = this.transform.clone().multiply(t)
    const x = pose.elements[12],
      z = pose.elements[14],
      ground = material == 'road' || material == 'walk' || material === 'drain'
    const key = [
      this.zone,
      geo.id,
      material,
      this.detail,
      Math.floor(z / 18),
      Math.round(x / 32),
    ].join('/')
    if (!this.batches.has(key))
      this.batches.set(key, {
        zone: this.zone,
        geo,
        mat: this.materials[material],
        poses: [],
        colors: [],
        detail: this.detail,
        ground,
      })
    const b = this.batches.get(key)!
    b.poses.push(pose)
    b.colors.push(c)
  }
  shape(
    geo: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    m = 'plain',
    a = 0,
    rx = 0,
    rz = 0,
    power = 1,
  ) {
    const q = new T.Quaternion().setFromEuler(new T.Euler(rx, a, rz, 'YXZ'))
    this.add(
      geo,
      m,
      new T.Matrix4().compose(vec(x, y, z), q, vec(w, h, d)),
      color(c, power),
    )
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    m = 'plain',
    a = 0,
    rx = 0,
    rz = 0,
    power = 1,
  ) {
    this.shape(cube, x, y, z, w, h, d, c, m, a, rx, rz, power)
  }
  glow(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    power = 3,
    a = 0,
  ) {
    this.box(x, y, z, w, h, d, c, 'lit', a, 0, 0, power)
  }
  panel(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    m: string,
    a = 0,
    c = 0xffffff,
    power = 1,
    rx = 0,
  ) {
    this.shape(quad, x, y, z, w, h, 1, c, m, a, rx, 0, power)
  }
  tube(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c: number,
    m = 'steel',
    rx = 0,
    rz = 0,
    power = 1,
  ) {
    this.shape(rod, x, y, z, r, h, r, c, m, 0, rx, rz, power)
  }
  fruit(x: number, y: number, z: number, c: number) {
    this.shape(fruit, x, y, z, 0.097, 0.088, 0.097, c, 'paint', 0, 0, 0, 1)
  }
  line(
    x: number,
    y: number,
    z: number,
    X: number,
    Y: number,
    Z: number,
    r: number,
    c: number,
    m = 'steel',
    power = 1,
  ) {
    const start = vec(x, y, z),
      end = vec(X, Y, Z),
      delta = end.clone().sub(start),
      len = delta.length()
    if (len < 0.001) return
    this.add(
      r < 0.04 ? strand : rod,
      m,
      new T.Matrix4().compose(
        start.lerp(end, 0.5),
        new T.Quaternion().setFromUnitVectors(axis, delta.normalize()),
        vec(r, len, r),
      ),
      color(c, power),
    )
  }
  prop(
    name: string,
    x: number,
    y: number,
    z: number,
    scale: number,
    angle: number,
    can = 0,
  ) {
    const source = props[name]
    source.updateMatrixWorld()
    const root = new T.Matrix4()
      .makeRotationY(angle)
      .scale(vec(scale, scale, scale))
      .setPosition(x, y, z)
    const center = new T.Box3()
    const parts: T.Mesh[] = []
    source.traverse((obj) => {
      if (
        !(obj instanceof T.Mesh) ||
        (name == 'metal_trash_can' && +obj.name.includes('rust') !== can)
      )
        return
      parts.push(obj)
      center.expandByObject(obj)
    })
    const mid = center.getCenter(new T.Vector3())
    root.multiply(
      new T.Matrix4().makeTranslation(-mid.x, -center.min.y, -mid.z),
    )
    for (const p of parts) {
      const key = 'prop' + (p.material as T.MeshStandardMaterial).uuid
      this.materials[key] ??= surface(
        { rough: 0.62, metal: name == 'metal_trash_can' ? 0.72 : 0.0 },
        p.material as T.MeshStandardMaterial,
      )
      this.add(
        p.geometry,
        key,
        root.clone().multiply(p.matrixWorld),
        color(0xffffff),
      )
    }
  }

  private mount(b: Batch) {
    const mesh = new T.InstancedMesh(b.geo, b.mat, b.poses.length)
    b.poses.forEach((p, i) => {
      mesh.setMatrixAt(i, p)
      mesh.setColorAt(i, b.colors[i])
    })
    mesh.computeBoundingSphere()
    mesh.userData.zone = b.zone
    if (b.ground) mesh.layers.set(1)
    else if (b.zone === 'underground') mesh.layers.set(3)
    else if (!b.detail && !('GLOW' in (b.mat as T.ShaderMaterial).defines))
      mesh.layers.enable(2)
    mesh.matrixAutoUpdate = false
    this.scene.add(mesh)
    return mesh
  }
  finish() {
    for (const b of this.batches.values()) {
      const bounds = new T.Box3()
      b.geo.computeBoundingBox()
      for (const t of b.poses)
        bounds.union(b.geo.boundingBox!.clone().applyMatrix4(t))
      const { x, z } = bounds.getCenter(new T.Vector3()),
        size = bounds.getSize(new T.Vector3())
      if (b.detail)
        this.sectors.push({ batch: b, x, z, r: Math.hypot(size.x, size.z) / 2 })
      else this.solid.push(this.mount(b))
    }
    this.batches.clear()
    this.lights.build()
  }
  lod(cam: T.Camera, range: number) {
    const p = cam.position
    if (this.lastRange === range && p.distanceToSquared(this.previous) < 0.64)
      return
    this.previous.copy(p)
    this.lastRange = range
    const visible = (zone: Zone) => {
      if (zone === 'shaft') return true
      if (zone === 'underground')
        return (
          p.y < 1.46 ||
          (Math.abs(p.z - 16) < 11 && Math.abs(p.x) > 15 && Math.abs(p.x) < 39)
        )
      if (p.y < -1.6 && Math.abs(p.x) < 16) return false
      if (zone === 'home') return p.x < -32 && p.z < 22 && p.z > -9
      if (zone === 'garage') return p.x > 31 && p.z > 7 && p.z < 39
      return true
    }
    for (const s of this.sectors) {
      const d = visible(s.batch.zone)
        ? Math.hypot(p.x - s.x, p.z - s.z) - s.r
        : Infinity
      if (!s.mesh && d < range + 3) s.mesh = this.mount(s.batch)
      if (s.mesh) {
        s.mesh.visible = d < range
        if (d > range + 9) {
          s.mesh.removeFromParent()
          s.mesh.dispose()
          s.mesh = undefined
        }
      }
    }
    for (const b of this.solid) {
      const { center: q, radius: r } = b.boundingSphere!
      const offWing = Math.abs(p.x) < 9 && Math.abs(q.x) > 16 && q.y < 8
      b.visible =
        visible(b.userData.zone) &&
        Math.hypot(p.x - q.x, p.z - q.z) - r < (offWing ? 23 : range + 30)
    }
  }
}
