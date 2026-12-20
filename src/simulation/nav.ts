import { Space, dist, floor, restricted, type Point } from './space'
// Half-metre lattice. Edges cannot cut an obstacle corner. Cached traversability,
// binary heap open set and generation stamps avoid work on untouched tiles.
const N = 256,
  half = 128
const point = (i: number) => ({
  x: ((i % N) - half) * 0.5,
  z: (Math.floor(i / N) - half) * 0.5,
})
const id = (p: Point) =>
  Math.round(p.x * 2) + half + N * (Math.round(p.z * 2) + half)
export class Nav {
  private free = new Uint8Array(N * N)
  private seen = new Int32Array(N * N)
  private cost = new Float32Array(N * N)
  private prev = new Int32Array(N * N)
  private gen = 0
  constructor(public space: Space) {}
  private open(n: number, crouch: boolean) {
    const p = point(n)
    if (Math.abs(p.x) > 57 || Math.abs(p.z) > 48) return false
    if (!this.free[n])
      this.free[n] = this.space.clear(p.x, p.z, 1.77, undefined, 0.345)
        ? 3
        : this.space.clear(p.x, p.z, 1.2, undefined, 0.345)
          ? 2
          : 1
    return this.free[n] >= (crouch ? 2 : 3)
  }
  path(a: Point, b: Point, crouch = false, safe = false) {
    const gen = ++this.gen
    const snap = (p: Point) => {
      let best = Infinity,
        at = -1
      const n = id(p)
      for (let k = -4; k <= 4; k++)
        for (let l = -4; l <= 4; l++) {
          const v = n + k + l * N,
            d = dist(p, point(v))
          if (d < best && this.open(v, crouch)) {
            best = d
            at = v
          }
        }
      return at
    }
    const start = snap(a),
      dest = snap(b)
    if (start < 0 || dest < 0) return []
    const heap: [number, number][] = []
    const add = (v: number, score: number) => {
      let i = heap.length
      while (i > 0) {
        const parent = (i - 1) >> 1
        if (heap[parent][1] <= score) break
        heap[i] = heap[parent]
        i = parent
      }
      heap[i] = [v, score]
    }
    this.cost[start] = 0
    this.seen[start] = gen
    add(start, 0)
    const goal = point(dest)
    while (heap.length) {
      const [q] = heap[0],
        last = heap.pop()!
      if (heap.length) {
        let i = 0
        while (i * 2 + 1 < heap.length) {
          let l = i * 2 + 1
          if (l + 1 < heap.length && heap[l + 1][1] < heap[l][1]) l++
          if (heap[l][1] >= last[1]) break
          heap[i] = heap[l]
          i = l
        }
        heap[i] = last
      }
      if (this.seen[q] === -gen) continue
      this.seen[q] = -gen
      if (q === dest) {
        const path: Point[] = []
        for (let k = q; k !== start; k = this.prev[k]) path.push(point(k))
        return path.reverse()
      }
      for (const dx of [-1, 0, 1])
        for (const dz of [-N, 0, N]) {
          const v = q + dx + dz
          if (this.seen[v] === -gen || !this.open(v, crouch)) continue
          if (
            dx &&
            dz &&
            (!this.open(q + dx, crouch) || !this.open(q + dz, crouch))
          )
            continue
          const a = point(q),
            b = point(v),
            y = floor(a.x, a.z)
          if (safe && restricted(b)) continue
          if (
            Math.abs(y - floor(b.x, b.z)) > 0.236 ||
            (dx &&
              dz &&
              (Math.abs(y - floor(a.x, b.z)) > 0.236 ||
                Math.abs(y - floor(b.x, a.z)) > 0.236))
          )
            continue
          const cost =
            this.cost[q] +
            (dx && dz ? 1.41422 : 1) +
            (this.free[v] === 2 ? 2 : 0)
          if (this.seen[v] === gen && this.cost[v] <= cost) continue
          this.seen[v] = gen
          this.cost[v] = cost
          this.prev[v] = q
          add(v, cost + dist(point(v), goal) * 2.02)
        }
    }
    return []
  }
}
