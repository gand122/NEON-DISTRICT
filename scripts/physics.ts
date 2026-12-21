import { Player } from '../src/simulation/player'
import { Nav } from '../src/simulation/nav'
import assert from 'node:assert/strict'
const p = new Player()
p.block(0, 0, 10, 1, 0, 4)
p.block(-3, 6, 2, 1, 0.4, 4, 'steel')
p.block(3, 5, 4, 1, 0, 4, 'steel', 1.45)
for (const fps of [20, 30, 60, 144]) {
  p.place(0, 8)
  p.keys.add('KeyW')
  p.jump = true
  let max = 0
  for (let j = 0; j < fps * 3; j++) {
    p.tick(1 / fps)
    max = Math.max(max, p.feet)
  }
  assert.ok(max > 0.78 && max < 0.85 && p.feet === 0)
  assert.ok(Math.abs(p.z - 0.79) < 0.01)
  p.place(3, 7)
  p.keys.add('KeyW')
  p.tick(1)
  assert.ok(p.z > 5.7)
  p.keys.add('ControlLeft')
  p.tick(0.5)
  p.keys.clear()
  p.tick(0.1)
  assert.ok(p.crouch)
  p.keys.add('KeyW')
  p.tick(0.8)
  assert.ok(!p.crouch && p.z < 3)
}
p.place(-40, 24, Math.PI)
p.keys.add('KeyW')
p.tick(1.3)
assert.ok(Math.abs(p.feet - 0.626) < 0.01)
const a = { x: 0, z: 3, y: 1 },
  b = { x: 0, z: -3, y: 1 }
assert.ok(!p.visible(a, b))
assert.ok(p.visible(a, { ...b, z: 1 }))
assert.ok(new Nav(p).path(a, b).length > 20)
console.log('PASS movement, stairs, low clearance, jump, LOS, navigation')
