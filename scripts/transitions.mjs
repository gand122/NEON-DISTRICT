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
  await page.goto(pathToFileURL('NEON-DISTRICT.html').href + '?test')
  await page.waitForFunction(() => window.engine, undefined, { timeout: 90000 })
  const rows = await page.evaluate(() => {
    const e = engine,
      w = e.world,
      p = w.player,
      gl = e.renderer.getContext(),
      pixel = new Uint8Array(4)
    const rows = []
    p.place(-1, 21.8, Math.PI / 2)
    p.keys.add('KeyW')
    for (let i = 0; i < 13; i++) {
      game.tick(0.5)
      const start = performance.now()
      e.draw(0.5)
      const submitted = performance.now()
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      const done = performance.now()
      if (gl.getError() || !p.hp) throw Error('Transition')
      rows.push({
        x: p.x.toFixed(1),
        cpu: (submitted - start).toFixed(1),
        ms: Math.round(done - start),
        active: w.sectors.filter((s) => s.mesh).length,
        calls: e.renderer.info.render.calls,
      })
    }
    if (p.x > -20) throw Error('Stuck')
    return rows
  })
  console.table(rows)
} finally {
  await browser.close()
}
