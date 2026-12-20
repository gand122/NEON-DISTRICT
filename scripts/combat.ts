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
