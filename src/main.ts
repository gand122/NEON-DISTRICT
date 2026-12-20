import { load } from './render/assets'
import { Engine } from './render/engine'
import { controls, preferences } from './ui/controls'
import './ui/style.css'
async function main() {
  await load()
  const e = new Engine(preferences())
  document.body.prepend(e.renderer.domElement)
  const p = e.world.player,
    ui = controls(e)
  const test = new URLSearchParams(location.search).has('test')
  let before = performance.now()
  function loop() {
    const now = performance.now(),
      dt = Math.min(0.1, (now - before) / 1000)
    before = now
    if (!ui.paused()) p.tick(dt)
    e.draw(dt)
    ui.count(now)
    if (!test) requestAnimationFrame(loop)
  }
  if (test) {
    document.getElementById('hud')!.hidden = true
    Object.assign(window, {
      engine: e,
      pose: (x: number, z: number, yaw: number, pitch: number) => {
        Object.assign(p, {
          x,
          z,
          yaw,
          pitch,
          y: 1.6 + (Math.abs(x) > 4.34 ? 0.145 : 0),
        })
        e.draw(0.01)
      },
    })
  }
  loop()
  document.getElementById('start')!.remove()
}
main().catch((err) => {
  document.getElementById('start')!.textContent =
    'Ошибка запуска. Нужен браузер с WebGL 2. ' + String(err)
  console.error(err)
})
