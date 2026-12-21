import { strict as ok } from 'node:assert'
import { Player } from '../src/simulation/player'
import { Battle, Guard } from '../src/game/combat'
import { facing } from '../src/simulation/space'
const p = new Player(),
  b = new Battle(p)
const sim = (t: number) => {
  for (let i = 0; i < Math.round(60 * t); i++) b.tick(1 / 60)
}
b.people = []
p.place(78, 6)
b.range = true
b.press()
sim(0.6)
ok.equal(b.hits, 1)
ok.equal(b.ammo[0], 14)
b.load()
sim(2)
ok.equal(b.ammo[0], 15)
b.select(1)
sim(0.4)
b.press()
sim(1)
b.relax()
ok(b.heat > 5 && b.ammo[1] < 22)
b.range = false
b.load()
sim(2)
ok.equal(b.ammo[1], 30)
ok(b.reserve[1] < 150)
const g = new Guard(10, false, [
  { x: 32, z: -22 },
  { x: 32, z: -20 },
])
b.guards = [g]
p.place(32, -12)
p.block(32, -16, 28, 1)
let shots = 0
b.emit = (c) => {
  if (c.at && c.sound === 'pistol') shots++
}
sim(2)
ok(!g.aware)
b.press()
b.relax()
sim(2)
ok(g.aware > 0)
ok(!shots)
ok(g.hp === 96 && p.hp === 100)
p.place(32, -18)
g.yaw = facing(g, p)
sim(1.7)
ok(shots > 0)
for (let i = 0; i < 10 && g.hp; i++) {
  p.yaw = facing(p, g)
  b.press()
  sim(0.12)
  b.relax()
}
ok(!g.hp)
const prev = shots
sim(5)
ok.equal(prev, shots)
console.log(
  'Pistol, automatic fire, reload, wall obstruction, detection, hearing, enemy fire and death OK',
)

// An identical input timeline must not lose rounds at frame boundaries.
const cadence = (slot: number, hz: number, ads: boolean) => {
  const player = new Player()
  player.place(78, 6)
  const battle = new Battle(player)
  battle.range = true
  battle.slot = slot
  battle.aim = ads
  for (let i = 0; i < hz; i++) battle.tick(1 / hz)
  ok.equal(battle.ads, +ads)
  battle.press()
  let first = 0,
    peak = 0
  for (let i = 0; i < hz; i++) {
    battle.tick(1 / hz)
    if (i < hz * 0.08) first = Math.max(first, battle.kick)
    peak = Math.max(peak, battle.kick)
  }
  battle.relax()
  for (let i = 0; i < 2 * hz; i++) battle.tick(1 / hz)
  ok(battle.kick < 0.00001 && Math.abs(battle.side) < 0.00001)
  ok.equal(battle.shots, battle.gun.mag - battle.ammo[slot])
  ok.equal(battle.ads, 0)
  return { first, peak, shots: battle.shots }
}
for (const hz of [30, 60, 120, 144]) {
  const single = cadence(0, hz, false),
    burst = cadence(1, hz, false)
  ok.equal(single.shots, 1)
  ok.equal(burst.shots, 11)
  ok(single.first > burst.first && single.peak < 0.023)
  ok(burst.peak > burst.first * 3 && burst.peak < 0.074)
  ok(cadence(0, hz, true).peak < single.peak * 0.6)
  ok(cadence(1, hz, true).first < burst.first * 0.72)
  if (hz === 120)
    console.log(
      'Peak degrees at 120 Hz',
      [single.first, burst.first, burst.peak].map((v) =>
        ((v * 180) / Math.PI).toFixed(2),
      ),
    )
}
const impact = (
  slot: number,
  x: number,
  z: number,
  yaw: number,
  drop = 0.32,
  armored = false,
) => {
  const player = new Player()
  player.place(x, z, yaw, Math.atan2(-drop, 4))
  const battle = new Battle(player)
  const guard = new Guard(10, armored, [
    { x: 0, z: 0 },
    { x: 0, z: 2 },
  ])
  battle.guards = [guard]
  battle.people = []
  battle.slot = slot
  battle.press()
  ok.equal(battle.hits, 1)
  ok(battle.confirm > 0)
  return { ...guard.impact, strength: guard.flinch, result: battle.result }
}
const left = impact(0, -0.139, 4, 0),
  right = impact(0, 0.139, 4, 0)
ok(left.torque < -0.4 && right.torque > 0.4 && right.z < -0.98)
ok(impact(0, 4, 0, Math.PI / 2).x < -0.98)
ok(impact(0, 0, -4, Math.PI).z > 0.98)
ok(left.strength > impact(1, 0, 4, 0).strength)
ok(left.strength > impact(0, 0, 4, 0, 0.32, true).strength)
const low = impact(0, 0, 4, 0, 1.11),
  head = impact(0, 0, 4, 0, 0)
ok(low.lower && low.strength < left.strength)
ok(head.head && head.strength > left.strength)
ok.equal(head.result, 'kill')
ok.equal(impact(1, 0, 4, 0, 0).result, 'critical')
ok.equal(right.result, 'hit')
console.log(
  'Recoil, return, ADS, automatic cadence, impact strength, direction and feedback OK',
)

// Empty clicks cannot emit another live shot. Interrupting a reload must not
// transfer rounds or leave queued mechanism sounds on the new weapon.
const cycle = new Battle(new Player())
cycle.range = true
cycle.slot = 1
cycle.p.place(78, 6)
cycle.aim = true
cycle.ammo[1] = 2
cycle.reserve[1] = 0
const sounds: string[] = []
cycle.emit = ({ sound }) => sounds.push(sound)
cycle.press()
for (let i = 0; i < 60; i++) cycle.tick(1 / 60)
ok.deepEqual(
  sounds.filter((s) => s === 'dry' || s === 'rifle'),
  ['rifle', 'rifle', 'dry'],
)
ok.equal(cycle.shots, 2)
ok.equal(cycle.ammo[1], 0)
cycle.reserve[1] = 12
cycle.load()
cycle.tick(0.14)
cycle.select(0)
for (let i = 0; i < 120; i++) cycle.tick(1 / 60)
ok.equal(cycle.ammo[1], 0)
ok.equal(cycle.reserve[1], 12)
ok(!sounds.some((name) => ['release', 'seat', 'rack'].includes(name)))
ok.equal(cycle.ads, 1)
cycle.press()
ok.equal(cycle.shots, 3)
cycle.relax()
cycle.press()
cycle.relax()
for (let i = 0; i < 60; i++) cycle.tick(1 / 60)
ok.equal(cycle.shots, 3, 'menu clears a buffered trigger')
console.log('Empty automatic, interrupted reload and cancelled follow-up OK')
