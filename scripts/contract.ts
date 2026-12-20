import { strict as ok } from 'node:assert'
import { Game } from '../src/game/game'
import type { Id } from '../src/game/places'
import { Player } from '../src/simulation/player'
const p = new Player(),
  g = new Game(p)
function talk(id: Id, ...answers: number[]) {
  g.q.interact(id)
  for (const n of answers) {
    ok(g.q.dialog?.choices[n])
    g.q.choose(n)
  }
  g.q.close()
  g.tick(0.1)
}
for (const i of [1, 2, 3]) {
  g.restart()
  talk('lika', 1)
  if (i === 1) {
    talk('mori', 1)
    talk('manifest')
    talk('gate', 0)
    ok(g.b.pass)
  } else {
    talk('rook', 1)
    talk('log')
    talk('medic', 0)
    if (i === 3) {
      talk('nika', 0)
      talk('manifest')
    }
  }
  ok(g.q.signed)
  talk('core', 0)
  ok(g.q.s.core)
  talk('lika', 0, 0)
  ok(g.q.s.decoded)
  if (i === 1) talk('mori', 0)
  if (i === 2) {
    talk('rook', 0)
    talk('nika', 0)
  }
  if (i === 3) {
    talk('nika', 0)
    talk('escrow', 0)
  }
  ok.equal(g.q.s.ending, i)
  ok(g.q.s.money > 0)
  g.b.slot = 1
  g.b.ammo[1] = 7
  p.hp = 42
  g.b.guards[0].hp = 0
  ok(g.save())
  const state = g.saved
  g.q.s.ending = 0
  ok(g.load())
  ok.equal(g.q.s.ending, i)
  ok.equal(g.b.slot, 1)
  ok.equal(g.b.ammo[1], 7)
  ok.equal(g.b.deaths, 1)
  ok.equal(p.hp, 42)
  ok(g.training())
  ok(!g.save())
  ok(g.training())
  ok.equal(g.saved, state)
  ok.equal(p.hp, 42)
  console.log(i, g.q.s.money, g.q.s.report)
}
