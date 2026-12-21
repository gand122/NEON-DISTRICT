import { belowRoad } from '../simulation/levels'
import type { Game } from './game'
import { spots, type Id } from './places'
import { dist, floor, type Point } from '../simulation/space'

export type Directions = {
  id: Id
  path: Point[]
  metres: number
  next: Point
  arrived: boolean
}
function distanceToSegment(p: Point, a: Point, b: Point) {
  const x = b.x - a.x,
    z = b.z - a.z
  const f = Math.max(
    0,
    Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1)),
  )
  return Math.hypot(p.x - a.x - f * x, p.z - a.z - f * z)
}

// The HUD and both maps consume the same polyline. Keep a corridor while
// walking it, reconnect from the exact position and replan on deviations.
export class Guidance {
  private bores?: { path: Point[]; cost: number }[]
  private nodes: Point[] = []
  private key = ''
  private origin: Point = { x: 0, z: 0 }
  private owner?: Game['b']
  private recent?: Directions
  private eye = 0
  constructor(private game: Game) {}
  get(id = this.game.q.goal?.[0]): Directions | undefined {
    const g = this.game,
      { p, b } = g
    if (!id || b.range) return
    const safe = g.safeRoute(id),
      key = id + safe
    const same = this.key === key && this.owner === b
    if (
      same &&
      dist(this.origin, p) < 0.005 &&
      Math.abs(this.eye - p.y) < 0.005
    )
      return this.recent
    this.key = key
    this.owner = b
    this.eye = p.y
    const start = (this.origin = { x: p.x, z: p.z }),
      goal = spots[id]
    this.recent = undefined
    if (g.inReach(id, p)) {
      this.nodes = []
      return (this.recent = {
        id,
        path: [start],
        metres: 0,
        next: goal,
        arrived: true,
      })
    }
    // The covered part is a second deck beneath normal streets. The stairs
    // rejoin the ordinary path graph. Evaluate both exits once per crossing.
    if (belowRoad(p.x, p.z, p.feet)) {
      if (!same || !this.bores) {
        this.bores = [-1, 1]
          .map((side) => {
            const exit = { x: side * 19.5, z: 16 }
            const path = [exit, ...g.route(id, exit)]
            return {
              path,
              cost: path.slice(1).reduce((s, q, i) => s + dist(path[i], q), 0),
            }
          })
          .filter((v) => v.path.length > 1)
      }
      const paths = this.bores
        .map((v) => ({
          path: [start, ...v.path],
          metres: dist(start, v.path[0]) + v.cost,
        }))
        .sort((a, b) => a.metres - b.metres)
      if (!paths.length) return
      const { path, metres } = paths[0],
        next = path[1]
      return (this.recent = { id, path, metres, next, arrived: false })
    }
    this.bores = undefined
    const nav = b.nav
    const clear = (a: Point, q: Point) => nav.walkable(a, q, safe)
    const smooth = (points: Point[]) => {
      const nodes = [start]
      for (let i = 0; i < points.length;) {
        const a = nodes[nodes.length - 1]
        // Short sight lines give stable bends around cars and door frames.
        let j = Math.min(points.length - 1, i + 22)
        while (j >= i && !clear(a, points[j])) j--
        if (j < i) return []
        nodes.push(points[j])
        i = j + 1
      }
      return nodes
    }
    let nodes = this.nodes
    if (
      !same ||
      nodes.length < 2 ||
      distanceToSegment(start, nodes[0], nodes[1]) > 1.1 ||
      !clear(start, nodes[1])
    ) {
      nodes = smooth(g.route(id))
    }
    while (
      nodes.length > 2 &&
      clear(start, nodes[2]) &&
      (dist(start, nodes[2]) < 13 || dist(start, nodes[1]) < 0.7)
    )
      nodes.shift()
    this.nodes = nodes
    if (nodes.length < 2) return
    const path = [start, ...nodes.slice(1)]
    let metres = 0
    for (let i = 1; i < path.length; i++) metres += dist(path[i - 1], path[i])
    // A low beam can hide the waypoint even when the path is walkable.
    const turn = path[1]
    let next = turn
    for (let f = 1; f > 0.01; f -= 0.05) {
      const x = p.x + (turn.x - p.x) * f,
        z = p.z + (turn.z - p.z) * f
      next = { x, z }
      if (p.visible(p, { x, z, y: floor(x, z) + 0.82 })) break
    }
    return (this.recent = { id, path, metres, next, arrived: false })
  }
}
