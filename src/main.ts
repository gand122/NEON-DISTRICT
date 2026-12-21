import { prepareAudio } from './game/samples'
import { Game } from './game/game'
import { ActionView } from './render/action'
import { load } from './render/assets'
import { Engine } from './render/engine'
import { controls, preferences } from './ui/controls'
import { spots } from './game/places'
import './ui/style.css'
async function main() {
  await Promise.all([load(), prepareAudio()])
  const e = new Engine(preferences())
  document.body.prepend(e.renderer.domElement)
  const p = e.world.player
  const test = new URLSearchParams(location.search).has('test')
  let storage: Storage | undefined
  try {
    storage = window.localStorage
  } catch {}
  const game = new Game(p, storage)
  if (!test && game.saved) game.load()
  e.action = new ActionView(e.world.scene, game)
  const ui = controls(e, game, test)
  let before = performance.now()
  function loop() {
    const now = performance.now(),
      dt = Math.min(0.1, (now - before) / 1000)
    before = now
    if (!ui.paused() || game.q.dialog) {
      game.tick(dt)
      e.draw(dt)
      ui.count(now)
    }
    if (!test) requestAnimationFrame(loop)
  }
  if (test) {
    Object.assign(window, {
      engine: e,
      game,
      ui,
      spots,
      pose: (x: number, z: number, yaw: number, pitch: number) => {
        p.place(x, z, yaw, pitch)
        e.draw(0.01)
        ui.paint()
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
