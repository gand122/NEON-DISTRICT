import { chromium } from 'playwright'
import fs from 'node:fs'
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
  const width = Number(process.env.W || 960)
  const p = await browser.newPage({
    viewport: { width, height: Math.round((width * 9) / 16) },
  })
  p.on('pageerror', (err) => console.error(err))
  p.on('console', (m) => {
    if (m.type() !== 'debug') console.log(m.type(), m.text().slice(0, 2000))
  })
  const out = process.argv[2] || '.qa'
  fs.mkdirSync(out, { recursive: true })
  const url = process.env.URL || 'http://localhost:5173/'
  await p.goto(
    (url === 'file' ? pathToFileURL('NEON-DISTRICT.html').href : url) + '?test',
  )
  await p.waitForFunction(() => window.engine, undefined, { timeout: 60000 })
  console.log(
    await p.evaluate(() => [
      engine.hdr,
      engine.renderer.info.render,
      engine.renderer.info.memory,
    ]),
  )
  const views = [
    null,
    [-3.4, 34.8, 0.72, 0.1],
    [-0.24, 21.3, -0.25, 0.25],
    [0.6, 2.1, 3.04, 0.02],
    [2.26, -9.6, -0.41, 0.148],
    [-1.88, -27, 0.13, 0.18],
    [6.3, 7.36, -1.49, 0.07],
    [0.46, -40.2, 3.29, 0.19],
  ]
  for (const i of (process.argv[3] || '012345').split('')) {
    const t = Date.now()
    if (+i) await p.evaluate((pos) => pose(...pos), views[+i])
    await p.screenshot({
      path: out + '/' + i + '.jpg',
      quality: 94,
      type: 'jpeg',
      timeout: 90000,
    })
    console.log(i, Date.now() - t)
  }
} finally {
  await browser.close()
}
