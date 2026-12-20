import { Engine, defaults, presets, type Options } from '../render/engine'
const el = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T
const input = (id: string) => el<HTMLInputElement>(id)
const key = 'neon-district-v1'
export function preferences() {
  const settings = { ...defaults }
  try {
    const cache = JSON.parse(localStorage.getItem(key) || '{}')
    const q =
      Number.isInteger(cache.quality) && presets[cache.quality]
        ? cache.quality
        : 2
    Object.assign(settings, presets[q], { quality: q })
    if (cache.fov >= 48 && cache.fov <= 100) settings.fov = +cache.fov
    if (cache.sensitivity >= 0.2 && cache.sensitivity <= 3)
      settings.sensitivity = +cache.sensitivity
    for (const name of flags)
      if (typeof cache[name[0]] == 'boolean') settings[name[0]] = cache[name[0]]
  } catch {
    /* File origins can disable localStorage. */
  }
  return settings
}
const flags = [
  ['reflections', 'Отражения'],
  ['shadows', 'Мягкие тени'],
  ['ao', 'Окклюзия'],
  ['bloom', 'Свечение'],
  ['rain', 'Дождь'],
  ['steam', 'Пар'],
  ['fog', 'Туман'],
  ['showFPS', 'Счётчик FPS'],
] as const
export function controls(engine: Engine) {
  const o: Options = engine.settings,
    p = engine.world.player,
    canvas = engine.renderer.domElement
  const hud = el('hud'),
    menu = el<HTMLDialogElement>('settings')
  let dragging = false,
    hidden = false,
    active = false
  function sync() {
    el<HTMLSelectElement>('quality').selectedIndex = o.quality
    input('fov').value = String(o.fov)
    input('sensitivity').value = String(o.sensitivity)
    el('angle').textContent = o.fov + '°'
    el('sens').textContent = o.sensitivity.toFixed(2) + '×'
    el('meter').hidden = !o.showFPS
    for (const [k] of flags) input(k).checked = o[k]
    try {
      localStorage.setItem(key, JSON.stringify(o))
    } catch {}
  }
  for (const [name, title] of flags) {
    const label = document.createElement('label')
    const box = document.createElement('input')
    box.type = 'checkbox'
    box.id = name
    label.append(title, box)
    menu.querySelector('.toggles')!.append(label)
    box.onchange = () => {
      o[name] = box.checked
      sync()
    }
  }
  el<HTMLSelectElement>('quality').onchange = () => {
    o.quality = el<HTMLSelectElement>('quality').selectedIndex
    Object.assign(o, presets[o.quality])
    sync()
    engine.resize()
  }
  input('fov').oninput = () => {
    o.fov = +input('fov').value
    sync()
    engine.resize()
  }
  input('sensitivity').oninput = () => {
    o.sensitivity = +input('sensitivity').value
    sync()
  }
  const play = (on: boolean) => {
    active = on
    hud.classList.toggle('play', on)
  }
  function toggle() {
    if (menu.open) {
      menu.close()
      return
    }
    p.keys.clear()
    dragging = false
    play(false)
    if (document.pointerLockElement) document.exitPointerLock()
    menu.showModal()
  }
  el('options').onclick = el('back').onclick = el('close').onclick = toggle
  menu.onclose = () => {
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur()
  }
  function lock() {
    if (!canvas.requestPointerLock || menu.open || document.pointerLockElement)
      return
    try {
      canvas.requestPointerLock()?.catch(() => {})
    } catch {
      /* Drag mode stays available. */
    }
  }
  canvas.onpointerdown = (e) => {
    if (menu.open || e.button !== 0) return
    dragging = true
    play(true)
    if (e.pointerType === 'mouse') lock()
    else canvas.setPointerCapture(e.pointerId)
  }
  window.addEventListener('pointerup', () => {
    dragging = false
  })
  document.addEventListener('pointerlockchange', () => {
    dragging = false
    play(!!document.pointerLockElement)
  })
  document.addEventListener('mousemove', (e) => {
    if (!menu.open && (document.pointerLockElement === canvas || dragging))
      p.look(e.movementX, e.movementY, o.sensitivity)
  })
  canvas.onpointermove = (e) => {
    if (e.pointerType === 'touch' && dragging)
      p.look(e.movementX, e.movementY, o.sensitivity * 2)
  }
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    if (e.code === 'Tab' || e.code === 'KeyP') {
      e.preventDefault()
      if (!e.repeat) toggle()
      return
    }
    if (menu.open) return
    if (e.code === 'Escape') play(false)
    if (e.code === 'KeyH' && !e.repeat) {
      hidden = !hidden
      hud.hidden = hidden
    }
    if (['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ShiftLeft'].includes(e.code)) {
      p.keys.add(e.code)
      if (!active) play(true)
    }
  })
  window.addEventListener('keyup', (e) => p.keys.delete(e.code))
  window.addEventListener('blur', () => {
    p.keys.clear()
    dragging = false
    play(false)
  })
  window.addEventListener('resize', () => engine.resize())
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    p.keys.clear()
  })
  canvas.addEventListener('webglcontextrestored', () => {
    engine.shadowReady = false
    engine.resize()
  })
  let frames = 0,
    last = 0
  sync()
  hud.hidden = false
  return {
    paused: () => menu.open,
    count: (time: number) => {
      if (!last) last = time
      frames++
      if (time - last > 800) {
        const hz = (1000 * (frames - 1)) / (time - last)
        el('rate').textContent = hz < 1 ? hz.toFixed(1) : String(Math.round(hz))
        frames = 1
        last = time
      }
    },
  }
}
