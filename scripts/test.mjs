import { chromium } from 'playwright'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const offline = !process.env.URL
const url = process.env.URL || pathToFileURL('NEON-DISTRICT.html').href
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: [
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--no-sandbox',
  ],
})
try {
  const page = await browser.newPage({
    offline,
    viewport: { width: 800, height: 450 },
  })
  page.setDefaultTimeout(90000)
  const errors = [],
    network = []
  fs.mkdirSync('.qa', { recursive: true })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 800))
  })
  page.on('pageerror', (err) => errors.push(String(err)))
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) network.push(req.url())
  })
  await page.goto(url, { timeout: 90000 })
  await page.waitForSelector('canvas', { timeout: 90000 })
  await page.waitForFunction(() => !document.querySelector('#start'))
  console.log(
    'Boot',
    page.url(),
    browser.version(),
    await page.evaluate(() => {
      const gl = document.querySelector('canvas').getContext('webgl2')
      return gl.getParameter(
        gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL,
      )
    }),
  )
  await page.screenshot({ path: '.qa/live.png', timeout: 90000 })
  await page.keyboard.press('Tab')
  assert.ok(await page.locator('#settings').isVisible())
  await page.locator('#quality').selectOption({ index: 0 })
  assert.equal(await page.locator('#ao').isChecked(), false)
  await page.locator('#fov').fill('76')
  await page.locator('#sensitivity').fill('1.5')
  for (const id of ['fog', 'steam', 'rain', 'bloom', 'reflections', 'showFPS'])
    await page.locator('#' + id).uncheck()
  await page.screenshot({ path: '.qa/menu.png' })
  await page.keyboard.press('Tab')
  assert.equal(await page.locator('#settings').isVisible(), false)
  await page.mouse.click(400, 224)
  await page.mouse.move(518, 281)
  console.log(
    'Mouse capture',
    await page.evaluate(() => !!document.pointerLockElement),
  )
  await page.mouse.click(400, 224)
  await page.waitForFunction(
    () => document.querySelector('#ammo b').textContent === '14',
  )
  await page.evaluate(() => document.exitPointerLock())
  await page.waitForSelector('#pause[open]')
  await page.click('#resume')
  await page.keyboard.down('w')
  await page.waitForTimeout(1700)
  await page.keyboard.up('w')
  await page.screenshot({ path: '.qa/moved.png' })
  console.log(
    'FPS counter on software renderer',
    await page.locator('#rate').textContent(),
  )
  await page.goto(url + '?test', { timeout: 90000 })
  await page.waitForFunction(() => window.engine, undefined, { timeout: 90000 })
  // Use the real UI and browser storage with a manual simulation clock.
  await page.evaluate(() => {
    ui.play(true)
    game.p.place(-42.45, 32.15, 1.79, -0.063)
    game.tick(0.5)
    ui.paint()
  })
  await page.keyboard.press('e')
  assert.ok(await page.locator('#dialogue').isVisible())
  assert.equal(await page.locator('#speaker').textContent(), 'Лика Рэй')
  await page.keyboard.press('2')
  await page.click('#answers button')
  await page.evaluate(() => game.tick(0.05))
  assert.ok(
    await page.evaluate(
      () =>
        game.q.s.hired && game.saved.length && ui.audio.ctx.state === 'running',
    ),
  )
  await page.keyboard.press('j')
  assert.ok(await page.locator('#book').isVisible())
  await page.click('#leads button:first-child')
  await page.keyboard.press('Escape')
  await page.waitForSelector('#pause[open]')
  await page.click('#practice')
  await page.keyboard.press('f')
  await page.evaluate(() => {
    game.tick(0.4)
    ui.paint()
  })
  assert.ok(await page.evaluate(() => game.b.range && game.b.hits === 1))
  await page.keyboard.press('2')
  await page.keyboard.down('f')
  await page.evaluate(() => game.tick(0.65))
  await page.keyboard.up('f')
  assert.ok(await page.evaluate(() => game.b.ammo[1] < 29))
  await page.keyboard.press('r')
  await page.evaluate(() => game.tick(2.1))
  assert.ok(await page.evaluate(() => game.b.ammo[1] === 30))
  await page.keyboard.press('Escape')
  await page.click('#practice')
  assert.ok(await page.evaluate(() => game.q.s.hired && !game.b.range))
  await page.reload({ timeout: 90000 })
  await page.waitForFunction(() => window.engine)
  assert.ok(
    await page.evaluate(
      () => game.load() && game.q.s.hired && Math.abs(game.p.x + 42.45) < 0.01,
    ),
  )
  console.log(
    'Interaction, journal, audio, range, reload, browser save and restore passed',
  )
  const states = await page.evaluate(() => {
    const { world, settings, camera } = engine
    const player = world.player
    const travel = (x, z, key, sec) => {
      Object.assign(player, { x, z, yaw: 0, pitch: 0 })
      player.keys.add(key)
      for (let i = 0; i < sec * 20; i++) player.tick(0.05)
      player.keys.clear()
      return [player.x, player.z]
    }
    return {
      fov: camera.fov,
      sensitivity: settings.sensitivity,
      colliders: player.blocks.length,
      road: travel(0, 40, 'KeyW', 30),
      return: travel(0, -38, 'KeyS', 30),
      car: travel(-3, 34, 'KeyW', 3),
      wall: travel(0, 29, 'KeyD', 5),
      alleys: [
        travel(0, 7.4, 'KeyD', 5),
        travel(0, -29.6, 'KeyD', 5),
        travel(0, -15.7, 'KeyA', 5),
        travel(0, 21.8, 'KeyA', 5),
      ],
      lamp: travel(0, 38.25, 'KeyA', 4),
    }
  })
  console.log('Physics and settings', states)
  assert.equal(states.fov, 76)
  assert.equal(states.sensitivity, 1.5)
  assert.ok(states.road[1] < -41.5 && states.return[1] > 41.5)
  assert.ok(states.car[1] > 31.7 && states.car[1] < 32.1)
  assert.ok(states.wall[0] > 4.3 && states.wall[0] < 7.5)
  assert.ok(
    states.alleys.every(([x]) => Math.abs(x) > 15.9 && Math.abs(x) < 17.1),
  )
  assert.ok(states.lamp[0] < -3.8 && states.lamp[0] > -4.4)
  for (const i of [1, 2]) {
    await page.evaluate((index) => {
      const quality = document.querySelector('#quality')
      quality.selectedIndex = index
      quality.dispatchEvent(new Event('change'))
      engine.draw(0.05)
    }, i)
    const metrics = await page.evaluate(() => {
      const gl = engine.renderer.getContext()
      const data = new Uint8Array(4)
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, data)
      return [
        engine.settings.quality,
        engine.renderer.info.render,
        gl.getError(),
      ]
    })
    console.log('Preset', metrics)
    assert.equal(metrics[2], 0)
  }
  console.log('HTTP requests', network.length, 'Errors', errors)
  assert.equal(errors.length, 0)
  if (offline) assert.equal(network.length, 0)
} finally {
  await browser.close()
}
