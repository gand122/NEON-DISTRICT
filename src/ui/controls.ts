import { Game } from '../game/game'
import { Soundscape } from '../game/sound'
import { spots } from '../game/places'
import { outcomes } from '../game/contract'
import portrait from '../assets/faces.webp?url'
import { hudView } from './hud'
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
    if (Number.isFinite(cache.shake) && cache.shake >= 0 && cache.shake <= 1)
      settings.shake = cache.shake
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
export function controls(engine: Engine, g: Game, test = false) {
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
    input('shake').value = String(Math.round(o.shake * 100))
    el('shakeValue').textContent = input('shake').value + '%'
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
  input('shake').oninput = () => {
    o.shake = +input('shake').value / 100
    sync()
  }
  const play = (on: boolean) => {
    active = on
    hud.classList.toggle('play', on)
  }
  const audio = new Soundscape(p),
    view = hudView(engine, g)
  const box = el<HTMLDialogElement>('dialogue'),
    pause = el<HTMLDialogElement>('pause'),
    book = el<HTMLDialogElement>('book'),
    atlas = el<HTMLDialogElement>('atlas')
  const over = el('play')
  let engaged = false,
    mouseFire = false,
    keyFire = false,
    requesting = false
  let pendingRestart = false,
    wasLocked = false,
    backToPause = false
  const busy = () =>
    menu.open || pause.open || book.open || box.open || atlas.open
  const clear = () => {
    mouseFire = keyFire = false
    g.b.relax()
    dragging = false
  }
  const unlock = () => {
    clear()
    wasLocked = false
    if (document.pointerLockElement) document.exitPointerLock()
  }
  const lock = () => {
    if (
      !canvas.requestPointerLock ||
      busy() ||
      document.pointerLockElement ||
      requesting
    )
      return
    requesting = true
    // A user-initiated Escape can impose a browser cooldown. Keep accepting
    // buttons without a lock, and retry on the next canvas gesture.
    try {
      canvas
        .requestPointerLock()
        ?.then(() => {
          // A very fast release can precede the queued pointerlockchange event.
          if (document.pointerLockElement === canvas && !busy())
            wasLocked = true
        })
        .catch(() => {
          requesting = false
        })
    } catch {
      requesting = false
    }
  }
  document.addEventListener('pointerlockerror', () => {
    requesting = false
  })
  const hide = () => {
    for (const d of [menu, pause, book, box, atlas]) if (d.open) d.close()
  }
  function resume(capture = true) {
    if (g.q.dialog) g.q.close()
    hide()
    clear()
    play(true)
    if (capture && engaged) lock()
    paint()
  }
  function stop() {
    hide()
    unlock()
    pendingRestart = false
    const dead = !p.hp
    pause.querySelector('h1')!.textContent = dead ? 'Сигнал потерян' : 'Пауза'
    el('resume').hidden = dead
    el('journal').hidden = dead || g.b.range
    el<HTMLButtonElement>('restore').disabled = !g.saved || g.b.range
    el<HTMLButtonElement>('save').disabled = !g.safe
    el<HTMLButtonElement>('practice').disabled = !g.safe && !g.b.range
    el('practice').textContent = g.b.range
      ? 'Выйти из тира'
      : 'Разработчик · Тир'
    el('restart').textContent = 'Начать контракт заново'
    el('reason').textContent =
      !g.safe && !dead && !g.b.range
        ? 'Сохранение и тир доступны в безопасном месте.'
        : ''
    pause.showModal()
    paint()
  }
  function toggle() {
    if (menu.open) {
      menu.close()
      if (backToPause) stop()
      else resume()
      return
    }
    if (box.open || book.open || atlas.open) return
    backToPause = pause.open
    hide()
    unlock()
    menu.showModal()
    paint()
  }
  function buttons(id: string, labels: string[], action: (i: number) => void) {
    const list = el(id)
    list.replaceChildren()
    labels.forEach((s, i) => {
      const b = document.createElement('button')
      b.textContent = s
      if (id === 'answers') {
        const number = document.createElement('b')
        number.textContent = '0' + (i + 1)
        b.prepend(number)
      } else if (g.q.goal?.[0] === g.q.leads[i][0]) b.className = 'current'
      b.onclick = () => action(i)
      list.append(b)
    })
  }
  function showMap() {
    if (g.b.range || !p.hp) return
    if (atlas.open) {
      resume()
      return
    }
    hide()
    unlock()
    atlas.showModal()
    view.map.open()
    paint()
  }
  function journal() {
    if (g.b.range || !p.hp) return
    if (book.open) {
      resume()
      return
    }
    hide()
    unlock()
    const { q } = g
    el('cash').textContent = q.s.money + ' ₡'
    el('status').textContent = q.s.ending
      ? 'Итог  /  ' + outcomes[q.s.ending]
      : 'Выберите цель. Метка покажет путь до следующего поворота.'
    buttons(
      'leads',
      q.leads.map(([id, text]) => text + '  ·  ' + spots[id].name),
      (i) => {
        q.tracked = q.leads[i][0]
        resume()
      },
    )
    el('notes').replaceChildren(
      ...q.notes.map((t) => {
        const p = document.createElement('p')
        p.textContent = t
        return p
      }),
    )
    book.showModal()
    paint()
  }
  function choose(i: number) {
    g.q.choose(i)
    dialogue()
  }
  function dialogue() {
    const d = g.q.dialog
    if (!d) {
      resume()
      return
    }
    if (!box.open) {
      unlock()
      box.showModal()
    }
    box.classList.toggle('console', d.npc < 0)
    el('speaker').textContent = d.title
    el('role').textContent = d.role
    el('line').textContent = d.text
    el('photo').style.backgroundImage = 'url(' + portrait + ')'
    el('photo').style.backgroundPosition =
      (d.npc % 3) * 50 + '% ' + Math.floor(d.npc / 3) * 100 + '%'
    buttons(
      'answers',
      d.choices.map(([text]) => text),
      choose,
    )
    box.scrollTop = 0
    paint()
  }
  function paint() {
    if (!p.hp && !busy()) {
      stop()
      return
    }
    hud.hidden = hidden || (test && !active) || busy()
    over.hidden = hud.hidden
    if (!over.hidden) view.paint()
    audio.adjust(busy(), o.rain)
  }
  g.send = (c) => {
    engine.action?.cue(c)
    audio.play(c)
  }
  input('sound').onchange = () => {
    audio.enabled = input('sound').checked
    audio.start()
    audio.adjust(busy(), o.rain)
  }
  for (const d of [menu, pause, book, box, atlas])
    d.oncancel = (ev) => {
      ev.preventDefault()
      if (menu.open) toggle()
      else if (p.hp) resume(false)
    }
  el('options').onclick =
    el('back').onclick =
    el('close').onclick =
    el('graphics').onclick =
      toggle
  el('resume').onclick =
    el('bookClose').onclick =
    el('bye').onclick =
      () => resume()
  el('journal').onclick = journal
  el('mapClose').onclick = () => resume()
  el('save').onclick = () => {
    if (g.save()) resume()
  }
  el('restore').onclick = () => {
    if (g.load()) resume()
    else el('reason').textContent = 'Не удалось прочитать сохранение'
  }
  el('practice').onclick = () => {
    if (g.training()) resume()
  }
  el('restart').onclick = () => {
    if (!pendingRestart) {
      pendingRestart = true
      el('restart').textContent = 'Стереть прогресс и начать заново?'
      return
    }
    g.restart()
    resume()
  }
  canvas.oncontextmenu = (e) => e.preventDefault()
  // Pointer events only report the first button down and last button up.
  // Mouse events report each transition, including chords in either order.
  canvas.onmousedown = (e) => {
    if (busy() || !p.hp || (e.button !== 0 && e.button !== 2)) return
    e.preventDefault()
    audio.start()
    const locked = document.pointerLockElement === canvas
    if (locked) wasLocked = true
    const captureOnly = !locked && !engaged && e.button === 0
    engaged = true
    play(true)
    if (!locked) {
      dragging = true
      lock()
    }
    if (e.button === 2) g.b.aim = true
    else if (!captureOnly) {
      mouseFire = true
      g.b.press()
    }
  }
  function releaseMissing(buttons: number) {
    if (!(buttons & 1) && mouseFire) {
      mouseFire = false
      if (!keyFire) g.b.held = false
    }
    if (!(buttons & 2)) g.b.aim = false
    if (!(buttons & 3)) dragging = false
  }
  // A locked browser can report an empty buttons mask on an individual up.
  // Never disengage the other half of an ADS/fire chord on that transition.
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) {
      mouseFire = false
      if (!keyFire) g.b.held = false
    } else if (e.button === 2) g.b.aim = false
    if (!mouseFire && !g.b.aim) dragging = false
  })
  window.addEventListener('pointercancel', clear)
  document.addEventListener('pointerlockchange', () => {
    requesting = false
    dragging = false
    if (document.pointerLockElement === canvas) {
      if (busy()) {
        unlock()
        return
      }
      play(true)
      engaged = wasLocked = true
    } else if (wasLocked && !busy()) stop()
  })
  document.addEventListener('mousemove', (e) => {
    if (!document.pointerLockElement) releaseMissing(e.buttons)
    if (!busy() && (document.pointerLockElement === canvas || dragging))
      p.look(e.movementX, e.movementY, o.sensitivity * (1 - 0.38 * g.b.ads))
  })
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.metaKey) return
    const code = e.code
    if (code === 'Escape') {
      if (!busy() && !document.pointerLockElement && !e.repeat) {
        e.preventDefault()
        stop()
      }
      return
    }
    if (!e.repeat) audio.start()
    if (atlas.open && code === 'Tab') return
    if (
      ['F5', 'F9', 'Tab'].includes(code) ||
      (e.ctrlKey &&
        [
          'KeyW',
          'KeyS',
          'KeyA',
          'KeyD',
          'KeyR',
          'KeyJ',
          'KeyF',
          'KeyH',
          'KeyP',
          'KeyE',
          'Digit1',
          'Digit2',
        ].includes(code))
    )
      e.preventDefault()
    if (code === 'Tab' || code === 'KeyP') {
      if (!e.repeat) toggle()
      return
    }
    if (!e.repeat && box.open && code.startsWith('Digit')) {
      choose(Number(code.slice(5)) - 1)
      return
    }
    if (code === 'KeyM' && !box.open && !menu.open && !e.ctrlKey) {
      if (!e.repeat) showMap()
      return
    }
    if (code === 'KeyJ' && !box.open && !menu.open) {
      if (!e.repeat) journal()
      return
    }
    if (busy()) return
    if (
      [
        'KeyW',
        'KeyS',
        'KeyA',
        'KeyD',
        'ShiftLeft',
        'ShiftRight',
        'ControlLeft',
        'ControlRight',
        'KeyC',
        'Space',
      ].includes(code)
    ) {
      e.preventDefault()
      p.keys.add(code)
      if (!active) play(true)
    }
    if (e.repeat) return
    switch (code) {
      case 'Space':
        p.jump = true
        break
      case 'KeyH':
        hidden = !hidden
        break
      case 'KeyE':
        if (g.use() && g.q.dialog) dialogue()
        break
      case 'KeyR':
        g.b.load()
        break
      case 'Digit1':
      case 'Digit2':
        g.b.select(code === 'Digit1' ? 0 : 1)
        break
      case 'F5':
        g.save()
        break
      case 'F9':
        if (!g.b.range && !g.load()) g.message('Нет сохранения')
        break
      case 'KeyF':
        keyFire = true
        g.b.press()
        break
    }
  })
  window.addEventListener('keyup', (e) => {
    p.keys.delete(e.code)
    if (e.code === 'KeyF') {
      keyFire = false
      if (!mouseFire) g.b.held = false
    }
  })
  function suspend() {
    clear()
    if (active && !busy()) stop()
  }
  window.addEventListener('blur', suspend)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspend()
  })
  window.addEventListener('resize', () => engine.resize())
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    clear()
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
    paused: busy,
    navigation: view.navigation,
    map: view.map,
    play,
    paint,
    dialogue,
    journal,
    stop,
    audio,
    count: (time: number) => {
      paint()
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
