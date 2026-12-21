import type { Battle, Person } from './combat'
import { dist, facing, floor, turn, type Point } from '../simulation/space'

export type Activity =
  | 'idle'
  | 'serve'
  | 'buy'
  | 'speak'
  | 'listen'
  | 'repair'
  | 'shelter'
  | 'check'
  | 'flinch'
export const stations = [
  [-25, 11.53], // cook inside the open stall
  [-25, 13.31],
  [-46.35, 29.03],
  [-45.12, 30.19],
  [26.47, 20.72],
] as const
const turnTo = (a: Person, q: Point, dt: number) => {
  a.yaw += turn(facing(a, q) - a.yaw) * Math.min(1, dt * 6.4)
}
function clearLine(b: Battle, a: Person, end: Point) {
  return (
    b.nav.walkable(a, end) &&
    b.p.clear(end.x, end.z) &&
    Math.abs(floor(a.x, a.z) - floor(end.x, end.z)) < 0.22
  )
}
function freeDirection(b: Battle, a: Person, origin: Point, run: boolean) {
  const yaw = facing(a, origin) + Math.PI
  // Prefer movement away from the source. Never lay a body through a wall
  // or down a stairwell. In a confined booth the resident will brace instead.
  for (const length of run ? (a.id < 6 ? [1.85] : [5, 3.5, 2.1]) : [1.68]) {
    for (const angle of [
      0,
      0.62,
      -0.62,
      1.3,
      -1.3,
      1.83,
      -1.83,
      2.53,
      -2.53,
      Math.PI,
    ]) {
      const q = {
        x: a.x - Math.sin(yaw + angle) * length,
        z: a.z - Math.cos(yaw + angle) * length,
      }
      if (dist(q, origin) < 1.55 || !clearLine(b, a, q)) continue
      // Reserve a capsule for the full body, including a fall in progress.
      // Checking just the other resident's feet lets runners cross their torso.
      const distanceFromPath = (x: number, z: number) => {
        const proj = Math.max(
          0,
          Math.min(
            1,
            ((x - a.x) * (q.x - a.x) + (z - a.z) * (q.z - a.z)) /
              (length * length),
          ),
        )
        return Math.hypot(
          x - a.x - proj * (q.x - a.x),
          z - a.z - proj * (q.z - a.z),
        )
      }
      if (distanceFromPath(b.p.x, b.p.z) < 0.47 && dist(b.p, a) > 0.46) continue
      if (
        b.people.some((v) => {
          if (v === a) return false
          if (distanceFromPath(v.x, v.z) < 0.54) return true
          if (v.recovery > 0) {
            for (let d = 0.28; d < 1.78; d += 0.28) {
              if (
                distanceFromPath(
                  v.x - Math.sin(v.fallYaw) * d,
                  v.z - Math.cos(v.fallYaw) * d,
                ) < 0.62
              )
                return true
            }
          }
          if (run && v.fear && v.moving && v.route[0]) {
            const end = v.route[0]
            for (let f = 0.25; f <= 1; f += 0.25)
              if (
                distanceFromPath(
                  v.x + (end.x - v.x) * f,
                  v.z + (end.z - v.z) * f,
                ) < 0.5
              )
                return true
          }
          return false
        })
      )
        continue
      return q
    }
  }
}

export function frighten(b: Battle, a: Person, origin: Point, hit = false) {
  if (!a.fear || (hit && a.recovery <= 0)) {
    a.route = []
    a.timer = 0.18 + 0.035 * (a.id % 5)
    a.threat = { x: origin.x, z: origin.z }
    a.fled = false
    a.returning = a.id < 6 || a.id >= 15
  }
  a.fear = Math.max(a.fear, hit ? 4.95 : 4.55)
  if (hit && a.recovery <= 0) {
    const landing = freeDirection(b, a, origin, false)
    if (landing) {
      a.recovery = 2.65
      a.fallYaw = facing(a, landing)
      a.moving = false
    }
  }
}

