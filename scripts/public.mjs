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
  await page.mouse.click(480, 270)
  await page.waitForFunction(() => !!document.pointerLockElement)
  assert.equal(await page.locator('#ammo b').textContent(), '15')
  await page.mouse.down({ button: 'right' })
  await page.waitForSelector('#aim.ads', { state: 'attached' })
  await page.mouse.down()
  await page.mouse.up()
  await page.waitForFunction(
    () => document.querySelector('#ammo b').textContent === '14',
  )
  await page.mouse.up({ button: 'right' })
  console.log('Pointer lock and aiming shot OK')
  await page.keyboard.press('j')
  await page.waitForSelector('#book[open]')
  await page.screenshot({ path: '.qa/web.jpg' })
  assert.ok((await page.locator('#leads button').count()) >= 2)
  console.log('Journal', await page.locator('#leads').innerText())
  await page.keyboard.press('m')
  await page.waitForSelector('#atlas[open]')
  await page.locator('#plan [data-target="bar"]').click()
  await page.waitForSelector('#mapList [data-target="bar"].selected')
  await page.screenshot({ path: '.qa/web-map.jpg' })
  await page.keyboard.press('m')
  await page.waitForSelector('#radar canvas')
  assert.match(await page.locator('#radarMetres').textContent(), /\d+ м/)
  console.log('Map and minimap: selected bar')
  assert.deepEqual(errors, [])
  assert.ok(network.every(([status]) => status === 200))
  console.log('OK', network)
} finally {
  await browser.close()
}
