import { stations, frighten, routine, type Activity } from './residents'
import { Player } from '../simulation/player'
import { Nav } from '../simulation/nav'
import {
  dist,
  clamp,
  direction,
  facing,
  turn,
  floor,
  restricted,
  type V3,
  type Point,
  type Hit,
  type Substance,
} from '../simulation/space'
import { cast, covers, targets } from './places'
import { guns, Recoil, swapDuration, feedbackTime } from './weapons'
export { guns } from './weapons'
export type Confirmation = 'plate' | 'hit' | 'critical' | 'kill'
export type Sound =
  | 'pistol'
  | 'rifle'
  | 'dry'
  | 'alarm'
  | 'step'
  | 'load'
  | 'release'
  | 'seat'
  | 'rack'
  | 'grab'
  | 'hurt'
  | 'mark'
  | Substance
export type Cue = {
  sound: Sound
  at?: Point
  hit?: Hit
  from?: V3
  weapon?: number
  result?: Confirmation
  target?: number
}
export type Mode =
  | 'watch'
  | 'patrol'
  | 'search'
  | 'engage'
  | 'flank'
  | 'cover'
  | 'down'
  | 'standby'
export class Person {
  x: number
  z: number
  yaw = 0
  walk = 0
  moving = false
  duck = false
  timer = 0
  route: Point[] = []
  cursor = 1
  fear = 0
  recovery = 0
  fallYaw = 0
  returning = false
  alarm = 0
  fled = false
  threat: Point = { x: 0, z: 0 }
  activity: Activity = 'idle'
  get prone() {
    return this.recovery > 0.38 && this.recovery < 2.32
  }
  constructor(
    public id: number,
    public patrol: Point[],
  ) {
    this.x = patrol[0].x
    this.z = patrol[0].z
    this.yaw = facing(this, patrol[1] || { x: 0, z: 0 })
  }
  get eye() {
    return {
      x: this.x,
      y: floor(this.x, this.z) + (this.duck ? 0.98 : 1.6),
      z: this.z,
    }
  }
}
const patrols = [
  [
    [34, -13],
    [36, -11],
    [29, -12],
    [27, -18],
  ],
  [
    [20, -28],
    [20, -17],
    [28, -18],
    [28, -28],
  ],
  [
    [39, -23],
    [32, -23],
    [29, -16],
    [41, -16],
  ],
  [
    [35, -35],
    [26, -34],
    [30, -27],
    [36, -27],
  ],
  [
    [47, -23],
    [48, -32],
    [41, -33],
    [41, -22],
  ],
]
export class Guard extends Person {
  hp: number
  mode: Mode = 'patrol'
  last: Point
  aware = 0
  noticed = 0
  flash = 0
  flinch = 0
  // Store the incoming impulse in world space. A guard may turn during recovery.
  impact = { x: 0, z: 0, torque: 0, head: false, lower: false }
  fall = 0
  scan = 0
  seen = false
  cool = 0
  loading = 0
  rounds: number
  burst = 0
  plan = 0
  enraged = false
  constructor(
    id: number,
    public merc: boolean,
    points: Point[],
  ) {
    super(id, points)
    this.last = points[0]
    this.hp = merc ? 154 : 96
    this.rounds = merc ? 18 : 8
    this.scan = id * 0.017
  }
}
const pathOf = (a: number[][]) => a.map(([x, z]) => ({ x, z }))
export function civilians() {
  const people = cast.map(([, , x, z], i) => new Person(i, [{ x, z }]))
  for (const row of [
    [
      [-1, 28],
      [1, 8],
      [-1, -13],
    ],
    [
      [2, -30],
      [1, -19],
      [1, 16],
    ],
    [
      [-38, 18.92],
      [-47, 22],
      [-40, 6],
    ],
    [
      [29, 6],
      [31, 26],
      [47, 26],
    ],
  ])
    people.push(new Person(people.length, pathOf(row)))
  // Keep the existing guard and resident IDs stable across saved games.
  stations.forEach(([x, z], i) => people.push(new Person(i + 15, [{ x, z }])))
  return people
}
const offset = (p: V3, v: V3, t: number): V3 => ({
  x: p.x + t * v.x,
  y: p.y + t * v.y,
  z: p.z + t * v.z,
})
function sphere(
  o: V3,
  v: V3,
  c: V3,
  r: number,
  kind: Substance = 'body',
): Hit | null {
  const x = c.x - o.x,
    y = c.y - o.y,
    z = c.z - o.z,
    t = x * v.x + y * v.y + z * v.z
  const d = t * t + r * r - (x * x + y * y + z * z)
  if (d < 0 || t < 0) return null
  const distance = Math.max(0, t - Math.sqrt(d)),
    pt = offset(o, v, distance)
  return {
    ...pt,
    distance,
    kind,
    normal: { x: (pt.x - c.x) / r, y: (pt.y - c.y) / r, z: (pt.z - c.z) / r },
  }
}
function actorHit(o: V3, v: V3, eye: V3, low: boolean) {
  let h: Hit | null = null,
    head = false
  for (const [dy, r] of [
    [0, 0.158],
    [-0.32, 0.254],
    [-0.59, 0.231],
    [-0.82, 0.19],
    [-1.11, 0.173],
    [-1.42, 0.155],
  ]) {
    if (low && dy < -0.85) break
    const p = sphere(o, v, { ...eye, y: eye.y + dy }, r)
    if (p && (!h || p.distance < h.distance)) {
      h = p
      head = !dy
    }
  }
  return { h, head }
}
const coords = (a: Point) => ({ x: a.x, z: a.z })
const random = () => Math.random() - 0.5
export class Battle {
  nav: Nav
  people = civilians()
  guards = patrols.map(
    (pts, i) => new Guard(10 + i, i === 2 || i === 4, pathOf(pts)),
  )
  trigger = 0
  slot = 0
  ammo = guns.map((g) => g.mag)
  reserve = [60, 150]
  held = false
  aim = false
  ads = 0
  cool = 0
  reload = 0
  swap = 0
  private adsSpeed = 0
  recoil = new Recoil()
  shotAge = Infinity
  get kick() {
    return this.recoil.pitch
  }
  get side() {
    return this.recoil.yaw
  }
  heat = 0
  flash = 0
  hurt = 0
  confirm = 0
  kill = false
  result: Confirmation = 'hit'
  hits = 0
  shots = 0
  targetFlash = [0, 0, 0, 0]
  time = 0
  alert = 0
  rage = false
  pass = false
  resolution = 0
  range = false
  foot = 0
  get standDown() {
    return this.resolution > 0
  }
  resolve(ending: number) {
    this.resolution = ending
    if (!ending) return
    this.alert = 0
    for (const g of this.guards)
      if (g.hp) {
        g.aware = g.noticed = g.flash = 0
        g.seen = g.enraged = g.duck = g.moving = false
        g.route = []
        g.mode = ending === 1 ? 'patrol' : 'standby'
      }
  }
  emit: (cue: Cue) => void = () => {}
  constructor(public p: Player) {
    this.nav = new Nav(p)
  }
  get gun() {
    return guns[this.slot]
  }
  get yaw() {
    return this.p.yaw + this.side
  }
  get pitch() {
    return clamp(this.p.pitch + this.kick, -1.55, 1.55)
  }
  get deaths() {
    return this.guards.filter((g) => g.hp <= 0).length
  }
  get danger() {
    return !this.range && this.alert > 0 && !this.standDown
  }
  get spread() {
    const a = this.gun.accuracy
    return (
      a.rest * (1 - (1 - a.aimed) * this.ads) +
      (this.p.onGround ? this.p.speed * a.movement : 0.035) +
      this.heat * a.perHeat * (1 - 0.49 * this.ads)
    )
  }
  relax() {
    this.p.keys.clear()
    this.trigger = 0
    this.p.jump = this.held = this.aim = false
  }
  select(n: number) {
    if (this.slot === n || !guns[n]) return
    this.trigger = this.reload = this.heat = 0
    this.slot = n
    this.swap = swapDuration
    this.flash = 0
    this.shotAge = Infinity
    this.cool = 0
    this.held = false
    this.emit({ sound: 'load', weapon: this.slot })
  }
  load() {
    if (
      !this.reload &&
      !this.swap &&
      this.reserve[this.slot] > 0 &&
      this.ammo[this.slot] < this.gun.mag
    ) {
      this.trigger = 0
      this.reload = this.gun.reload
      this.emit({ sound: 'load', weapon: this.slot })
    }
  }
  supply() {
    this.reserve = [75, 180]
    this.p.hp = 100
    this.emit({ sound: 'grab' })
  }
  press() {
    if (!this.held) {
      this.held = true
      // Buffer a single quick follow-up click until the action cycles.
      this.trigger = Math.max(0.105, this.cool + 1 / 30)
      this.fire()
    }
  }
  private alarm(g: Guard, provoked = false) {
    if (!this.alert) this.emit({ sound: 'alarm', at: coords(g) })
    this.alert = 6
    if (provoked) {
      g.enraged = true
      this.rage = true
      this.pass = false
    }
    if (!g.aware) {
      g.mode = 'search'
      g.cool = g.merc ? 0.38 : 0.66
      g.plan = 0
      g.route = []
    }
    g.aware = 9
    g.last = coords(this.p)
  }
  private noise(pt: Point, byPlayer: boolean) {
    if (this.range) return
    for (const a of this.people)
      if (
        dist(a, pt) < 19 &&
        this.p.feet > -1 &&
        (dist(a, pt) < 7 ||
          this.p.visible(a.eye, { ...pt, y: floor(pt.x, pt.z) + 1.4 }))
      )
        frighten(this, a, pt)
    if (byPlayer && !this.standDown && this.p.feet > -1)
      for (const g of this.guards) {
        if (g.hp > 0 && dist(g, pt) < 29) this.alarm(g, true)
      }
  }
  private fire(overrun = 0) {
    const { p, slot, gun } = this
    if (this.cool || this.reload || this.swap || p.hp <= 0) return
    this.trigger = 0
    this.cool = gun.delay - overrun
    if (this.ammo[slot] <= 0) {
      if (!this.reserve[slot]) this.held = false
      this.emit({ sound: 'dry' })
      this.load()
      return
    }
    this.ammo[slot]--
    this.shots++
    this.shotAge = 0
    const v = direction(
      this.yaw + random() * this.spread,
      this.pitch + random() * this.spread,
    )
    const o = { x: p.x, y: p.y, z: p.z }
    const muzzle = offset(o, v, 0.5),
      right = 0.18 * (1 - this.ads)
    muzzle.x += Math.cos(this.yaw) * right
    muzzle.z -= Math.sin(this.yaw) * right
    muzzle.y -= 0.15 - 0.09 * this.ads
    const obstruction = p.cast(
      o,
      direction(facing(o, muzzle), Math.atan2(muzzle.y - o.y, dist(o, muzzle))),
      Math.hypot(dist(o, muzzle), muzzle.y - o.y),
    )
    let hit = obstruction || p.cast(o, v, 94)
    let actor: Guard | undefined,
      head = false,
      target = -1,
      civil: Person | undefined
    if (this.range && !obstruction) {
      // The scoring face is a disk. A spherical proxy produced floating impacts.
      targets.forEach((q, i) => {
        if (Math.abs(v.z) < 1e-6) return
        const distance = (q.z + 0.018 - o.z) / v.z
        if (distance < 0 || distance >= (hit?.distance ?? 94)) return
        const pt = offset(o, v, distance)
        if (Math.hypot(pt.x - q.x, pt.y - 1.746) > 0.443) return
        hit = {
          ...pt,
          distance,
          normal: { x: 0, y: 0, z: -Math.sign(v.z) },
          kind: 'steel',
        }
        target = i
      })
    } else if (!obstruction) {
      for (const g of [...this.guards, ...this.people]) {
        if (g.prone || (g instanceof Guard && g.hp <= 0)) continue
        if (dist(p, g) > (hit?.distance ?? 94) + 1) continue
        const h = actorHit(o, v, g.eye, g.duck)
        if (h.h && (!hit || h.h.distance < hit.distance)) {
          hit = h.h
          head = h.head
          actor = g instanceof Guard ? g : undefined
          civil = actor ? undefined : g
        }
      }
    }
    this.noise(p, true)
    this.emit({
      sound: gun.sound,
      weapon: slot,
      from: muzzle,
      hit: hit || undefined,
      target,
    })
    if (actor) {
      if (!this.standDown) this.alarm(actor, true)
      actor.hp = Math.max(0, actor.hp - gun.power * (head ? 2.45 : 1))
      const lower = hit!.y < actor.eye.y - 0.8
      const impulse =
        (gun.power / 44) *
        (head ? 1.32 : lower ? 0.76 : 1) *
        (actor.merc ? 0.84 : 1)
      // The moment about the vertical axis changes sign on opposite shoulders.
      const torque = (hit!.z - actor.z) * v.x - (hit!.x - actor.x) * v.z
      actor.impact = {
        x: v.x,
        z: v.z,
        torque: clamp(torque * 4, -1, 1),
        head,
        lower,
      }
      actor.flinch = Math.min(0.34, 0.23 * impulse + actor.flinch * 0.31)
      actor.cool = Math.max(actor.cool, 0.129)
      if (!actor.hp) {
        actor.mode = 'down'
        actor.route = []
        actor.moving = false
        actor.seen = false
      }
    }
    if (target >= 0) this.targetFlash[target] = 0.28
    if (actor || target >= 0) {
      this.hits++
      this.kill = !!actor && !actor.hp
      this.result =
        target >= 0 ? 'plate' : this.kill ? 'kill' : head ? 'critical' : 'hit'
      this.confirm = feedbackTime
      this.emit({ sound: 'mark', result: this.result, weapon: slot })
    }
    if (civil) frighten(this, civil, p, true)
    this.flash = gun.handling.flash
    this.recoil.fire(gun, this.ads, this.heat)
    this.heat = Math.min(9, this.heat + gun.accuracy.heat)
  }
  private walk(a: Person, dt: number, speed: number, face = true) {
    a.moving = false
    while (a.route.length && dist(a, a.route[0]) < 0.075) a.route.shift()
    if (!a.route.length) return
    const goal = a.route[0],
      step = Math.min(speed * dt, dist(a, goal)),
      angle = facing(a, goal)
    const old = coords(a)
    if (face) a.yaw += turn(angle - a.yaw) * Math.min(1, dt * 10)
    a.x -= Math.sin(angle) * step
    a.z -= Math.cos(angle) * step
    this.p.slide(a, floor(old.x, old.z), 1.77, 0.303)
    const d = dist(old, a)
    a.walk += d * 5.1
    a.moving = d > 0.0001
    if (!a.moving) a.route = []
  }
  private patrol(a: Person, dt: number) {
    const goal = a.patrol[a.cursor % a.patrol.length]
    if (!a.route.length && a.timer <= 0) {
      if (dist(a, goal) < 0.61) {
        a.cursor++
        a.timer = 1.42
      } else {
        a.route = this.nav.path(a, goal)
        a.timer = 1.5
      }
    }
    this.walk(a, dt, 1.12)
  }
  private moveResident = this.walk.bind(this)
  private enemyShot(g: Guard) {
    const { p } = this,
      o = g.eye
    if (!p.visible(o, p)) return
    const spread = g.merc ? 0.048 : 0.072
    const targetY = p.y - (p.crouch ? 0.18 : 0.29)
    const v = direction(
      facing(g, p) + random() * spread,
      Math.atan2(targetY - o.y, dist(p, g)) + random() * spread,
    )
    const aim = actorHit(o, v, p, p.crouch),
      wall = p.cast(o, v, 55)
    let hit = wall
    if (aim.h && (!wall || wall.distance > aim.h.distance)) {
      p.hp = Math.max(0, p.hp - (g.merc ? 7 : 13))
      this.hurt = 0.48
      hit = aim.h
      this.emit({ sound: 'hurt' })
    }
    g.flash = 0.083
    g.rounds--
    g.burst++
    g.cool = g.merc ? (g.burst % 4 ? 0.137 : 0.84) : 0.92
    if (!g.rounds) {
      g.loading = g.merc ? 1.96 : 2.5
      g.plan = 0
      this.emit({ sound: 'load', at: coords(g) })
    }
    this.noise(g, false)
    const start = offset(o, v, 0.53)
    start.y -= 0.22
    this.emit({
      sound: g.merc ? 'rifle' : 'pistol',
      at: coords(g),
      from: start,
      hit: hit || undefined,
    })
  }
  private position(g: Guard, d: number) {
    const { p } = this
    let goal = g.last,
      mode: Mode = 'search'
    // Evaluate the protected side of nearby barriers at crouching eye height.
    if (g.loading || (g.seen && g.burst >= 3 && (!g.merc || g.burst >= 6))) {
      const options = covers
        .map(([x, z]) => ({ x, z: z + Math.sign(z - p.z) * 1.12 }))
        .filter(
          (q) =>
            dist(q, g) < 13 &&
            p.clear(q.x, q.z) &&
            !p.visible(p, { ...q, y: 1.08 }) &&
            !this.guards.some((a) => a !== g && a.hp && dist(a, q) < 1.25),
        )
        .sort((a, b) => dist(g, a) - dist(g, b))
      if (options.length) {
        g.mode = 'cover'
        g.route = this.nav.path(g, options[0])
        g.burst = 0
        g.plan = 2.4
        return
      }
    }
    if (g.seen) {
      mode = 'engage'
      if (d < (g.merc ? 8 : 14)) {
        const a = facing(g, p) + (Math.random() > 0.5 ? 1 : -1) * 1.57
        goal = offset(g.eye, direction(a, 0), 2.85)
        if (!restricted(goal) || !p.clear(goal.x, goal.z)) goal = g
        else mode = 'flank'
      }
    }
    if (!restricted(goal))
      goal = { x: clamp(goal.x, 18.4, 48), z: clamp(goal.z, -43, -10) }
    g.mode = mode
    g.route = dist(goal, g) > 0.7 ? this.nav.path(g, goal) : []
    g.plan = 1.3 + Math.random() * 0.55
  }
  private guard(g: Guard, dt: number) {
    g.activity = 'idle'
    g.flinch = Math.max(0, g.flinch - dt)
    if (!g.hp) {
      g.fall = Math.min(1, g.fall + dt * 2)
      g.flash = 0
      return
    }
    if (this.standDown) {
      // A contractor pass keeps the perimeter staffed. After the broadcast the
      // survivors withdraw to the gate. The insurer freezes the site in place.
      g.timer -= dt
      if (this.resolution === 1) this.patrol(g, dt)
      if (this.resolution === 2) {
        const post = { x: 32 + (g.id - 10), z: -9.5 }
        if (!g.route.length && dist(g, post) > 0.75 && g.timer <= 0) {
          g.route = this.nav.path(g, post)
          g.timer = 3
        }
        this.walk(g, dt, 1.56)
        if (!g.moving) g.yaw = Math.PI
      }
      return
    }
    const { p } = this,
      d = dist(p, g)
    g.cool = Math.max(0, g.cool - dt)
    g.flash = Math.max(0, g.flash - dt)
    if (g.loading) {
      g.loading = Math.max(0, g.loading - dt)
      if (!g.loading) g.rounds = g.merc ? 18 : 8
    }
    g.timer -= dt
    g.plan -= dt
    g.scan -= dt
    g.aware = Math.max(0, g.aware - dt)
    if (g.scan <= 0) {
      const period = g.aware ? 0.105 : 0.185
      g.scan = period
      const canSee =
        d < (g.aware ? 32 : p.crouch ? 12 : 22) &&
        ((restricted(p) && !this.pass) || (g.enraged && g.aware > 0)) &&
        (d < 2.8 ||
          Math.abs(turn(facing(g, p) - g.yaw)) < (g.aware ? 1.8 : 1.03)) &&
        p.visible(g.eye, p)
      g.noticed = clamp(
        g.noticed +
          (canSee
            ? period * (p.crouch ? 0.84 : g.merc ? 2.7 : 1.72)
            : -period * 1.6),
        0,
        1,
      )
      g.seen = !!canSee && (g.noticed >= 1 || g.aware > 0)
      if (g.seen) this.alarm(g)
    }
    if (
      !g.aware &&
      g.id === 10 &&
      this.pass &&
      d < 8 &&
      p.z > -8.2 &&
      p.visible(g.eye, p)
    ) {
      const post = { x: 35.86, z: -9.24 }
      if (dist(g, post) > 0.48) {
        if (!g.route.length || dist(g.route[g.route.length - 1], post) > 0.5)
          g.route = this.nav.path(g, post)
        this.walk(g, dt, 1.52)
      } else {
        g.route = []
        g.moving = false
        g.activity = 'check'
        g.yaw += turn(facing(g, p) - g.yaw) * Math.min(1, dt * 7)
      }
      return
    }
    if (!g.aware) {
      g.duck = false
      g.enraged = false
      if (g.mode !== 'patrol') {
        g.route = []
        g.mode = 'patrol'
        g.timer = 0
      }
      this.patrol(g, dt)
      return
    }
    if (g.plan <= 0) this.position(g, d)
    g.duck = g.mode === 'cover' && !g.route.length && g.plan > 0.55
    if (!g.duck) this.walk(g, dt, g.merc ? 3.1 : 2.34, !g.seen)
    if (g.seen || !g.moving)
      g.yaw += turn(facing(g, g.last) - g.yaw) * Math.min(1, dt * 12)
    if (
      g.seen &&
      !g.cool &&
      !g.loading &&
      !g.duck &&
      Math.abs(turn(facing(g, p) - g.yaw)) < 0.32
    )
      this.enemyShot(g)
  }
  tick(dt: number) {
    this.time += dt
    const { p } = this
    p.tick(dt, this.aim)
    if (p.onGround && p.pace - this.foot > 0.87) {
      this.foot = p.pace
      this.emit({ sound: 'step' })
    }
    const down = (v: number) => Math.max(0, v - dt)
    // Keep fractional time at automatic-fire boundaries rather than rounding
    // every cycle up to a simulation frame.
    const overrun =
      this.cool > 0 && this.held && this.gun.automatic
        ? Math.min(this.gun.delay * 0.5, Math.max(0, dt - this.cool))
        : 0
    this.cool = down(this.cool)
    this.shotAge += dt
    this.swap = down(this.swap)
    this.flash = down(this.flash)
    this.alert = down(this.alert)
    this.confirm = down(this.confirm)
    this.hurt = down(this.hurt)
    this.recoil.tick(dt)
    this.heat = Math.max(0, this.heat - this.gun.accuracy.cooling * dt)
    // Exact critically damped spring. Reversals keep their current velocity.
    const goal = +(this.aim && !this.reload && !this.swap)
    const rate = this.gun.handling.adsRate,
      offset = this.ads - goal
    const dv = this.adsSpeed + offset * rate,
      decay = Math.exp(-rate * dt)
    this.ads = clamp(goal + (offset + dv * dt) * decay, 0, 1)
    this.adsSpeed = (this.adsSpeed - dv * rate * dt) * decay
    if (
      Math.abs(this.ads - goal) < 0.00001 &&
      Math.abs(this.adsSpeed) < 0.0004
    ) {
      this.ads = goal
      this.adsSpeed = 0
    }
    if (this.reload) {
      const prev = this.reload
      this.reload = down(this.reload)
      for (const sound of ['release', 'seat', 'rack'] as const) {
        const at = this.gun.reload * (1 - this.gun.magazine[sound])
        if (prev > at && this.reload <= at)
          this.emit({ sound, weapon: this.slot })
      }
      if (!this.reload) {
        const i = this.slot,
          n = Math.min(this.gun.mag - this.ammo[i], this.reserve[i])
        this.ammo[i] += n
        if (!this.range) this.reserve[i] -= n
      }
    }
    this.trigger = down(this.trigger)
    if (this.trigger || (this.held && this.gun.automatic)) this.fire(overrun)
    if (this.range) {
      this.targetFlash = this.targetFlash.map(down)
      return
    }
    for (const a of this.people)
      if (dist(a, p) < 35 || a.fear || a.returning)
        routine(this, a, dt, this.moveResident)
    for (const g of this.guards)
      if (dist(g, p) < 43 || g.aware || g.mode === 'down') this.guard(g, dt)
    for (const a of [...this.people, ...this.guards]) {
      if (
        a.prone ||
        (a instanceof Guard && !a.hp) ||
        Math.abs(floor(a.x, a.z) - p.feet) > 1.65
      )
        continue
      const d = dist(p, a)
      if (d < 0.48 && d > 0.001) {
        const t = 0.48 / d - 1,
          old = coords(p)
        p.x += (p.x - a.x) * t
        p.z += (p.z - a.z) * t
        p.slide(p, p.feet, p.crouch ? 1.18 : 1.76)
        if (Math.abs(floor(p.x, p.z) - p.feet) > 0.236) Object.assign(p, old)
      }
    }
  }
}