export type Walk = (
  a: Person,
  dt: number,
  speed: number,
  face?: boolean,
) => void
export function routine(b: Battle, a: Person, dt: number, walk: Walk) {
  const { p, time } = b,
    home = a.patrol[0],
    distance = dist(p, a)
  a.timer -= dt
  a.duck = false
  a.activity = 'idle'
  a.moving = false
  const settle = (q: Point, r = 0.17) => {
    if (dist(a, q) < r) {
      a.route = []
      return true
    }
    if (!a.route.length && a.timer <= 0) {
      if (clearLine(b, a, q)) a.route = [q]
      else {
        a.route = b.nav.path(a, q)
        const end = a.route[a.route.length - 1]
        if (end && b.nav.walkable(end, q)) a.route.push(q)
      }
      a.timer = 0.46
    }
    walk(a, dt, a.returning ? 1.46 : 1.22)
    return false
  }
  if (a.recovery > 0) {
    a.fear = Math.max(0, a.fear - dt)
    a.recovery = Math.max(0, a.recovery - dt)
    a.timer = 0.1
    return
  }
  // Hold a threatening sight line for a moment. A glance past a resident
  // should not send the whole square running.
  if (
    !a.fear &&
    b.aim &&
    distance < 9 &&
    distance > 0.3 &&
    Math.abs(turn(facing(p, a) - b.yaw)) * distance < 0.32 &&
    Math.abs(a.eye.y - 0.28 - p.y - Math.tan(b.pitch) * distance) < 0.57 &&
    p.visible(p, a.eye)
  ) {
    a.alarm += dt
    if (a.alarm > 0.52) frighten(b, a, p)
  } else a.alarm = 0
  if (a.fear > 0) {
    a.fear = Math.max(0, a.fear - dt)
    if (!a.fled && a.timer <= 0) {
      const cover = freeDirection(b, a, a.threat, true)
      if (cover) a.route = [cover]
      a.fled = true
    }
    walk(a, dt, 3.15 + (a.id % 3) * 0.26)
    if (!a.moving) {
      a.activity = 'flinch'
      turnTo(a, a.threat, dt)
    }
    if (a.fear === 0) {
      a.route = []
      a.timer = 0
    }
    return
  }
  if (a.returning) {
    if (!settle(home, 0.13)) return
    a.returning = false
  }
  const facePlayer = distance < 2.1 && p.visible(a.eye, p)
  const cycle = time % 15
  switch (a.id) {
    case 0:
    case 1:
    case 2:
    case 3:
    case 4:
    case 5:
      if (distance < 5.4 && p.visible(a.eye, p)) turnTo(a, p, dt)
      else if (a.id === 1) {
        turnTo(a, { x: -36, z: 34 }, dt)
        if (time % 6 < 3.1) a.activity = 'serve'
      } else if (a.id === 5) {
        turnTo(a, { x: -51, z: 12 }, dt)
        if (time % 8 < 3) a.activity = 'buy'
      } else if (a.id === 4 && time % 9 < 5) a.activity = 'listen'
      break
    case 15: {
      const buyer = b.people[11]
      if (buyer && dist(a, buyer) < 2.3 && !buyer.fear) {
        turnTo(a, buyer, dt)
        a.activity = cycle < 3.8 ? 'speak' : 'serve'
      } else {
        turnTo(a, { x: -24, z: 13 }, dt)
        a.activity = 'serve'
      }
      break
    }
    case 16: {
      const visiting = cycle < 7 || cycle > 12
      const goal = visiting ? home : { x: -21.24, z: 12.32 }
      if (settle(goal, 0.2)) {
        turnTo(a, visiting ? b.people[10] : { x: -18, z: 9 }, dt)
        a.activity = visiting && cycle > 3 ? 'buy' : 'listen'
      }
      break
    }
    case 17:
    case 18: {
      const peer = b.people[a.id === 17 ? 13 : 12]
      turnTo(a, facePlayer && distance < 1.24 ? p : peer, dt)
      const firstSpeaking = time % 9.4 < 4.2
      a.activity = firstSpeaking === (a.id === 17) ? 'speak' : 'listen'
      break
    }
    case 19: {
      const atWheel = time % 12 < 8
      if (settle(atWheel ? home : { x: 26.64, z: 22.3 }, 0.14)) {
        turnTo(
          a,
          facePlayer && distance < 1.25 ? p : { x: 25.85, z: 20.63 },
          dt,
        )
        if (atWheel && !facePlayer) a.activity = 'repair'
        else a.activity = 'listen'
      }
      break
    }
    default: {
      if (a.id === 8 && time % 25 < 12) {
        if (settle(home, 0.24)) {
          turnTo(a, facePlayer ? p : { x: -39, z: 16 }, dt)
          a.activity = 'shelter'
        }
      } else {
        const goal = a.patrol[a.cursor % a.patrol.length]
        if (!a.route.length && a.timer <= 0) {
          if (dist(a, goal) < 0.61) {
            a.cursor++
            a.timer = 1.15 + 0.33 * (a.id % 4)
          } else {
            a.route = b.nav.path(a, goal)
            a.timer = 1.5
          }
        }
        walk(a, dt, 1.05 + (a.id % 4) * 0.13)
      }
    }
  }
  if (facePlayer && !a.moving && distance < 1.13) turnTo(a, p, dt)
}
