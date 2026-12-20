import { Vector3 } from 'three'
import { type Engine } from '../render/engine'
import type { Game } from '../game/game'
import { spots } from '../game/places'
import { outcomes } from '../game/contract'
import {
  dist,
  clamp,
  district,
  facing,
  floor,
  turn,
  restricted,
  type Point,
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
  let path: Point[] = [],
    last = '',
    when = 0,
    start = { x: 0, z: 0 }
  const v = new Vector3()
  function route() {
    const target = g.q.goal?.[0]
    if (!target || g.b.range) {
      way.hidden = true
      return
    }
    const dest = spots[target]
    if (
      last !== target ||
      g.b.time < when ||
      dist(start, p) > 2.7 ||
      (g.b.time - when > 0.8 && dist(start, p) > 1)
    ) {
      path = g.route()
      last = target
      when = g.b.time
      start = { x: p.x, z: p.z }
    }
    let q: Point = dest,
      length = dist(p, dest)
    if (length > 3 && path.length) {
      q = path[0]
      length = dist(q, p)
      for (let i = 1; i < path.length; i++) {
        length += dist(path[i - 1], path[i])
        if (
          length < 9 &&
          p.visible(p, { ...path[i], y: floor(path[i].x, path[i].z) + 1.08 })
        )
          q = path[i]
      }
    }
    way.hidden =
      (dist(p, dest) < 2.8 && g.nearby === target) ||
      g.b.ads > 0.6 ||
      g.b.danger
    if (way.hidden) return
    const delta = turn(facing(p, q) - p.yaw),
      behind = Math.abs(delta) > 1.53
    v.set(q.x, floor(q.x, q.z) + (q === dest ? 1.98 : 0.88), q.z).project(
      e.camera,
    )
    const x = behind ? (delta > 0 ? -1 : 1) : v.x,
      y = behind ? 0 : v.y
    way.style.left = clamp(50 + 50 * x, 6, 94) + '%'
    way.style.top = clamp(50 - 50 * y, 29, 78) + '%'
    way.className = x < -0.9 ? 'left' : x > 0.9 ? 'right' : ''
    way.querySelector('span')!.textContent = Math.ceil(length) + ' м'
  }
  const text = (node: Element, t: string) => {
    if (node.textContent !== t) node.textContent = t
  }
  return () => {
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
    focus.hidden = !n
    if (n) text(focus.querySelector('b')!, spots[n].name)
    aim.style.setProperty('--size', 5 + b.spread * innerHeight * 0.48 + 'px')
    aim.classList.toggle('ads', b.ads > 0.67)
    aim.hidden = !!b.reload
    confirm.hidden = !b.confirm
    confirm.style.color = b.kill ? '#ff5337' : 'white'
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
}
