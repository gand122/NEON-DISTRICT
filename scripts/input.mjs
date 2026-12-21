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
  fs.mkdirSync('.qa', { recursive: true })
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 896, height: 504 },
  })
  const errors = []
  page.setDefaultTimeout(75000)
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200))
  })
  await page.goto(pathToFileURL('NEON-DISTRICT.html').href + '?test')
  await page.waitForFunction(() => window.engine)
  // Manual clock only. Button transitions, pointer lock and the UI are real.
  await page.evaluate(() => {
    window.sounds = []
    const play = ui.audio.play.bind(ui.audio)
    ui.audio.play = (c) => {
      if (!c.at && ['pistol', 'rifle'].includes(c.sound)) sounds.push(c.sound)
      play(c)
    }
  })
  const read = (dt = 0) =>
    page.evaluate((dt) => {
      if (!ui.paused()) game.tick(dt)
      ui.paint()
      const b = game.b
      return {
        shots: b.shots,
        ammo: b.ammo[b.slot],
        held: b.held,
        ads: b.ads,
        aim: b.aim,
        load: b.reload,
        locked: !!document.pointerLockElement,
        sounds: sounds.length,
        hits: b.hits,
      }
    }, dt)
  const click = async () => {
    await page.mouse.down()
    await page.mouse.up()
  }
  const unlock = () => page.waitForFunction(() => !document.pointerLockElement)
  const lock = () => page.waitForFunction(() => !!document.pointerLockElement)
  const rhs = { button: 'right' }
  await page.mouse.click(448, 252)
  await lock()
  assert.equal((await read(0.4)).shots, 0)
  await click()
  let r = await read(0.1)
  assert.equal(r.shots, 1)
  assert.equal(r.ammo, 14)
  assert.equal(r.sounds, 1)
  assert.ok(
    await page.evaluate(() => {
      engine.draw(0.1)
      return (
        engine.action.equipment.flash.intensity > 0 &&
        game.b.kick > 0 &&
        ui.audio.ctx.state === 'running'
      )
    }),
  )
  await read(0.25)
  await page.mouse.down(rhs)
  r = await read(0.25)
  assert.ok(r.ads > 0.98 && r.aim)
  await click()
  r = await read(0.25)
  assert.ok(r.aim && !r.held && r.ammo === 13 && r.sounds === 2)
  await click()
  r = await read(0.4)
  assert.ok(r.aim && !r.held && r.ammo === 12 && r.shots === 3)
  await page.keyboard.press('r')
  r = await read(0.5)
  assert.ok(r.aim && r.ads < 0.01 && r.load > 0)
  r = await read(1.3)
  assert.ok(r.aim && r.ads > 0.97 && r.ammo === 15 && !r.load)
  await page.mouse.up(rhs)
  assert.ok(!(await read(0.1)).aim)
  console.log(
    'Initial lock, hip fire, repeated ADS clicks, reload with RMB held, flash and audio OK',
  )
  await page.keyboard.press('2')
  await read(0.5)
  await page.mouse.down()
  await page.mouse.down(rhs)
  r = await read(0.45)
  assert.ok(r.held && r.aim && r.ammo <= 25)
  await page.mouse.up(rhs)
  let n = await read(0.2)
  assert.ok(!n.aim && n.shots > r.shots && n.held)
  await page.mouse.up()
  r = await read(0.5)
  assert.ok(!r.held && n.shots === r.shots)
  await page.mouse.down(rhs)
  await page.mouse.down()
  n = await read(0.34)
  assert.ok(n.shots > r.shots + 2 && n.aim)
  await page.mouse.up()
  r = await read(0.45)
  assert.ok(r.aim && !r.held && n.ammo === r.ammo)
  await page.mouse.down()
  await page.keyboard.press('Tab')
  await unlock()
  await page.mouse.up()
  await page.mouse.up(rhs)
  r = await read()
  assert.ok(!r.held && !r.aim)
  await page.keyboard.press('Tab')
  await lock()
  assert.equal((await read(0.6)).shots, r.shots)
  await click()
  assert.equal((await read(0.3)).shots, r.shots + 1)
  await page.evaluate(() => document.exitPointerLock())
  await page.waitForSelector('#pause[open]')
  await page.click('#resume')
  await lock()
  await click()
  n = await read(0.3)
  assert.equal(n.shots, r.shots + 2)
  assert.equal(n.shots, n.sounds)
  console.log(
    'Rifle, both button orders, menu interruption, lock loss, resume OK',
    n,
  )
  // Position the player at the approach to the guard. Use real buttons for the shot.
  await page.evaluate(() => {
    game.restart()
    game.p.place(34.15, -9.6, 0, -0.106)
    sounds.length = 0
    ui.paint()
  })
  await page.mouse.down(rhs)
  await read(0.21)
  await click()
  await page.mouse.up(rhs)
  assert.ok(
    await page.evaluate(() => {
      const { b } = game
      return (
        b.hits === 1 &&
        b.ammo[0] === 14 &&
        b.guards[0].hp < 96 &&
        b.flash > 0 &&
        sounds.length === 1
      )
    }),
  )
  await page.mouse.down(rhs)
  await page.mouse.down()
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await page.waitForSelector('#pause[open]')
  await page.mouse.up()
  await page.mouse.up(rhs)
  r = await read()
  assert.ok(!r.held && !r.aim)
  await page.click('#resume')
  await lock()
  assert.equal((await read(0.5)).shots, r.shots)
  console.log('Guard damage, shot counter, ammo, sound and focus reset OK')
  // Chromium can refuse a new lock just after Escape. Simulate the
  // rejected browser promise and verify the actual input fallback.
  await page.evaluate(() => {
    game.restart()
    document.querySelector('body > canvas').requestPointerLock = () =>
      Promise.reject(new DOMException('Denied', 'NotAllowedError'))
    document.exitPointerLock()
  })
  await page.waitForSelector('#pause[open]')
  await page.click('#resume')
  await page.mouse.move(448, 252)
  await page.mouse.down(rhs)
  await read(0.25)
  await click()
  await click()
  await page.mouse.up(rhs)
  r = await read(0.32)
  assert.ok(!r.locked && !r.held && !r.aim && r.shots === 2 && r.ammo === 13)
  console.log('Lock refusal fallback and follow-up click during cooldown OK')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
