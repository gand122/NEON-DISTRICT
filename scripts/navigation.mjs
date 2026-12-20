import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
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
    viewport: { width: 1152, height: 648 },
  })
  const errors = []
  page.setDefaultTimeout(90000)
  page.on('pageerror', (err) => errors.push(String(err)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const dir = process.env.CAPTURES || '.qa/navigation'
  fs.mkdirSync(dir, { recursive: true })
  const capture = (name) =>
    page.screenshot({ path: dir + '/' + name + '.jpg', quality: 94 })
  await page.goto(pathToFileURL('NEON-DISTRICT.html').href + '?test')
  await page.waitForFunction(() => window.engine)
  await page.mouse.click(576, 324)
  await page.waitForFunction(() => !!document.pointerLockElement)
  const initial = await page.evaluate(() => {
    ui.paint()
    // Verify the visible pixels of the player arrow and destination, not just DOM nodes.
    window.pins = () => {
      const c = document.querySelector('#radar canvas'),
        ctx = c.getContext('2d')
      const data = ctx.getImageData(0, 0, c.width, c.height).data
      let cyan = 0,
        gold = 0
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] < 120 && data[i + 1] > 238 && data[i + 2] > 190) cyan++
        if (data[i] > 240 && data[i + 1] > 180 && data[i + 2] < 150) gold++
      }
      return { cyan, gold }
    }
    return { ...pins(), dist: ui.navigation.get().metres, angle: game.p.yaw }
  })
  assert.ok(initial.cyan > 50 && initial.gold > 24 && initial.dist > 48)
  await capture('minimap')
  await page.mouse.move(694, 324)
  assert.ok(await page.evaluate((a) => game.p.yaw !== a, initial.angle))
  await page.keyboard.press('m')
  await page.waitForSelector('#atlas[open]')
  await page.waitForFunction(() => !document.pointerLockElement)
  await capture('bar')
  await page.locator('#plan [data-target="bar"]').click()
  assert.equal(await page.evaluate(() => game.q.tracked), 'bar')
  await page.locator('#mapList [data-target="lika"]').click()
  await page.keyboard.press('m')
  await page.waitForFunction(() => !!document.pointerLockElement)
  assert.equal(await page.evaluate(() => game.q.tracked), 'lika')
  const follow = async (id, key = 'w') => {
    await page.keyboard.down(key)
    const result = await page.evaluate((id) => {
      const { p } = game,
        nav = ui.navigation
      const d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
      const begin = p.pace
      const fail = (msg, r) => {
        throw Error(JSON.stringify({ msg, id, x: p.x, z: p.z, r }))
      }
      const start = nav.get()
      for (let i = 0; i < 1300; i++) {
        const r = nav.get()
        if (!r || r.id !== id) fail('wrong or missing route', r)
        const length = r.path
          .slice(1)
          .reduce((sum, b, j) => sum + d(b, r.path[j]), 0)
        if (Math.abs(length - r.metres) > 0.01) fail('wrong distance', r)
        p.yaw = Math.atan2(p.x - r.next.x, p.z - r.next.z)
        if (r.arrived) {
          ui.paint()
          if (
            game.nearby !== id ||
            !document.querySelector('#way').hidden ||
            document.querySelector('#focus').hidden
          )
            fail('interaction missing', r)
          return {
            id,
            route: start.metres,
            walk: p.pace - begin,
            iterations: i,
            icons: pins(),
          }
        }
        if (!game.b.nav.walkable(p, r.next, game.safeRoute(id)))
          fail('blocked HUD segment', r)
        game.tick(Math.min(0.063, d(p, r.next) / 3.34))
      }
      fail('stuck', nav.get())
    }, id)
    await page.keyboard.up(key)
    console.log(result)
    assert.ok(Math.abs(result.route - result.walk) < 4)
  }
  await follow('lika')
  await page.keyboard.press('e')
  assert.equal(await page.locator('#speaker').textContent(), 'Лика Рэй')
  await page.keyboard.press('2')
  await page.keyboard.press('1')
  await page.evaluate(() => {
    game.tick(0.12)
    ui.paint()
  })
  await page.keyboard.press('m')
  await page.locator('#plan [data-target="sensor"]').click()
  await capture('industry')
  await page.keyboard.press('m')
  await page.keyboard.press('F5')
  await page.keyboard.press('F9')
  assert.equal(await page.evaluate(() => game.q.tracked), 'sensor')
  // A pass isolates navigation from gunfire. The encounter suite covers hostile patrols.
  await page.evaluate(() => {
    game.b.pass = true
  })
  await follow('sensor')
  const paths = await page.evaluate(() => {
    const { p } = game
    game.b.pass = false
    const reports = []
    for (const [x, z, id] of [
      [10, 7.4, 'lika'],
      [-11, -15.7, 'gate'],
      [10, -29.6, 'core'],
      [-12, 21.8, 'bar'],
      [53.5, -5, 'core'],
      [-39.7, 26, 'lika'],
      [-42, 2.1, 'medic'],
      [-39.25, 35.5, 'supply'],
    ]) {
      p.place(x, z)
      const nav = ui.navigation.get(id)
      if (!nav || nav.path.length < 2) throw Error('Missing ' + [x, z, id])
      for (let i = 1; i < nav.path.length; i++) {
        if (
          !game.b.nav.walkable(nav.path[i - 1], nav.path[i], game.safeRoute(id))
        )
          throw Error('blocked ' + id)
      }
      reports.push([x, z, id, Math.round(nav.metres)])
    }
    // The locker is inside the bar. Even within interaction range, a
    // player just outside the west wall has to go around to the stairs.
    p.place(-48.55, 36.8)
    const locker = ui.navigation.get('escrow')
    if (
      !p.clear(p.x, p.z) ||
      game.inReach('escrow', p) ||
      !locker ||
      locker.arrived ||
      locker.metres < 20
    )
      throw Error('Through wall ' + JSON.stringify(locker))
    reports.push([p.x, p.z, 'escrow', Math.round(locker.metres)])
    for (const id of Object.keys(spots)) {
      const directions = ui.navigation.get(id)
      if (!directions) throw Error('Unreachable ' + id)
    }
    return reports
  })
  console.log('Alleys, low entrance, stairs', paths)
  const marker = await page.evaluate(() => {
    const { p } = game
    p.place(-12, 21.8, -Math.PI / 2)
    game.q.tracked = 'bar'
    game.b.alert = 1
    game.b.ads = 1
    ui.paint()
    const w = document.querySelector('#way')
    return {
      visible: !w.hidden,
      back: w.classList.contains('behind'),
      metres: w.textContent,
    }
  })
  console.log('Behind player during combat', marker)
  assert.ok(marker.visible && marker.back)
  await page.evaluate(() => {
    game.b.alert = game.b.ads = 0
    game.q.tracked = 'rook'
    pose(-18, 21.8, 1.58, 0.12)
  })
  await capture('market')
  await page.keyboard.press('m')
  await page.setViewportSize({ width: 800, height: 450 })
  await page.waitForFunction(
    () => document.querySelector('#plan canvas').clientWidth < 500,
  )
  await capture('compact')
  // Cover a deterministic spread of connected street and interior cells,
  // including starts between A* vertices. This validates segments, not combat.
  const cells = await page.evaluate(() => {
    const { p, b } = game,
      ids = Object.keys(spots)
    const points = [{ x: 0, z: 40 }],
      seen = new Set(['0,40'])
    for (const a of points) {
      for (const [dx, dz] of [
        [0.25, 0],
        [-0.25, 0],
        [0, 0.25],
        [0, -0.25],
      ]) {
        const x = a.x + dx,
          z = a.z + dz,
          key = x + ',' + z
        if (Math.abs(x) > 57 || Math.abs(z) > 48 || seen.has(key)) continue
        if (!b.nav.walkable(a, { x, z })) continue
        seen.add(key)
        points.push({ x, z })
      }
    }
    for (let i = 0; i < 700; i++) {
      const { x, z } = points[(i * 65537) % points.length],
        id = ids[i % ids.length]
      p.place(x, z)
      const route = ui.navigation.get(id)
      if (
        !route ||
        !route.path
          .slice(1)
          .every((n, l) => b.nav.walkable(route.path[l], n, game.safeRoute(id)))
      )
        throw Error('Missing or blocked route ' + [x, z, id])
    }
    return points.length
  })
  assert.ok(cells > 90000)
  console.log('700 route samples OK, connected cells', cells)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
