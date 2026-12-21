import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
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
    offline: true,
    viewport: { width: 800, height: 450 },
  })
  await page.goto(pathToFileURL('NEON-DISTRICT.html').href + '?test')
  await page.waitForFunction(() => window.engine, undefined, { timeout: 90000 })
  const samples = process.env.CITY
    ? [
        ['market', -22.71, 13.85, 1.04, -0.125],
        ['apartment', -47.16, 7.96, 0.97, 0.04],
        ['tunnel', -10.63, 16, -Math.PI / 2, -0.052, -4],
        ['garage', 46.97, 22.94, -1.318, -0.004],
      ].map(([name, ...coords]) => ({ name, coords, q: 2 }))
    : [0, 1, 2].map((q) => ({ q }))
  for (const sample of samples) {
    console.log(
      await page.evaluate(async ({ name, coords, q }) => {
        if (coords) {
          if (name === 'garage') {
            game.p.place(44, 20.13, -Math.PI / 2)
            game.use()
            engine.action.fieldwork.update(game, 1)
          }
          game.p.place(...coords)
          game.tick(0.8)
        }
        const el = document.querySelector('#quality')
        el.selectedIndex = q
        el.dispatchEvent(new Event('change'))
        const gl = engine.renderer.getContext(),
          pix = new Uint8Array(4)
        const frame = () => {
          engine.draw(1 / 60)
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pix)
        }
        frame()
        const t = performance.now()
        for (let i = 0; i < 6; i++) frame()
        const delta = performance.now() - t
        return {
          name,
          quality: q,
          draws: engine.renderer.info.render.calls,
          triangles: engine.renderer.info.render.triangles,
          timePerFrame: Math.round(delta / 6),
          hz: (6000 / delta).toFixed(2),
          error: gl.getError(),
        }
      }, sample),
    )
  }
} finally {
  await browser.close()
}
