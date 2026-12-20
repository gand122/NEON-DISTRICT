import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const root =
  process.env.URL || 'https://gand122.github.io/NEON-DISTRICT/first-contract/'
const opts = process.env.USE_PROXY
  ? { proxy: { server: process.env.HTTPS_PROXY } }
  : {}
const browser = await chromium.launch({
  ...opts,
  args: [
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--no-sandbox',
  ],
})
try {
  fs.mkdirSync('.qa', { recursive: true })
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  page.setDefaultTimeout(120000)
  const errors = [],
    network = []
  page.on('response', (resp) => {
    if (resp.url().startsWith('http')) network.push([resp.status(), resp.url()])
  })
  page.on('pageerror', (err) => errors.push(String(err)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200))
  })
  const response = await page.goto(root)
  assert.equal(response.status(), 200)
  console.log(await page.title(), network)
  await page.waitForSelector('canvas')
  await page.waitForFunction(() => !document.querySelector('#start'))
  assert.match(await page.locator('#task').innerText(), /Ликой/)
  await page.keyboard.press('j')
  await page.waitForSelector('#book[open]')
  await page.screenshot({ path: '.qa/web.jpg' })
  assert.ok((await page.locator('#leads button').count()) >= 2)
  console.log('Journal', await page.locator('#leads').innerText())
  assert.deepEqual(errors, [])
  assert.ok(network.every(([status]) => status === 200))
  console.log('OK', network)
} finally {
  await browser.close()
}
