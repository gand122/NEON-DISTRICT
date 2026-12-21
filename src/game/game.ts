import {
  discover,
  emptyExploration,
  inspection,
  investigate,
  syncShutter,
  type Exploration,
} from './exploration'
import { Battle, type Cue } from './combat'
import { Contract, initial } from './contract'
import { spots, ids, type Id } from './places'
import {
  dist,
  facing,
  floor,
  level,
  turn,
  restricted,
  type Point,
  type V3,
} from '../simulation/space'
import { Player } from '../simulation/player'

const storageKey = 'minami.shift.2'
const snapshot = (b: Battle, quest: Contract, explored: Exploration) => {
  const { x, z, yaw, pitch, hp, feet } = b.p
  return JSON.stringify({
    v: 2,
    player: { x, z, yaw, pitch, hp, feet },
    explored,
    quest: quest.s,
    tracked: quest.tracked,
    ammo: b.ammo,
    reserve: b.reserve,
    slot: b.slot,
    pass: b.pass,
    rage: b.rage,
    guards: b.guards.map(({ x, z, yaw, hp, rounds, cursor, impact }) => ({
      x,
      z,
      yaw,
      hp,
      rounds,
      cursor,
      impact: hp ? undefined : impact,
    })),
    people: b.people.map(
      ({
        x,
        z,
        yaw,
        fear,
        cursor,
        returning,
        recovery,
        fallYaw,
        threat,
        fled,
      }) => ({
        x,
        z,
        yaw,
        fear,
        returning,
        recovery,
        fallYaw,
        threat,
        fled,
        cursor,
      }),
    ),
  })
}
export class Game {
  b: Battle
  explored = emptyExploration()
  get inspect() {
    return inspection(this)
  }
  q: Contract
  send: (cue: Cue) => void = () => {}
  notice = ''
  until = 0
  pending = false
  private suspended = ''
  private checkpoint = ''
  constructor(
    public p: Player,
    public storage?: Storage,
  ) {
    this.b = new Battle(p)
    this.q = new Contract(this.b)
    this.bind()
  }
  private bind() {
    syncShutter(this)
    this.b.emit = (c) => this.send(c)
    this.q.onChange = () => {
      this.pending = true
      if (this.q.s.ending && this.safe) this.save(true)
    }
  }
  message(s: string) {
    this.notice = s
    this.until = this.b.time + 3
  }
  get nearby() {
    const { p, b } = this
    if (b.range || b.danger || !p.hp) return
    let best = 3,
      id: Id | undefined
    for (const key of ids) {
      const q = spots[key],
        d = dist(q, p)
      if (q.npc >= 0 && (b.people[q.npc].fear || b.people[q.npc].returning))
        continue
      const diff = Math.abs(turn(facing(p, q) - p.yaw))
      if (diff > 1.16 && d > 1.17) continue
      const value = d + 0.37 * diff
      if (value >= best) continue
      if (this.inReach(key, p)) {
        id = key
        best = value
      }
    }
    return id
  }
  use() {
    const key = this.inspect
    if (key && !this.q.dialog) {
      this.b.relax()
      investigate(this, key)
      return true
    }
    const id = this.nearby
    if (!id || this.q.dialog) return false
    this.b.relax()
    this.q.interact(id)
    return true
  }
  get safe() {
    const p = this.p
    return (
      !this.b.range &&
      !this.b.danger &&
      p.hp > 0 &&
      p.onGround &&
      Math.abs(p.feet - level(p.x, p.z, p.feet)) < 0.01 &&
      (!restricted(p) || this.b.pass || this.b.standDown) &&
      p.clear(p.x, p.z, 1.76, p.feet, 0.285)
    )
  }
  get saved() {
    try {
      return this.checkpoint || this.storage?.getItem(storageKey) || ''
    } catch {
      return this.checkpoint
    }
  }
  save(auto = false) {
    if (!this.safe) {
      if (!auto) this.message('Нужна безопасная точка на земле')
      return false
    }
    this.checkpoint = snapshot(this.b, this.q, this.explored)
    this.pending = false
    if (this.storage)
      try {
        this.storage.setItem(storageKey, this.checkpoint)
        this.message(auto ? 'Контрольная точка' : 'Игра сохранена')
        return true
      } catch {}
    this.message('Сохранено в памяти до закрытия страницы')
    return true
  }
  private restore(data: string) {
    try {
      const v = JSON.parse(data),
        p = this.p,
        { x, z, yaw, pitch, hp } = v.player
      if (
        v.v !== 2 ||
        ![x, z, yaw, pitch, hp, ...v.ammo, ...v.reserve].every(
          Number.isFinite,
        ) ||
        hp <= 0 ||
        hp > 100 ||
        ![0, 1].includes(v.slot) ||
        !v.quest
      )
        return false
      const b = new Battle(p),
        q = new Contract(b)
      q.s = { ...initial(), ...v.quest }
      q.tracked = v.tracked
      Object.assign(b, {
        slot: v.slot,
        ammo: v.ammo,
        reserve: v.reserve,
        pass: !!v.pass,
        rage: !!v.rage,
      })
      b.guards.forEach((g, i) => {
        Object.assign(g, v.guards[i])
        if (!g.hp) {
          g.mode = 'down'
          g.fall = 1
        } else if (!g.rounds) g.loading = 1
      })
      b.resolve(q.s.ending)
      b.people.forEach((a, i) => {
        Object.assign(a, v.people[i])
        if (
          !p.clear(a.x, a.z) ||
          (!v.explored &&
            floor(a.x, a.z) !== floor(a.patrol[0].x, a.patrol[0].z))
        )
          Object.assign(a, a.patrol[0])
        // Routes are not persisted. Replan flight after loading a snapshot.
        a.fled = false
        if (!v.explored && a.id < 6 && a.fear) a.returning = true
      })
      this.explored = { ...emptyExploration(), ...v.explored }
      syncShutter(this)
      const feet = level(x, z, v.player.feet ?? 0)
      if (
        Math.abs(x) < 56 &&
        z > -46 &&
        z < 42.61 &&
        p.clear(x, z, 1.76, feet, 0.284) &&
        (!restricted({ x, z }) || b.standDown || b.pass)
      )
        p.place(x, z, yaw, pitch, feet)
      else p.place(-0.18, 40.4, 0.006, 0.12)
      p.hp = hp
      this.b = b
      this.q = q
      this.bind()
      this.pending = false
      return true
    } catch {
      return false
    }
  }
  load() {
    const ok = !!this.saved && this.restore(this.saved)
    if (ok) this.message('Контрольная точка загружена')
    return ok
  }
  restart() {
    this.explored = emptyExploration()
    this.p.place(-0.18, 40.4, 0.006, 0.12)
    this.p.hp = 100
    this.b = new Battle(this.p)
    this.q = new Contract(this.b)
    this.bind()
    this.save()
  }
  training() {
    if (this.b.range) {
      const ok = this.restore(this.suspended)
      if (ok) this.message('Возвращение в район')
      return ok
    }
    if (!this.safe) {
      this.message('В тир можно войти из безопасной точки')
      return false
    }
    this.suspended = snapshot(this.b, this.q, this.explored)
    this.p.place(78, 6)
    this.p.hp = 100
    this.b = new Battle(this.p)
    this.b.range = true
    this.q = new Contract(this.b)
    this.bind()
    this.message('Тир   /   выход через меню паузы')
    return true
  }
  tick(dt: number) {
    if (!this.p.hp || this.q.dialog) return
    const steps = Math.ceil(dt * 60)
    for (let i = 0; i < steps && this.p.hp; i++) this.b.tick(dt / steps)
    discover(this)
    if (this.pending && this.safe) {
      const current = this.notice,
        until = this.until
      this.save(true)
      if (until > this.b.time) {
        this.notice = current
        this.until = until
      }
    }
  }
  inReach(id: Id, from: V3) {
    const q = spots[id]
    if (dist(from, q) > 2.8) return false
    const y =
      floor(q.x, q.z) +
      (q.npc >= 0
        ? 1.56
        : ['core', 'supply', 'cache'].includes(id)
          ? 0.79
          : 1.63)
    return this.p.visible(from, { x: q.x, z: q.z, y })
  }
  safeRoute(id: Id) {
    return !this.b.pass && !restricted(this.p) && !restricted(spots[id])
  }
  route(id = this.q.goal?.[0], start: Point = this.p): Point[] {
    if (!id || this.b.range) return []
    const dest = spots[id]
    // Arrive beside the actual object, on a side from which E works.
    return this.b.nav.path(
      start,
      dest,
      true,
      this.safeRoute(id),
      (q) =>
        dist(q, dest) <= 1.85 &&
        this.inReach(id, { ...q, y: floor(q.x, q.z) + 1.6 }),
    )
  }
}
