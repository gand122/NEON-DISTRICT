import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
const browser = await chromium.launch({
  args: [
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--no-sandbox',
  ],
})
try {
  const width = +(process.env.W || 1152),
    out = process.argv[2] || 'screenshots/contract'
  fs.mkdirSync(out, { recursive: true })
  const page = await browser.newPage({
    offline: true,
    viewport: { width, height: Math.round((width * 9) / 16) },
  })
  page.on('console', (m) => {
    if (m.type() !== 'debug') console.log(m.text().slice(0, 460))
  })
  page.on('pageerror', console.error)
  await page.goto(pathToFileURL('NEON-DISTRICT.html').href + '?test')
  await page.waitForFunction(() => window.engine, undefined, { timeout: 85000 })
  const scenes = [
    ['minami', -0.18, 40.4, 0.006, 0.12],
    ['market', -18, 21.8, 1.58, 0.12],
    ['bar', -40, 28, 2.994, 0.04],
    ['clinic', -42, 0, 0.24, 0.02],
    ['yard', -36, -13, 0.07, 0.17],
    ['port', 30, 8, -2.62, 0.12],
    ['lika', -42.65, 32.28, 1.72, -0.09],
    ['dialog', -42.65, 32.28, 1.72, -0.12],
    ['journal', -42.65, 32.28, 1.72, -0.12],
    ['depot', 32, -10, -0.44, -0.011],
    ['stealth', 53, -4, 0.02, 0.1],
    ['lab', 48, -38, 0.32, -0.13],
    ['range', 78, 6, 0, 0],
    ['ads', 78, 6, 0, 0],
    ['fire', 78, 6, 0, 0],
  ]
  for (const sc of scenes) {
    if (process.argv[3] && !process.argv[3].split(',').includes(sc[0])) continue
    const report = await page.evaluate(([name, x, z, a, pitch]) => {
      document.querySelectorAll('dialog[open]').forEach((d) => d.close())
      game.restart()
      if (['range', 'ads', 'fire'].includes(name)) game.training()
      const { b, p, q } = game
      p.place(x, z, a, pitch)
      if (['depot', 'stealth', 'lab', 'port', 'journal'].includes(name)) {
        q.s.hired = true
        q.s.worker = true
        q.s.log = true
        q.s.warning = true
      }
      if (
        ['depot', 'stealth', 'lab', 'port', 'range', 'ads', 'fire'].includes(
          name,
        )
      )
        b.slot = 1
      game.tick(0.47)
      if (name === 'ads') {
        b.aim = true
        game.tick(0.41)
      }
      if (name === 'fire') {
        b.press()
        game.tick(0.026)
      }
      if (name === 'dialog') {
        game.use()
        ui.dialogue()
      }
      if (name === 'journal') ui.journal()
      game.until = 0
      ui.play(true)
      document.getElementById('meter').hidden = true
      engine.draw(0.09)
      ui.paint()
      const { calls, triangles } = engine.renderer.info.render
      return [
        game.nearby,
        calls,
        triangles,
        p.clear(x, z, 1.76, undefined, 0.28),
        engine.renderer.getContext().getError(),
      ]
    }, sc)
    await page.screenshot({
      path: out + '/' + sc[0] + '.jpg',
      type: 'jpeg',
      quality: 94,
      timeout: 85000,
    })
    console.log(sc[0], report)
  }
} finally {
  await browser.close()
}
