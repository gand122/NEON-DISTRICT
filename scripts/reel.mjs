import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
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
  page.on('pageerror', console.error)
  await page.goto(pathToFileURL('NEON-DISTRICT.html').href + '?test')
  await page.waitForFunction(() => window.engine, undefined, { timeout: 85000 })
  const folder = '.qa/reel'
  fs.mkdirSync(folder, { recursive: true })
  let frame = 0
  for (const [scene, n, hold] of [
    ['street', 17, 3],
    ['market', 16, 3],
    ['bar', 12, 3],
    ['lika', 8, 3],
    ['dialog', 1, 27],
    ['answers', 1, 20],
    ['clinic', 11, 4],
    ['gate', 12, 3],
    ['action', 16, 4],
    ['shooting', 21, 4],
    ['reload', 17, 4],
  ]) {
    for (let f = 0; f < n; f++) {
      await page.evaluate(
        ([scene, f, n]) => {
          const t = f / n,
            { p } = game
          if (!f) {
            ui.play(true)
            document.getElementById('meter').hidden = true
            if (scene === 'street') {
              Object.assign(engine.settings, {
                scale: 0.88,
                lod: 22,
                mirror: 0.45,
              })
              engine.resize()
            }
            if (scene === 'street' || scene === 'market' || scene === 'bar') {
              if (scene === 'market') p.place(-18.5, 21.8, 1.58, 0.12)
              if (scene === 'bar') p.place(-40, 25, Math.PI, 0.08)
              p.keys.add('KeyW')
            }
            if (scene === 'lika') {
              p.place(-42.45, 32.15, 1.79, -0.063)
              game.tick(0.5)
            }
            if (scene === 'dialog') {
              if (!game.use()) throw Error('Interaction')
              ui.dialogue()
            }
            if (scene === 'answers') {
              game.q.choose(1)
              ui.dialogue()
            }
            if (scene === 'clinic') {
              game.q.close()
              document.querySelector('#dialogue').close()
              p.place(-42, 0.5, 0.26, 0.02)
              game.until = 0
            }
            if (scene === 'gate') {
              p.place(33, -1, -0.15, 0.22)
              game.b.slot = 1
            }
            if (scene === 'action') {
              p.place(34, -9.6)
              game.tick(0.17)
            }
            if (scene === 'shooting') {
              game.restart()
              game.training()
              game.b.slot = 1
              game.until = 0
            }
          }
          const b = game.b
          if (scene === 'street') {
            p.pitch = 0.12 - t * 0.099
            p.yaw = 0.007 + 0.037 * Math.sin(t * 4)
          }
          if (scene === 'market') {
            p.pitch = 0.12 - 0.104 * t
            p.yaw = 1.69 - 0.24 * t
          }
          if (scene === 'bar') p.pitch = 0.08 - 0.09 * t
          if (scene === 'clinic') p.yaw = 0.29 - t * 0.72
          if (scene === 'gate') {
            p.yaw = -0.21 + t * 0.11
            p.pitch = 0.22 - t * 0.205
          }
          if (scene === 'action') {
            const a = b.guards
              .filter((g) => g.hp && p.visible(p, g.eye))
              .sort(
                (a, b) =>
                  Math.hypot(a.x - p.x, a.z - p.z) -
                  Math.hypot(b.x - p.x, b.z - p.z),
              )[0]
            if (a) {
              p.yaw = Math.atan2(p.x - a.x, p.z - a.z)
              p.pitch = -0.017
              if (f > 5) {
                if (!b.held) b.press()
              }
            }
          }
          if (scene === 'shooting') {
            if (f === 4) b.aim = true
            if (f === 9) b.press()
            if (f === 16) {
              b.held = false
              b.aim = false
            }
          }
          if (scene === 'reload' && f === 0) b.load()
          game.tick(scene === 'reload' ? 0.115 : 0.1)
          engine.draw(0.1)
          ui.paint()
        },
        [scene, f, n],
      )
      const jpg = await page.screenshot({
        type: 'jpeg',
        quality: 94,
        timeout: 85000,
      })
      const count = f === n - 1 ? hold : 1
      for (let i = 0; i < count; i++)
        fs.writeFileSync(
          folder + '/' + String(frame++).padStart(4, '0') + '.jpg',
          jpg,
        )
    }
    console.log(scene, frame)
  }
  execFileSync('ffmpeg', [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-framerate',
    '10',
    '-i',
    folder + '/%04d.jpg',
    '-frames:v',
    String(frame),
    '-c:v',
    'libx264',
    '-preset',
    'fast',
    '-crf',
    '16',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    process.argv[2] || '.qa/demo.mp4',
  ])
} finally {
  await browser.close()
}
