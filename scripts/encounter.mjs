import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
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
    viewport: { width: 720, height: 405 },
  })
  page.on('console', (m) => {
    if (m.type() !== 'debug') console.log(m.text().slice(0, 440))
  })
  page.on('pageerror', console.error)
  await page.goto(pathToFileURL('NEON-DISTRICT.html').href + '?test')
  await page.waitForFunction(() => window.engine, undefined, { timeout: 85000 })
  await page.evaluate(() => {
    let seed = 707
    Math.random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const { p } = game
    const input = (key, duration) => {
      p.keys.add(key)
      game.tick(duration)
      p.keys.clear()
    }
    const check = (v, label) => {
      if (!v)
        throw Error(
          label +
            ' ' +
            JSON.stringify([p.x, p.z, p.hp, game.b.hits, game.b.deaths]),
        )
    }
    const aim = (guard) => {
      const eye = guard.eye
      p.yaw = Math.atan2(p.x - guard.x, p.z - guard.z) - game.b.side
      p.pitch =
        Math.atan2(eye.y - p.y, Math.hypot(p.x - eye.x, p.z - eye.z)) -
        game.b.kick
    }
    game.restart()
    p.place(-42.5, 32.4, 1.58)
    game.b.press()
    game.b.relax()
    game.tick(0.3)
    check(game.b.people[0].fear > 0 && !game.nearby, 'scared')
    game.tick(6.5)
    check(game.nearby === 'lika', 'calm')
    game.restart()
    p.place(34, -5.7)
    game.save()
    input('KeyW', 1.8)
    const modes = new Set()
    let shots = 0,
      loads = 0
    const send = game.send
    game.send = (c) => {
      if (c.at && ['pistol', 'rifle'].includes(c.sound)) {
        shots++
        check(p.visible({ ...c.at, y: 1.746 }, p), 'through wall')
      }
      if (c.sound === 'load' && c.at) loads++
      send(c)
    }
    for (let i = 0; i < 200 && p.hp; i++) {
      game.tick(0.1)
      game.b.guards.forEach((g) => modes.add(g.mode))
    }
    console.log(
      'Standing in the yard',
      JSON.stringify({ hp: p.hp, modes: [...modes], shots, loads }),
    )
    check(!p.hp && shots && game.load() && p.hp === 100, 'death/recovery')
    const b = game.b
    b.select(1)
    b.aim = true
    game.tick(0.4)
    for (let i = 0; i < 1200 && p.hp && b.deaths < 5; i++) {
      const alive = b.guards.filter((g) => g.hp)
      const d = (a) => Math.hypot(a.x - p.x, a.z - p.z)
      const target = alive
        .filter((a) => p.visible(p, a.eye))
        .sort((a, b) => d(a) - d(b))[0]
      p.keys.clear()
      if (target) {
        aim(target)
        if (!b.reload && !b.cool) b.press()
      } else {
        const next = alive.sort((a, b) => d(a) - d(b))[0]
        const dest = b.nav.path(p, next)[0]
        if (dest) {
          p.yaw = Math.atan2(p.x - dest.x, p.z - dest.z)
          p.keys.add('KeyW')
        }
      }
      if (!b.ammo[1] || (!target && b.ammo[1] < 12)) b.load()
      game.tick(0.04)
      b.held = false
      for (const a of alive)
        check(p.clear(a.x, a.z, 1.76, undefined, 0.29), 'guard collision')
    }
    console.log(
      'Counterattack',
      JSON.stringify({
        hp: p.hp,
        hits: b.hits,
        shots: b.shots,
        guardsDown: b.deaths,
      }),
    )
    check(b.deaths === 5 && p.hp > 0, 'assault')
    game.tick(7)
    check(!b.danger, 'alert clears')
    check(!game.save(), 'unsafe save blocked')
  })

  // Exercise the transition out of a sprint while the patrol is active.
  // Only reset the starting position. Movement, aim, shots and reload use
  // the same browser events as ordinary play.
  await page.evaluate(() => {
    game.restart()
    game.p.place(34, -5.7, 0, -0.071)
  })
  await page.mouse.click(360, 202)
  await page.waitForFunction(() => document.pointerLockElement)
  const advance = (dt) =>
    page.evaluate((dt) => {
      game.tick(dt)
      engine.action.update(dt, engine.time)
      const { motion } = engine.action.equipment,
        { b, p } = game
      return {
        walk: motion.walk,
        run: motion.run,
        sway: motion.yaw,
        z: p.z,
        ads: b.ads,
        shots: b.shots,
        ammo: b.ammo[0],
        danger: b.danger,
        hp: p.hp,
        reload: b.reload,
      }
    }, dt)
  await advance(0.02)
  await page.keyboard.down('w')
  const walk = await advance(0.33)
  await page.keyboard.down('Shift')
  const sprint = await advance(0.47)
  assert.ok(
    walk.walk > 0.95 && walk.run === 0 && sprint.run > 0.97 && sprint.z < -8.2,
  )
  await page.keyboard.up('Shift')
  await page.keyboard.up('w')
  await page.mouse.move(388, 203)
  await page.mouse.down({ button: 'right' })
  const turning = await advance(0.05)
  assert.ok(
    Math.abs(turning.sway) > 0.0001 &&
      turning.run < 0.3 &&
      turning.ads > 0.2 &&
      turning.ads < 0.8,
  )
  await page.mouse.down()
  const shot = await advance(0.27)
  await page.mouse.up()
  assert.ok(
    shot.ads > 0.99 && shot.shots === 1 && shot.ammo === 14 && shot.danger,
  )
  await page.keyboard.press('r')
  await page.keyboard.down('s')
  const loading = await advance(0.63)
  const recovered = await advance(1.05)
  await page.keyboard.up('s')
  await page.mouse.up({ button: 'right' })
  assert.ok(loading.reload > 0 && loading.ads < 0.01 && loading.ammo === 14)
  assert.ok(recovered.hp > 0 && recovered.ads > 0.98 && recovered.ammo === 15)
  console.log(
    'Live yard: walk, sprint, turn, fire during sight transition, retreat and aimed reload OK',
  )
} finally {
  await browser.close()
}
