import { discoveries } from '../game/exploration'
import { feedbackTime } from '../game/weapons'
import { spots } from '../game/places'
import { Vector3 } from 'three'
import { type Engine } from '../render/engine'
import type { Game } from '../game/game'
import { Guidance } from '../game/guidance'
import { Cartography } from './cartography'
import { outcomes } from '../game/contract'
import {
  clamp,
  district,
  facing,
  level,
  turn,
  restricted,
} from '../simulation/space'
const find = (selector: string) =>
  document.querySelector<HTMLElement>(selector)!
export function hudView(e: Engine, g: Game) {
  const p = g.p,
    way = find('#way'),
    aim = find('#aim'),
    health = find('#health .bar i'),
    ammo = find('#ammo .bar i')
  const key = find('#objective kbd')
  const task = find('#task'),
    mission = find('#mission'),
    zone = find('#zone'),
    weapon = find('#weapon'),
    confirm = find('#confirm')
  const focus = find('#focus'),
    notice = find('#toast'),
    sense = find('#sense'),
    blood = find('#blood')
  const hp = find('#health b'),
    mag = find('#ammo b'),
    stock = find('#ammo span')
  const navigation = new Guidance(g),
    map = new Cartography(g, navigation)
  const v = new Vector3()
  function route() {
    const nav = navigation.get()
    map.update(nav)
    way.hidden = !nav || (nav.arrived && g.nearby === nav.id)
    if (!nav || way.hidden) return
    const { next: q, metres, arrived } = nav
    const angle = turn(facing(p, q) - g.b.yaw),
      behind = Math.abs(angle) > Math.PI / 2
    v.set(q.x, level(q.x, q.z, p.feet) + (arrived ? 1.52 : 0.82), q.z).project(
      e.camera,
    )
    const x = behind ? (angle > 0 ? -1 : 1) : v.x
    const edge = behind || Math.abs(x) > 0.89
    let y = edge ? 53 : clamp(50 - 50 * v.y, 30, 77)
    const pos = clamp(50 + 50 * x, 5, 95)
    // Keep the sight and interaction text clear even while aiming.
    if (!edge && Math.abs(pos - 50) < 6 && Math.abs(y - 50) < 10) y = 39
    if (!edge && g.nearby && Math.abs(pos - 50) < 12 && Math.abs(y - 64) < 7)
      y = 74
    way.className = edge ? (x < 0 ? 'left' : 'right') : ''
    way.classList.toggle('behind', behind)
    way.style.left = pos + '%'
    way.style.top = y + '%'
    way.querySelector('span')!.textContent = arrived
      ? g.b.danger
        ? 'Цель'
        : 'Рядом'
      : Math.ceil(metres) + ' м'
  }
  const text = (node: Element, t: string) => {
    if (node.textContent !== t) node.textContent = t
  }
  const paint = () => {
    const { b, q } = g,
      n = g.nearby
    text(key, b.range ? 'Esc' : 'J')
    text(
      mission,
      b.range
        ? 'Тир  /  07'
        : q.s.ending
          ? 'Контракт закрыт'
          : 'Последняя смена',
    )
    text(
      task,
      b.range
        ? 'Попадания   ' + b.hits + ' / ' + b.shots
        : q.goal?.[1] || outcomes[q.s.ending],
    )
    text(zone, district(p))
    text(hp, String(p.hp))
    health.style.width = p.hp + '%'
    health.style.background = p.hp < 32 ? '#ff5a47' : ''
    text(
      weapon,
      b.reload
        ? 'Перезарядка'
        : !b.ammo[b.slot]
          ? 'R  /  Зарядить'
          : b.gun.name,
    )
    text(mag, String(b.ammo[b.slot]).padStart(2, '0'))
    text(stock, '/ ' + (b.range ? '∞' : b.reserve[b.slot]))
    ammo.parentElement!.style.setProperty('--seg', 100 / b.gun.mag + '%')
    ammo.style.width =
      (b.reload ? 1 - b.reload / b.gun.reload : b.ammo[b.slot] / b.gun.mag) *
        100 +
      '%'
    const item = g.inspect
    focus.hidden = !n && !item
    if (item || n)
      text(
        focus.querySelector('b')!,
        item ? discoveries[item].name : spots[n!].name,
      )
    const pop = Math.max(0, 1 - b.shotAge / 0.114)
    aim.style.setProperty(
      '--size',
      5 +
        b.spread * innerHeight * 0.48 +
        pop ** 2 * (b.gun.automatic ? 3 : 6) +
        'px',
    )
    aim.style.setProperty('--hip', String(1 - b.ads))
    aim.classList.toggle('ads', b.ads > 0.67)
    aim.hidden = !!b.reload
    confirm.hidden = !b.confirm
    if (b.confirm) {
      const life = b.confirm / feedbackTime
      confirm.dataset.result = b.result
      confirm.style.opacity = String(Math.min(1, life * 2))
      confirm.style.transform =
        'translate(-50%, -50%) scale(' + (0.83 + 0.47 * life ** 4) + ')'
    }
    blood.style.opacity = String(Math.max(b.hurt * 2, p.hp < 25 ? 0.31 : 0))
    const seen = b.guards.some((a) => a.hp && a.seen)
    text(
      sense,
      b.danger
        ? seen
          ? 'Тревога  /  контакт'
          : 'Тревога  /  поиск'
        : restricted(p) && !b.standDown && !b.pass
          ? b.guards.some((a) => a.noticed > 0)
            ? 'Вас замечают'
            : 'Закрытая зона'
          : '',
    )
    text(
      notice,
      p.x > 49 && Math.abs(p.z + 8) < 3 && !p.crouch
        ? 'C   /   Присядьте под балкой'
        : b.time < g.until
          ? g.notice
          : '',
    )
    route()
  }
  return { paint, map, navigation }
}
