import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  args: [
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--no-sandbox',
  ],
})
try {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 800, height: 450 },
  })
  const errors = []
  page.on('console', (m) => {
    if (m.type() !== 'debug') console.log(m.text().slice(0, 440))
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (m) => errors.push(String(m)))
  await page.goto(pathToFileURL('NEON-DISTRICT.html').href + '?test')
  await page.waitForFunction(() => window.engine, undefined, { timeout: 85000 })
  const results = await page.evaluate(() => {
    const g = game,
      p = g.p,
      d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
    const check = (v, name) => {
      if (!v)
        throw Error(
          name +
            ' / ' +
            JSON.stringify([p.x, p.z, p.y, p.hp, g.nearby, g.b.danger]),
        )
    }
    const costs = [],
      active = []
    let last = { x: p.x, z: p.z }
    const tick = (t) => {
      g.tick(t)
      if (d(last, p) < 0.9) return
      const c = engine.camera,
        w = engine.world
      c.position.set(p.x, p.y, p.z)
      const start = performance.now()
      w.lod(c, engine.settings.lod)
      costs.push(performance.now() - start)
      active.push(w.sectors.filter((s) => s.mesh).length)
      last = { x: p.x, z: p.z }
    }
    const face = (q) => {
      p.yaw = Math.atan2(p.x - q.x, p.z - q.z)
      p.pitch = 0
    }
    const travel = (to, low = false) => {
      const dest = typeof to === 'string' ? spots[to] : to
      const path = g.b.nav.path(p, dest, low)
      check(path.length || d(dest, p) < 1.6, 'path to ' + JSON.stringify(to))
      p.keys.add('KeyW')
      if (low) p.keys.add('ControlLeft')
      for (const n of path) {
        if (typeof to === 'string' && d(dest, p) < 1.75) {
          face(dest)
          if (g.nearby === to) break
        }
        let steps = 0
        while (d(n, p) > 0.086) {
          check(
            steps++ < 240,
            'stuck to ' + JSON.stringify(to) + ' via ' + JSON.stringify(n),
          )
          face(n)
          tick(1 / 40)
        }
      }
      p.keys.clear()
      face(dest)
      tick(0.22)
    }
    const talk = (id, ...choices) => {
      travel(id)
      console.log(id, p.x.toFixed(1), p.z.toFixed(1), g.nearby)
      check(g.nearby === id && g.use(), 'cannot interact ' + id)
      for (const i of choices) {
        check(g.q.dialog?.choices[i], 'choice ' + id + ' / ' + i)
        g.q.choose(i)
      }
      if (g.q.dialog) g.q.close()
      tick(0.1)
    }
    const routes = []
    let seed = 341
    Math.random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    function assault() {
      const b = g.b
      b.select(1)
      b.aim = true
      g.tick(0.4)
      for (let i = 0; i < 1800 && p.hp && b.deaths < 5; i++) {
        const alive = b.guards.filter((g) => g.hp)
        const target = alive
          .filter((a) => p.visible(p, a.eye))
          .sort((a, b) => d(a, p) - d(b, p))[0]
        p.keys.clear()
        if (target) {
          face(target)
          p.yaw -= b.side
          p.pitch = Math.atan2(target.eye.y - p.y, d(target, p)) - b.kick
          if (!b.reload && !b.cool) b.press()
        } else {
          const next = alive.sort((a, b) => d(a, p) - d(b, p))[0]
          const dest = b.nav.path(p, next)[0]
          if (dest) {
            face(dest)
            p.keys.add('KeyW')
          }
        }
        if (!b.ammo[1] || (!target && b.ammo[1] < 12)) b.load()
        g.tick(0.04)
        b.held = false
      }
      check(b.deaths === 5 && p.hp > 0, 'assault')
      b.relax()
      g.tick(7)
    }
    console.log(
      'Actors in collisions',
      JSON.stringify(
        [...g.b.people, ...g.b.guards]
          .filter((a) => !p.clear(a.x, a.z, 1.76, undefined, 0.24))
          .map((a) => a.id),
      ),
    )
    for (const n of [1, 2, 3, 4]) {
      g.restart()
      const begin = p.pace
      talk('bar', 1)
      talk('lika', 0, 1)
      if (n === 4) {
        talk('mori', 0)
        talk('manifest')
        travel({ x: 34, z: -6 })
        assault()
      }
      if (n === 1) {
        talk('mori', 1)
        talk('manifest')
        talk('gate', 0)
        check(g.b.pass, 'pass')
        talk('sensor')
      }
      if (n === 2) {
        talk('rook', 1)
        talk('log')
        talk('medic', 0)
        talk('gate', 0)
        check(g.b.pass, 'sanitary')
        talk('sensor')
      }
      if (n === 3) {
        talk('nika', 0)
        talk('mori', 0)
        talk('manifest')
        talk('supply')
        travel({ x: 53.5, z: -5 })
        travel({ x: 53.5, z: -10 }, true)
        travel({ x: 53.5, z: -40 })
      }
      talk('core', 0)
      check(g.q.s.core, 'core')
      if (n === 3) {
        check(!g.b.danger && g.q.s.approach === 'Без тревоги', 'stealth')
        travel({ x: 53.5, z: -40 })
        travel({ x: 53.5, z: -10 })
        travel({ x: 53.5, z: -5 }, true)
      }
      talk('lika', 0, 0)
      check(g.q.s.decoded, 'decode')
      if (n === 1 || n === 4) talk('mori', 0)
      if (n === 2) {
        talk('rook', 0)
        talk('nika', 0)
      }
      if (n === 3) {
        talk('nika', 0)
        talk('escrow', 0)
      }
      const ending = n === 4 ? 1 : n
      check(g.q.s.ending === ending, 'ending ' + n)
      const money = g.q.s.money
      check(
        g.load() && g.q.s.ending === ending && g.q.s.money === money,
        'restore ' + n,
      )
      if (n === 4)
        check(g.b.deaths === 5 && money === 875, 'armed consequences')
      else check(p.hp === 100 && !g.b.deaths, 'peaceful')
      routes.push([n, money, Math.round(p.pace - begin), g.q.s.approach])
    }
    costs.sort((a, b) => a - b)
    console.log(
      'LOD / CPU only',
      JSON.stringify({
        samples: costs.length,
        p95: costs[Math.floor(costs.length * 0.95)],
        max: costs.at(-1),
        sectors: engine.world.sectors.length,
        minResident: Math.min(...active),
        maxResident: Math.max(...active),
      }),
    )
    return routes
  })
  console.log(results)
  assert.equal(results.length, 4)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
