import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { mkdirSync, writeFileSync } from 'node:fs'

const output = '.qa/city'
mkdirSync(output, { recursive: true })
const br = await chromium.launch({
  args: [
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--no-sandbox',
  ],
})
try {
  const w = Number(process.env.W || 800)
  const page = await br.newPage({
    offline: true,
    viewport: { width: w, height: Math.round((w * 9) / 16) },
  })
  const errors = []
  page.setDefaultTimeout(155000)
  page.on('pageerror', (err) => errors.push(String(err)))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text().slice(0, 200))
  })
  await page.goto(pathToFileURL('NEON-DISTRICT.html').href + '?test')
  await page.waitForFunction(() => window.engine)
  const place = (...v) => page.evaluate((v) => game.p.place(...v), v)
  const step = (t) => page.evaluate((t) => game.tick(t), t)
  const press = (k) => page.keyboard.press(k)
  const k = Math.PI / 2
  const walk = async (yaw, length) => {
    await page.keyboard.down('w')
    const summary = await page.evaluate(
      ([yaw, length]) => {
        const { p } = game
        if (!p.keys.has('KeyW')) throw Error('W key lost')
        p.yaw = yaw
        let min = p.feet,
          max = p.feet
        for (let i = 0; i < Math.round((length / 3.34) * 60); i++) {
          const y = p.feet
          game.tick(1 / 60)
          if (
            !p.onGround ||
            Math.abs(p.feet - y) > 0.236 ||
            !p.clear(p.x, p.z, 1.76, p.feet, 0.28)
          )
            throw Error(
              'Deck discontinuity ' + JSON.stringify([p.x, p.z, y, p.feet]),
            )
          min = Math.min(min, p.feet)
          max = Math.max(max, p.feet)
        }
        return { x: p.x, z: p.z, y: p.feet, min, max }
      },
      [yaw, length],
    )
    await page.keyboard.up('w')
    return summary
  }
  async function interact(key, ...buttons) {
    assert.equal(await page.evaluate(() => game.inspect), key)
    await press('e')
    for (const n of buttons) await press(String(n))
    assert.ok(await page.evaluate(() => !game.q.dialog))
    await step(0.1)
  }
  await page.evaluate(() => {
    game.restart()
    ui.play(true)
  })
  const money = await page.evaluate(() => game.q.s.money)
  await place(-30, 16)
  const west = await walk(-k, 60),
    east = await walk(k, 60)
  assert.ok(
    west.x > 29.9 && east.x < -29.9 && west.min < -3.8 && east.min < -3.8,
  )
  await place(-30, 16)
  await walk(-k, 21)
  assert.ok(
    await page.evaluate(
      () => !!ui.navigation.get('lika') && !!ui.navigation.get('mori'),
    ),
  )
  await page.evaluate(() => {
    game.p.yaw = 0
  })
  await interact('roster', 1)
  await walk(-k, 9)
  await press('F5')
  await place(0, 30)
  await press('F9')
  assert.ok(
    await page.evaluate(() => game.p.feet < -3.8 && game.explored.roster),
  )
  await walk(-k, 8.6)
  const ammo = await page.evaluate(() => {
    game.p.hp = 50
    game.p.yaw = Math.PI
    return game.b.reserve[0]
  })
  await interact('kit')
  assert.deepEqual(
    await page.evaluate(() => [game.p.hp, game.b.reserve[0], game.inspect]),
    [85, ammo + 8, undefined],
  )
  await place(-3, 16)
  const road = await walk(-k, 6)
  assert.equal(road.min, 0)
  assert.equal(road.max, 0)
  await place(-22, 19)
  assert.ok((await walk(0, 4)).z > 17.94)
  await place(19.99, 16, -k, 0, -3.854)
  assert.ok((await walk(k, 2)).x < 18.1)
  console.log(
    'Both shafts, gallery, road above, railing, save/load, first aid OK',
    west,
    east,
  )

  await place(-44.35, 13)
  assert.ok((await walk(0, 9.43)).y > 3.32)
  assert.ok((await walk(k, 10.12)).y > 5.72)
  await page.evaluate(() => (game.p.yaw = 0))
  await interact('breaker', 1)
  assert.ok(await page.evaluate(() => !game.explored.breaker))
  await walk(-k, 7.71)
  await walk(Math.PI, 1.56)
  await walk(k, 0.72)
  await walk(Math.PI, 1.96)
  await walk(k, 3.55)
  await interact('water')
  assert.ok(await page.evaluate(() => !!ui.navigation.get('lika')))
  await place(-49.8, 6.43, 0)
  await interact('memo', 1)
  await place(-54.57, 4.27, 0)
  await interact('breaker', 1)
  assert.deepEqual(
    await page.evaluate(() => [
      game.q.s.money,
      game.explored.home,
      game.inspect,
    ]),
    [money + 85, true, undefined],
  )
  console.log('Apartment, loft, shutoff and fuse interlock OK')

  await place(43.7, 22)
  assert.ok((await walk(-k, 3.5)).x < 45.15)
  await place(44, 20.13, -k)
  await interact('release')
  await place(43.7, 22)
  assert.ok((await walk(-k, 5.25)).x > 48.76)
  await place(49.78, 21.42, 0)
  await interact('ledger', 1)
  await place(54.1, 24.04, -k)
  await interact('plan', 1)
  await place(51.83, 24.28, Math.PI)
  await interact('safe', 1, 1)
  assert.ok(await page.evaluate(() => !game.explored.safe))
  await interact('safe', 2, 1)
  await press('F5')
  await press('F9')
  assert.deepEqual(
    await page.evaluate(() => [
      game.q.s.money,
      game.explored.shop,
      game.explored.safe,
      game.inspect,
      game.b.reserve[0],
      game.p.shutter.low,
    ]),
    [money + 205, true, true, undefined, ammo + 20, 3.16],
  )
  await press('m')
  await page.waitForSelector('#atlas[open]')
  await page.evaluate(() => ui.map.large())
  await page.screenshot({ path: output + '/atlas.jpg', quality: 94 })
  writeFileSync(
    output + '/survey.png',
    Buffer.from(
      (await page.evaluate(() => ui.map.sheet.toDataURL())).split(',')[1],
      'base64',
    ),
  )
  await press('m')
  await page.evaluate(() => {
    game.restart()
    ui.play(true)
  })
  assert.ok(
    await page.evaluate(() => !game.explored.release && game.p.shutter.low < 0),
  )
  console.log(
    'Workshop, lock, bad/good code, non-repeatable rewards, map and restart OK',
  )

  console.log(
    'Routines',
    await page.evaluate(() => {
      const { b, p } = game
      const seen = new Set()
      if (b.people.length !== 15) throw Error('Cast size changed')
      for (const a of b.people)
        if (!p.clear(a.x, a.z)) throw Error('Spawn blocked ' + a.id)
      for (const [x, z] of [
        [-32, 21],
        [-43.5, 31.5],
        [30, 22],
        [34, -6.9],
      ]) {
        p.place(x, z)
        if (z < 0) b.pass = true
        for (let i = 0; i < 160; i++) {
          game.tick(0.1)
          for (const a of [...b.people, ...b.guards]) {
            if (a.activity !== 'idle') seen.add(a.activity)
            if (a.id >= 6 && a.id < 10 && a.moving) seen.add('walk')
            if (!p.clear(a.x, a.z, 1.72, undefined, 0.28))
              throw Error(
                'Body inside solid ' + JSON.stringify([a.id, a.x, a.z]),
              )
          }
        }
      }
      for (const k of [
        'walk',
        'speak',
        'listen',
        'serve',
        'buy',
        'repair',
        'shelter',
        'check',
      ])
        if (!seen.has(k))
          throw Error('Missing activity ' + k + ' / ' + [...seen])
      return [...seen]
    }),
  )

  // Real mouse button chords while the deterministic test clock is frozen.
  await page.evaluate(() => {
    game.restart()
    ui.play(true)
    game.p.place(-44, 35.42, 0, -0.077)
  })
  await page.mouse.click(w / 2, w * 0.28)
  await page.waitForFunction(() => !!document.pointerLockElement)
  await page.mouse.down({ button: 'right' })
  await step(0.22)
  await page.mouse.down()
  await page.mouse.up()
  await page.mouse.up({ button: 'right' })
  assert.ok(
    await page.evaluate(
      () => game.b.people[0].recovery > 2.5 && game.b.shots === 1,
    ),
  )
  const phases = []
  for (const [name, dt] of [
    ['impact', 0.24],
    ['down', 0.49],
    ['rise', 1.33],
    ['run', 0.96],
    ['return', 4.4],
  ]) {
    const sample = await page.evaluate(
      ([name, dt]) => {
        const { b } = game
        for (let i = 0; i < Math.ceil(dt * 60); i++) {
          const delta = dt / Math.ceil(dt * 60)
          game.tick(delta)
          engine.action.cast.update(game, b.time, delta)
        }
        const a = b.people[0],
          body = engine.action.cast.bodies[0]
        body.root.updateMatrixWorld(true)
        const head = body.joint.head.matrixWorld.elements[13] - a.eye.y + 1.6
        if (
          Object.values(body.joint).some(
            (j) => !j.matrixWorld.elements.every(Number.isFinite),
          )
        )
          throw Error('Invalid pose')
        if (a.recovery > 0 && (a.duck || a.moving))
          throw Error('Superimposed states')
        if (a.prone) {
          for (const v of b.people.slice(1))
            for (let j = 0; j <= 1.7; j += 0.2)
              if (
                Math.hypot(
                  v.x - a.x + Math.sin(a.fallYaw) * j,
                  v.z - a.z + Math.cos(a.fallYaw) * j,
                ) < 0.42
              )
                throw Error('Crossing a falling resident')
        }
        engine.draw(0.016)
        ui.paint()
        return {
          name,
          head: +head.toFixed(2),
          fear: a.fear,
          running: a.moving,
          prone: a.prone,
          x: a.x,
          z: a.z,
        }
      },
      [name, dt],
    )
    phases.push(sample)
    console.log(sample)
    await page.screenshot({ path: output + '/' + name + '.jpg', quality: 94 })
  }
  assert.ok(phases[1].prone && phases[1].head < 0.43 && phases[1].head > 0)
  assert.ok(phases[2].head > phases[1].head && phases[2].head < phases[4].head)
  assert.ok(phases[3].running && phases[3].fear > 0)
  assert.ok(!phases[4].fear && Math.abs(phases[4].z - 32.5) < 0.2)
  await page.evaluate(() => {
    game.restart()
    game.p.place(-44, 35.42, 0, -0.077)
  })
  await page.mouse.down({ button: 'right' })
  await step(0.69)
  assert.ok(
    await page.evaluate(
      () =>
        game.b.people[0].fear > 0 &&
        !game.b.people[0].recovery &&
        !game.b.shots,
    ),
  )
  await page.mouse.up({ button: 'right' })
  await page.evaluate(() => {
    game.restart()
    game.p.place(-44, 35.42, 0.82, 0.39)
  })
  await page.mouse.click(w / 2, w * 0.28)
  await step(0.52)
  assert.ok(
    await page.evaluate(
      () =>
        game.b.people[0].fear > 0 &&
        game.b.people[0].moving &&
        !game.b.people[0].recovery,
    ),
  )
  assert.deepEqual(errors, [])
  console.log(
    'Offline Chromium: shot, fall, rise, run, return, aimed threat and nearby shot OK',
  )
} finally {
  await br.close()
}
