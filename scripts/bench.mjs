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
  for (const q of [0, 1, 2]) {
    console.log(
      await page.evaluate(async (q) => {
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
          quality: q,
          draws: engine.renderer.info.render.calls,
          triangles: engine.renderer.info.render.triangles,
          timePerFrame: Math.round(delta / 6),
          hz: (6000 / delta).toFixed(2),
          error: gl.getError(),
        }
      }, q),
    )
  }
} finally {
  await browser.close()
}
