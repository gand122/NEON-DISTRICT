import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

// Fixed simulation clock, genuine browser controls. Optional --clip exports all
// frames and mixes the recorded cues on the exact same timeline using Web Audio.
const clip = process.argv.includes('--clip')
const dir = '.qa/gunplay'
mkdirSync(dir, { recursive: true })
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
    viewport: { width: clip ? 800 : 960, height: clip ? 450 : 540 },
  })
  page.setDefaultTimeout(150000)
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(-320))
  })
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) errors.push(req.url())
  })
  await page.goto(pathToFileURL('NEON-DISTRICT.html').href + '?test')
  await page.waitForFunction(() => window.engine)
  const key = (k) => page.keyboard.press(k)
  const left = () => page.mouse.down()
  const release = () => page.mouse.up()
  const aim = () => page.mouse.down({ button: 'right' })
  const hip = () => page.mouse.up({ button: 'right' })
  const lock = () => page.waitForFunction(() => document.pointerLockElement)
  const pause = async () => {
    await page.evaluate(() => document.exitPointerLock())
    await page.waitForSelector('#pause[open]')
  }
  await page.mouse.click(400, 220)
  await lock()
  await key('Tab')
  await page.waitForSelector('#settings[open]')
  await page.locator('#showFPS').uncheck()
  await page.locator('#shake').fill('0')
  await page.screenshot({ path: dir + '/settings.jpg' })
  await key('Tab')
  await lock()
  await pause()
  await page.click('#practice')
  await lock()
  await page.evaluate(() => {
    const { b } = game
    if (!b.range || b.shots || engine.settings.shake !== 0)
      throw Error('Range or input reset')
    game.tick(3.2)
    ui.paint()
    window.events = []
    window.simTime = 0
    const send = game.send
    game.send = (c) => {
      const { x, z, yaw } = game.p
      events.push({ c, at: simTime, listener: { x, z, yaw } })
      send(c)
    }
  })
  // Verify travel inertia and gait, including the first frame after a stop.
  const step = (dt, draw = false) =>
    page.evaluate(
      ([dt, draw]) => {
        const { b } = game
        const e = engine
        game.tick(dt)
        if (draw) {
          e.draw(dt)
          ui.paint()
        } else e.action.update(dt, e.time)
        const { motion } = e.action.equipment
        return {
          hp: game.p.hp,
          ads: b.ads,
          walk: motion.walk,
          run: motion.run,
          yaw: motion.yaw,
          shots: b.shots,
          roll: e.camera.rotation.z,
          kick: b.kick,
          ammo: b.ammo[b.slot],
          hits: b.hits,
        }
      },
      [dt, draw],
    )
  await step(0.02)
  await page.mouse.move(455, 221)
  const turn = await step(0.016)
  assert.ok(
    Math.abs(turn.yaw) > 0.0001 && Math.abs(turn.yaw) < 0.04,
    'inertia on turn ' + turn.yaw,
  )
  const rest = await step(0.4)
  assert.ok(Math.abs(rest.yaw) < Math.abs(turn.yaw) * 0.01)
  await page.keyboard.down('w')
  const walk = await step(0.32, true)
  await page.screenshot({ path: dir + '/walk.jpg' })
  await page.keyboard.down('Shift')
  const sprint = await step(0.36, true)
  await page.screenshot({ path: dir + '/sprint.jpg' })
  await page.keyboard.up('Shift')
  await page.keyboard.up('w')
  assert.ok(walk.walk > 0.95 && walk.run < 0.01 && sprint.run > 0.94)
  await page.evaluate(() => game.p.place(78, 6))
  await step(0.75)
  await left()
  const zero = await step(0.021, true)
  await release()
  assert.ok(zero.roll === 0 && zero.kick > 0 && zero.hits === 1)
  await key('Tab')
  await page.locator('#shake').fill('60')
  assert.equal(await page.locator('#shakeValue').innerText(), '60%')
  await key('Tab')
  await lock()
  assert.equal(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem('neon-district-v1')).shake,
    ),
    0.6,
  )
  await page.evaluate(() => {
    game.training()
    game.training()
    game.tick(3.25)
    window.events = []
    // Only the test scene is seeded, to reproduce the same encounter.
    let seed = 21741
    Math.random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  })
  const frames = 258
  const inspect = {
    0: 'rest',
    8: 'pistol',
    10: 'smoke',
    17: 'return',
    21: 'transition',
    26: 'sight',
    27: 'aim-shot',
    50: 'reload',
    64: 'seat',
    84: 'ready',
    104: 'rifle',
    127: 'burst',
    140: 'climb',
    168: 'magazine',
    209: 'settled',
    217: 'combat',
    220: 'response',
    235: 'kill',
    252: 'fall',
  }
  for (let f = 0; f < frames; f++) {
    await page.evaluate((t) => (window.simTime = t), f / 30)
    switch (f) {
      case 8:
      case 27:
      case 104:
      case 126:
      case 217:
      case 226:
      case 235:
        await left()
        break
      case 18:
      case 29:
      case 105:
      case 143:
      case 218:
      case 227:
      case 236:
        await release()
        break
      case 19:
      case 115:
        await aim()
        break
      case 86:
      case 146:
      case 240:
        await hip()
        break
      case 35:
      case 150:
        await key('r')
        break
      case 89:
        await key('2')
        break
      case 212: {
        await pause()
        await page.click('#practice')
        await lock()
        await page.evaluate(() => {
          if (game.b.range) throw Error('Did not return to district')
          game.p.place(34.15, -9.6, 0, -0.106)
          game.until = 0
        })
        await aim()
        break
      }
    }
    // Follow the moving guard in the test only. All trigger, aim and reload
    // transitions are dispatched by the browser, as in the shooting range.
    if (f >= 219 && f <= 235)
      await page.evaluate(() => {
        const { p, b } = game,
          g = b.guards[0]
        const yaw = Math.atan2(p.x - g.x, p.z - g.z)
        const pitch = Math.atan2(
          g.eye.y - 0.34 - p.y,
          Math.hypot(p.x - g.x, p.z - g.z),
        )
        p.look((p.yaw - yaw) / 0.0017, (p.pitch - pitch) / 0.0017, 0.7)
      })
    const draw = clip || f in inspect
    const state = await page.evaluate(
      ([draw, f]) => {
        const { b, p } = game
        const dt = 1 / 30
        for (let sub = 0; sub < 2; sub++) {
          window.simTime = (f + sub / 2) / 30
          game.tick(dt / 2)
        }
        if (draw) {
          engine.draw(dt)
          ui.paint()
        } else engine.action.update(dt, engine.time)
        const weapon = engine.action.equipment
        const kit = weapon.kits[b.slot]
        return {
          shots: b.shots,
          hits: b.hits,
          ammo: b.ammo[b.slot],
          aim: b.ads,
          kick: b.kick,
          roll: engine.camera.rotation.z,
          target: b.guards[0].hp,
          hp: p.hp,
          mode: b.guards[0].mode,
          feedback: b.result,
          confirm: b.confirm,
          marks: engine.action.plateNext,
          position: kit.base.position.toArray(),
          flash: weapon.flash.intensity,
          smoke: weapon.smoke.particles.filter((p) => p.sprite.visible).length,
          sparks: engine.action.impacts.shards.count,
          thumb: kit.base.getObjectByName('GripSleeve').rotation.x,
        }
      },
      [draw, f],
    )
    if (draw) {
      const image = await page.screenshot({ type: 'jpeg', quality: 94 })
      if (clip)
        writeFileSync(
          dir + '/frame-' + String(f).padStart(3, '0') + '.jpg',
          image,
        )
      if (inspect[f]) {
        writeFileSync(dir + '/' + inspect[f] + '.jpg', image)
        console.log(
          f,
          inspect[f],
          state.shots,
          state.hits,
          state.ammo,
          'kick',
          state.kick.toFixed(4),
          'ADS',
          state.aim.toFixed(3),
          'HP',
          state.target,
          state.mode,
        )
      }
    }
    if (f === 8)
      assert.ok(
        state.roll !== 0 &&
          state.hits === 1 &&
          state.marks === 1 &&
          state.flash > 0 &&
          state.sparks > 0 &&
          state.thumb !== 0,
      )
    if (f === 10) assert.ok(state.smoke > 0 && state.flash === 0)
    if (f === 17) assert.ok(state.kick < 0.0002 && state.shots === 1)
    if (f === 21) assert.ok(state.aim > 0.25 && state.aim < 0.95)
    if (f === 27)
      assert.ok(state.aim > 0.98 && state.hits === 2 && state.shots === 2)
    if (f === 50) assert.ok(state.aim < 0.01 && state.ammo === 13)
    if (f === 84) assert.ok(state.aim > 0.98 && state.ammo === 15)
    if (f === 104) assert.equal(state.ammo, 29)
    if (f === 140)
      assert.ok(state.aim > 0.98 && state.ammo <= 24 && state.kick > 0.01)
    if (f === 209) assert.equal(state.ammo, 30)
    if (f === 217)
      assert.ok(
        state.target < 96 &&
          state.target > 0 &&
          state.feedback === 'hit' &&
          state.confirm > 0,
      )
    if (f === 235)
      assert.ok(
        state.target === 0 && state.feedback === 'kill' && state.hits === 3,
      )
    if (f === 252) assert.equal(state.mode, 'down')
  }
  const audio = await page.evaluate(async (duration) => {
    const sampleRate = 44100
    const ctx = new OfflineAudioContext(
      2,
      Math.ceil(duration * sampleRate),
      sampleRate,
    )
    const listener = { x: 78, z: 6, yaw: 0 }
    const mix = new ui.audio.constructor(listener)
    mix.connect(ctx)
    mix.adjust(false, true)
    const files = new Set()
    const source = ctx.createBufferSource.bind(ctx)
    ctx.createBufferSource = () => {
      const node = source()
      const start = node.start.bind(node)
      node.start = (...args) => {
        if (node.buffer.duration < 2) files.add(node.buffer)
        start(...args)
      }
      return node
    }
    for (const ev of events) {
      Object.assign(listener, ev.listener)
      mix.play(ev.c, ev.at)
    }
    const buf = await ctx.startRendering()
    const left = buf.getChannelData(0),
      right = buf.getChannelData(1)
    const samples = new Int16Array(2 * buf.length)
    let peak = 0
    for (let i = 0; i < buf.length; i++) {
      peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
      samples[2 * i] = Math.round(32767 * Math.max(-1, Math.min(1, left[i])))
      samples[2 * i + 1] = Math.round(
        32767 * Math.max(-1, Math.min(1, right[i])),
      )
    }
    const bytes = new Uint8Array(samples.buffer)
    let base64 = ''
    for (let i = 0; i < bytes.length; i += 24576)
      base64 += btoa(String.fromCharCode(...bytes.subarray(i, i + 24576)))
    return {
      base64,
      peak,
      files: files.size,
      events: events.map(({ c, at }) => [at, c.sound, c.result, c.weapon]),
    }
  }, frames / 30)
  const { base64, ...report } = audio
  writeFileSync(dir + '/sound.pcm', Buffer.from(base64, 'base64'))
  writeFileSync(dir + '/sound.json', JSON.stringify(report))
  console.log('Audio', audio.files, 'distinct samples, peak', audio.peak)
  assert.ok(audio.peak < 1 && audio.peak > 0.23 && audio.files >= 9)
  for (const name of ['seat', 'rack', 'release'])
    assert.equal(audio.events.filter((e) => e[1] === name).length, 2)
  if (clip)
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-y',
      '-framerate',
      '30',
      '-i',
      dir + '/frame-%03d.jpg',
      '-f',
      's16le',
      '-ar',
      '44100',
      '-ac',
      '2',
      '-i',
      dir + '/sound.pcm',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '16',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-b:a',
      '160k',
      '-movflags',
      '+faststart',
      dir + '/gunplay.mp4',
    ])
  await page.evaluate(() => {
    game.restart()
    game.p.place(34.15, -9.6, 0, -0.106)
  })
  await key('2')
  await step(0.36)
  await aim()
  await left()
  const contact = await step(0.29, true)
  await page.screenshot({ path: dir + '/factory-rifle.jpg' })
  await release()
  assert.ok(
    contact.hits > 0 &&
      contact.shots >= 3 &&
      contact.ammo === 30 - contact.shots,
  )
  await key('r')
  await page.keyboard.down('s')
  await page.keyboard.down('d')
  await step(0.6, true)
  await page.screenshot({ path: dir + '/factory-reload.jpg' })
  const ready = await step(1.63, true)
  await page.keyboard.up('s')
  await page.keyboard.up('d')
  console.log('After retreat while reloading', ready)
  assert.ok(ready.hp > 0 && ready.ammo === 30 && ready.ads > 0.98)
  await hip()
  assert.deepEqual(errors, [])
  console.log(
    'Range, weapon motion, shake, sound, ADS, reload and live guards OK',
  )
} finally {
  await browser.close()
}
