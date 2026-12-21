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
  const p = await browser.newPage({
    offline: true,
    viewport: { width: 720, height: 405 },
  })
  await p.goto(pathToFileURL('NEON-DISTRICT.html').href + '?test')
  await p.waitForFunction(() => window.engine, undefined, { timeout: 60000 })
  console.log(
    await p.evaluate(() => {
      const gl = engine.renderer.getContext(),
        w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight
      const read = () => {
        const pix = new Uint8Array(w * h * 4)
        engine.draw(0)
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pix)
        return pix
      }
      const baseline = read(),
        diff = {}
      for (const state of [
        'reflections',
        'shadows',
        'ao',
        'bloom',
        'rain',
        'steam',
        'fog',
      ]) {
        engine.settings[state] = false
        const pix = read()
        engine.settings[state] = true
        let different = 0
        for (let i = 0; i < pix.length; i += 4)
          if (
            Math.abs(pix[i] - baseline[i]) +
              Math.abs(pix[i + 1] - baseline[i + 1]) +
              Math.abs(pix[i + 2] - baseline[i + 2]) >
            3
          )
            different++
        diff[state] = different
      }
      if (gl.getError() || Object.values(diff).some((n) => !n))
        throw Error(JSON.stringify(diff))
      return diff
    }),
  )
} finally {
  await browser.close()
}
