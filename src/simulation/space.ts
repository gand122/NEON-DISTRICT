import { deck, inHome, inShop, belowRoad, galleryFloor } from './levels'
export type Point = { x: number; z: number }
export type V3 = Point & { y: number }
export type Substance = 'stone' | 'steel' | 'wood' | 'glass' | 'body'
export type Block = Point & {
  w: number
  d: number
  angle: number
  low: number
  top: number
  kind: Substance
  c: number
  s: number
}
export type Hit = V3 & { distance: number; normal: V3; kind: Substance }
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const clamp = (n: number, a: number, b: number) =>
  Math.max(a, Math.min(n, b))
export const facing = (a: Point, b: Point) => Math.atan2(a.x - b.x, a.z - b.z)
export const turn = (d: number) => Math.atan2(Math.sin(d), Math.cos(d))
export function direction(yaw: number, pitch: number): V3 {
  return {
    x: -Math.sin(yaw) * Math.cos(pitch),
    y: Math.sin(pitch),
    z: -Math.cos(yaw) * Math.cos(pitch),
  }
}
export function floor(x: number, z: number) {
  if (Math.abs(x) < 4.34) return 0
  const raised = deck(x, z)
  if (raised !== undefined) return raised
  if (Math.abs(x + 40) < (z < 27 ? 1.34 : 8) && z >= 25.5 && z <= 39)
    return 0.146 + 0.16 * Math.min(3, 1 + Math.floor((z - 25.5) * 2))
  if (Math.abs(x + 42) < (z > 1 ? 1.34 : 7) && z <= 2.5 && z >= -9)
    return 0.146 + 0.16 * Math.min(3, 1 + Math.floor((2.5 - z) * 2))
  return 0.146
}
export function level(x: number, z: number, feet: number) {
  return belowRoad(x, z, feet) ? galleryFloor : floor(x, z)
}
export function inside(x: number, z: number, feet = 0) {
  return (
    (Math.abs(x + 40) < 8 && z > 27 && z < 39) ||
    (Math.abs(x + 42) < 7 && z < 1 && z > -9) ||
    (x > 38 && x < 51 && z < -35 && z > -45) ||
    inHome(x, z) ||
    inShop(x, z) ||
    belowRoad(x, z, feet) ||
    x > 65
  )
}
export function district({ x, z, feet = 0 }: Point & { feet?: number }) {
  if (inHome(x, z)) return 'Квартира 08'
  if (inShop(x, z)) return 'Мастерская «Ротор»'
  if (feet < -0.3) return 'Коллектор Т-4'
  if (x > 65) return 'Стрелковый зал'
  if (inside(x, z) && x < 0) return z > 20 ? 'Бар «Отлив»' : 'Клиника «Шов»'
  if (x < -16) return z > 2 ? 'Ночной рынок' : 'Дворы Хигаси'
  if (x > 16) return z < -8 ? 'Комплекс «Створ»' : 'Грузовая набережная'
  return 'Минами'
}
export function restricted(p: Point) {
  return p.x > 16.5 && p.x < 57 && p.z < -8.2
}
const tile = (x: number) => Math.floor(x / 5)
const key = (x: number, z: number) => x * 1024 + z
export class Space {
  blocks: Block[] = []
  shutter?: Block
  grid = new Map<number, Block[]>()
  block(
    x: number,
    z: number,
    w: number,
    d: number,
    angle = 0,
    top = 6,
    kind: Substance = 'stone',
    low = -1,
  ) {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const b = { x, z, w, d, angle, top, kind, low, c, s }
    this.blocks.push(b)
    const rx = (Math.abs(c * w) + Math.abs(s * d)) / 2 + 0.61,
      rz = (Math.abs(s * w) + Math.abs(c * d)) / 2 + 0.61
    for (let i = tile(x - rx); i <= tile(x + rx); i++)
      for (let j = tile(z - rz); j <= tile(z + rz); j++) {
        const k = key(i, j)
        if (!this.grid.has(k)) this.grid.set(k, [])
        this.grid.get(k)!.push(b)
      }
    return b
  }
  local(x: number, z: number) {
    return this.grid.get(key(tile(x), tile(z))) || []
  }
  clear(x: number, z: number, h = 1.76, y = floor(x, z), r = 0.305) {
    for (const b of this.local(x, z)) {
      if (b.top <= y + 0.005 || b.low >= y + h) continue
      const dx = x - b.x,
        dz = z - b.z
      const a = Math.max(0, Math.abs(b.c * dx - b.s * dz) - b.w / 2),
        q = Math.max(0, Math.abs(b.s * dx + b.c * dz) - b.d / 2)
      if (a * a + q * q < r * r) return false
    }
    return true
  }
  // Circle in the horizontal plane with explicit vertical clearance.
  slide(p: Point, y: number, h: number, r = 0.29) {
    for (let i = 0; i < 4; i++) {
      let moved = false
      for (const b of this.local(p.x, p.z)) {
        if (b.top <= y + 0.005 || b.low >= y + h) continue
        const dx = p.x - b.x,
          dz = p.z - b.z,
          x = b.c * dx - b.s * dz,
          z = b.s * dx + b.c * dz
        const px = b.w / 2 - Math.abs(x),
          pz = b.d / 2 - Math.abs(z)
        if (px <= -r || pz <= -r) continue
        let a = Math.max(0, -px) * Math.sign(x),
          v = Math.max(0, -pz) * Math.sign(z)
        const len = Math.hypot(a, v)
        if (len >= r) continue
        if (len) {
          a *= r / len - 1
          v *= r / len - 1
        } else if (px < pz) a = (Math.sign(x) || 1) * (r + px)
        else v = (Math.sign(z) || 1) * (r + pz)
        p.x += b.c * a + b.s * v
        p.z += b.c * v - b.s * a
        moved = true
      }
      if (!moved) break
    }
  }
  // Slabs in each obstacle's own frame. Shared by visibility, shot and cover tests.
  cast(o: V3, v: V3, limit: number): Hit | null {
    let hit: Hit | null = null
    const tested = new Set<Block>()
    const intersect = (b: Block) => {
      const dx = o.x - b.x,
        dz = o.z - b.z
      const origin = [b.c * dx - b.s * dz, o.y, b.s * dx + b.c * dz]
      const speed = [b.c * v.x - b.s * v.z, v.y, b.s * v.x + b.c * v.z]
      const lo = [-b.w / 2, b.low, -b.d / 2],
        hi = [b.w / 2, b.top, b.d / 2]
      let near = -Infinity,
        far = limit,
        axis = 0
      for (let j = 0; j < 3; j++) {
        if (Math.abs(speed[j]) < 1e-8) {
          if (origin[j] < lo[j] || origin[j] > hi[j]) return
          continue
        }
        const a = (lo[j] - origin[j]) / speed[j],
          q = (hi[j] - origin[j]) / speed[j]
        if (Math.min(a, q) > near) {
          near = Math.min(a, q)
          axis = j
        }
        far = Math.min(far, Math.max(a, q))
        if (near > far) return
      }
      if (far < 0 || near > limit) return
      const t = Math.max(0, near),
        sg = -Math.sign(speed[axis])
      const normal = {
        x: axis === 0 ? b.c * sg : axis === 2 ? b.s * sg : 0,
        y: axis === 1 ? sg : 0,
        z: axis === 0 ? -b.s * sg : axis === 2 ? b.c * sg : 0,
      }
      hit = {
        distance: t,
        x: o.x + v.x * t,
        y: o.y + v.y * t,
        z: o.z + v.z * t,
        normal,
        kind: b.kind,
      }
      limit = t
    }
    let i = tile(o.x),
      j = tile(o.z)
    const sx = Math.sign(v.x) || 1,
      sz = Math.sign(v.z) || 1
    let tx = v.x ? ((i + (sx > 0 ? 1 : 0)) * 5 - o.x) / v.x : Infinity,
      tz = v.z ? ((j + (sz > 0 ? 1 : 0)) * 5 - o.z) / v.z : Infinity
    for (let t = 0; t <= limit;) {
      for (const b of this.grid.get(key(i, j)) || [])
        if (!tested.has(b)) {
          tested.add(b)
          intersect(b)
        }
      if (tx < tz) {
        i += sx
        t = tx
        tx += Math.abs(5 / v.x)
      } else {
        j += sz
        t = tz
        tz += Math.abs(5 / v.z)
      }
    }
    if (v.y < 0) {
      let t = (level(o.x, o.z, o.y) - o.y) / v.y
      for (let k = 0; k < 3; k++)
        t = (level(o.x + t * v.x, o.z + t * v.z, o.y) - o.y) / v.y
      if (t > 0 && t < limit)
        return {
          distance: t,
          x: o.x + v.x * t,
          y: o.y + v.y * t,
          z: o.z + v.z * t,
          normal: { x: 0, y: 1, z: 0 },
          kind: 'stone',
        }
    }
    return hit
  }
  visible(a: V3, b: V3) {
    const d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)
    return (
      d < 0.01 ||
      !this.cast(
        a,
        { x: (b.x - a.x) / d, y: (b.y - a.y) / d, z: (b.z - a.z) / d },
        d - 0.015,
      )
    )
  }
}
