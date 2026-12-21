import { landmarks } from '../game/exploration'
import {
  clamp,
  floor,
  inside,
  restricted,
  type Point,
  type Space,
} from '../simulation/space'
import { spots, cast, type Id } from '../game/places'
import { type Game } from '../game/game'
import { type Directions, Guidance } from '../game/guidance'

const aqua = '#62ffdf',
  gold = '#ffd074',
  ink = '#06131b',
  white = '#eafaff'
const width = 120,
  height = 96,
  left = -60,
  top = -50
const buildings = [
  ['ОТЛИВ', -40, 26],
  ['КЛИНИКА', -42, 2],
  ['АРХИВ', 44.5, -35],
  ['ПРОХОДНАЯ', 34, -8],
] as const
const districts = [
  ['Х И Г А С И', -36, -29],
  ['Р Ы Н О К', -33, 21.6],
  ['С Т В О Р', 34, -22],
  ['П О Р Т', 33, 27.1],
  ['М И Н А М И', 0, -2],
] as const
type Ctx = CanvasRenderingContext2D
const canvas = (parent: HTMLElement, label: string) => {
  const c = document.createElement('canvas')
  c.setAttribute('aria-label', label)
  parent.append(c)
  return c
}

// Rasterise only the connected floor on the player's side of the perimeter.
// Body clearance includes the low passage but excludes rooftops and lintels.
function survey(space: Space) {
  const k = 4,
    w = width * k,
    h = height * k
  const cells = new Uint8Array(w * h),
    queue = new Int32Array(w * h)
  let front = 0,
    tail = 0
  const seed = (-top + 40) * k * w - left * k
  queue[tail++] = seed
  cells[seed] = 1
  while (front < tail) {
    const n = queue[front++],
      x = (n % w) / k + left,
      z = Math.floor(n / w) / k + top
    const y = floor(x, z)
    for (const d of [1, -1, w, -w]) {
      const i = n + d
      if (cells[i] || i < 0 || i >= cells.length) continue
      const px = x + (d === 1 ? 1 : d === -1 ? -1 : 0) / k,
        pz = z + (d === w ? 1 : d === -w ? -1 : 0) / k
      if (Math.abs(y - floor(px, pz)) > 0.236) continue
      if (!space.clear(px, pz, 1.18, undefined, 0.29)) {
        cells[i] = 2
        continue
      }
      queue[tail++] = i
      cells[i] = 1
    }
  }
  const tex = document.createElement('canvas')
  tex.width = w
  tex.height = h
  const t = tex.getContext('2d')!
  t.fillStyle = '#111f2a'
  t.fillRect(0, 0, w, h)
  for (let j = 0; j < tail; j++) {
    const n = queue[j],
      i = n % w,
      r = Math.floor(n / w),
      x = i / k + left,
      z = r / k + top
    t.fillStyle = !space.clear(x, z, 1.76, undefined, 0.29)
      ? '#9a87dc'
      : inside(x, z)
        ? '#316769'
        : restricted({ x, z })
          ? '#553440'
          : Math.abs(x) < 4.34
            ? '#416678'
            : '#2d4b5c'
    t.fillRect(i, r, 1, 1)
  }
  const sheet = document.createElement('canvas')
  sheet.width = w * 3
  sheet.height = h * 3
  const c = sheet.getContext('2d')!
  c.scale(k * 3, k * 3)
  c.translate(-left, -top)
  c.drawImage(tex, -60 - 0.125, -50 - 0.125, width, height)
  const line = (
    x: number,
    z: number,
    X: number,
    Z: number,
    color: string,
    size = 0.1,
  ) => {
    c.strokeStyle = color
    c.lineWidth = size
    c.beginPath()
    c.moveTo(x, z)
    c.lineTo(X, Z)
    c.stroke()
  }
  for (let x = -60; x <= 60; x += 5) line(x, top, x, 46, '#86bbcb1c')
  for (let z = top; z <= 46; z += 5) line(-60, z, 60, z, '#86bbcb1c')
  for (const s of [-1, 1]) {
    line(4.34 * s, -42, 4.34 * s, 42, '#93b7c98a', 0.19)
    line(0.14 * s, -42, 0.14 * s, 42, '#b3d2e672', 0.1)
    for (const z of [-17.74, 17.74])
      for (let i = -5; i <= 5; i++)
        line(i * 0.72, z - 0.83, i * 0.72, z + 0.83, '#b4d2da50', 0.32)
  }
  for (const b of space.blocks) {
    const y = floor(b.x, b.z)
    if (b.top <= y + 0.005 || b.low >= y + 1.18 || b.x > 60) continue
    c.save()
    c.translate(b.x, b.z)
    c.rotate(-b.angle)
    const high = b.top > 2.65
    c.fillStyle = high ? '#0c1822' : '#152534'
    c.strokeStyle = high ? '#6e98aa' : '#527991'
    c.lineWidth = high ? 0.16 : 0.11
    c.fillRect(-b.w / 2, -b.d / 2, b.w, b.d)
    c.strokeRect(-b.w / 2, -b.d / 2, b.w, b.d)
    if (high && b.w * b.d > 8) {
      c.beginPath()
      c.rect(-b.w / 2, -b.d / 2, b.w, b.d)
      c.clip()
      for (let i = -(b.w + b.d); i < b.w + b.d; i += 1.36)
        line(i, -b.d / 2, i + b.d, b.d / 2, '#83adc326', 0.12)
    }
    c.restore()
  }
  for (const [, x, z] of buildings) line(x - 1, z, x + 1, z, aqua, 0.44)
  line(51.1, -8, 55.8, -8, '#ccb5ff', 0.7)
  return sheet
}
function symbol(ctx: Ctx, x: number, y: number, goal: boolean, size: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = ink
  ctx.lineWidth = 2
  ctx.strokeStyle = goal ? gold : '#b4e9ff'
  if (goal) {
    ctx.rotate(Math.PI / 4)
    ctx.shadowBlur = 8
    ctx.shadowColor = '#ffad41af'
    ctx.fillRect(-size, -size, size * 2, size * 2)
    ctx.strokeRect(-size, -size, size * 2, size * 2)
    ctx.fillStyle = gold
    ctx.fillRect(-size * 0.43, -size * 0.43, size * 0.86, size * 0.86)
  } else {
    ctx.beginPath()
    ctx.arc(0, 0, size, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = white
    ctx.beginPath()
    ctx.arc(0, -size * 0.32, size * 0.33, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(0, size * 0.64, size * 0.58, Math.PI, 0)
    ctx.fill()
  }
  ctx.restore()
}
const byId = (s: string) => document.getElementById(s)!
export class Cartography {
  private sheet: HTMLCanvasElement
  private mini = canvas(
    byId('radarView'),
    'Мини-карта с маршрутом и направлением взгляда',
  )
  private plan = canvas(byId('plan'), 'План улиц и проходов')
  private openDoor = false
  private previous = ''
  private list = byId('mapList')
  private buttons = new Map<Id, HTMLButtonElement>()
  constructor(
    private game: Game,
    private navigation: Guidance,
  ) {
    this.sheet = survey(game.p)
    this.openDoor = game.explored.release
    new ResizeObserver(() => {
      if (this.plan.clientWidth) this.large()
    }).observe(byId('plan'))
  }
  update(route?: Directions) {
    const { p, b } = this.game
    byId('radar').hidden = b.range
    if (b.range) return
    const status = route
      ? route.arrived
        ? 'На месте'
        : Math.ceil(route.metres) + ' м'
      : this.game.q.goal
        ? 'Нет пути'
        : 'Свободно'
    const hash = [
      this.mini.clientWidth,
      p.x.toFixed(2),
      p.z.toFixed(2),
      p.yaw.toFixed(3),
      route?.id,
      p.feet < -0.3,
      this.game.explored.release,
      ...landmarks.map((l) => this.game.explored[l.place]),
      status,
    ].join('/')
    if (hash === this.previous) return
    this.previous = hash
    byId('radarMetres').textContent = status
    this.draw(this.mini, false, route)
  }
  open() {
    const { q } = this.game
    this.list.replaceChildren()
    for (const button of this.buttons.values()) button.remove()
    this.buttons.clear()
    for (const [id, title] of q.leads) {
      if (this.buttons.has(id)) continue
      const spot = spots[id]
      const btn = document.createElement('button')
      btn.dataset.target = id
      const name = document.createElement('strong')
      name.textContent = spot.name
      const desc = document.createElement('span')
      desc.textContent = title
      btn.append(name, desc)
      this.list.append(btn)
      const point = document.createElement('button')
      point.dataset.target = id
      point.classList.toggle('contact', spot.npc >= 0)
      point.title = spot.name + ' · ' + title
      point.setAttribute('aria-label', point.title)
      point.style.left = ((spot.x - left) * 100) / width + '%'
      point.style.top = ((spot.z - top) * 100) / height + '%'
      byId('plan').append(point)
      this.buttons.set(id, point)
      point.onclick = btn.onclick = () => {
        q.tracked = id
        this.large()
        btn.scrollIntoView({ block: 'nearest' })
      }
    }
    byId('mapTip').textContent = this.buttons.size
      ? 'Выберите цель на плане или в списке.'
      : 'Нет активных целей.'
    this.large()
    this.list.querySelector('.selected')?.scrollIntoView({ block: 'nearest' })
  }
  large() {
    if (!this.plan.clientWidth) return
    const goal = this.game.q.goal?.[0],
      route = this.navigation.get()
    for (const btn of document.querySelectorAll<HTMLButtonElement>(
      '#atlas [data-target]',
    )) {
      const active = btn.dataset.target === goal
      btn.classList.toggle('selected', active)
      btn.setAttribute('aria-pressed', String(active))
      if (btn.parentElement === this.list) {
        btn.querySelector('em')?.remove()
        if (active) {
          const metre = document.createElement('em')
          metre.textContent = route
            ? route.arrived
              ? 'На месте'
              : Math.ceil(route.metres) + ' м'
            : 'Нет пути'
          btn.prepend(metre)
        }
      }
    }
    this.draw(this.plan, true, route)
  }
  private draw(canvas: HTMLCanvasElement, large: boolean, route?: Directions) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    const ratio = Math.max(1.5, Math.min(devicePixelRatio, 2))
    if (
      canvas.width !== Math.round(w * ratio) ||
      canvas.height !== Math.round(h * ratio)
    ) {
      canvas.width = Math.round(w * ratio)
      canvas.height = Math.round(h * ratio)
    }
    const c = canvas.getContext('2d')!,
      { p, b } = this.game
    c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
    c.clearRect(0, 0, w, h)
    const scale = large ? w / width : w / 41
    const x0 = large
      ? left
      : clamp(p.x - w / (2 * scale), left, left + width - w / scale)
    const z0 = large
      ? top
      : clamp(p.z - h / (2 * scale), top, top + height - h / scale)
    const X = (x: number) => (x - x0) * scale,
      Y = (z: number) => (z - z0) * scale
    const explored = this.game.explored
    if (this.openDoor !== explored.release) {
      this.openDoor = explored.release
      this.sheet = survey(p)
    }
    c.drawImage(this.sheet, X(left), Y(top), width * scale, height * scale)
    c.lineJoin = 'round'
    c.lineCap = 'round'
    const label = (
      title: string,
      x: number,
      z: number,
      font: number,
      color: string,
    ) => {
      c.font = 'bold ' + font + 'px Arial'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.lineWidth = 3.4
      c.strokeStyle = '#071720bf'
      c.strokeText(title, x, z)
      c.fillStyle = color
      c.fillText(title, x, z)
    }
    if (large) {
      for (const [name, x, z] of districts) {
        c.save()
        c.translate(X(x), Y(z))
        if (x === 0) c.rotate(-Math.PI / 2)
        label(name, 0, 0, clamp(w / 51, 9, 15), '#adc8d4')
        c.restore()
      }
      const length = 10 * scale
      c.fillStyle = '#d3edf7'
      c.fillRect(13, h - 11, length, 1.6)
      c.fillRect(13, h - 15, 1.5, 5)
      c.fillRect(12 + length, h - 15, 1.5, 5)
      label('10 м', 13 + length * 0.5, h - 22, 10, white)
    }
    for (const [name, x, z] of buildings) {
      const y =
        Y(z) +
        (z === 26 ? -8 : z === -35 ? (large ? 8 : -9) : z === -8 ? -10 : 11)
      label(
        name,
        X(x) + (large && z === -8 ? 12 : 0),
        y,
        large ? clamp(w / 62, 8, 12) : 9,
        aqua,
      )
    }
    const underground = p.feet < -0.3
    if (underground || (explored.west && explored.east)) {
      c.save()
      c.beginPath()
      c.moveTo(X(-29), Y(16))
      c.lineTo(X(29), Y(16))
      c.strokeStyle = underground ? '#09232ef2' : '#08232ea4'
      c.lineWidth = scale * 3
      c.stroke()
      c.strokeStyle = '#7edff5'
      c.setLineDash([6, 4])
      c.lineWidth = 1.6
      c.stroke()
      c.restore()
    }
    for (const l of landmarks) {
      if (!explored[l.place]) continue
      const x = X(l.x),
        y = Y(l.z)
      c.fillStyle = '#06131b'
      c.fillRect(x - 4, y - 4, 8, 8)
      c.strokeStyle = aqua
      c.lineWidth = 1.55
      c.strokeRect(x - 3.5, y - 3.5, 7, 7)
      label(
        l.name,
        x + (l.place === 'shop' ? 6 : 0),
        y + (['home', 'west', 'east'].includes(l.place) ? -11 : 12),
        large ? clamp(w / 62, 8, 12) : 9,
        aqua,
      )
    }
    if (route) {
      const path = route.path
      c.beginPath()
      for (const q of path) c.lineTo(X(q.x), Y(q.z))
      c.lineWidth = large ? 5 : 4
      c.strokeStyle = '#100e0aab'
      c.stroke()
      c.lineWidth = large ? 2.7 : 2
      c.strokeStyle = gold
      c.stroke()
      if (path.length > 1) {
        const end = path[path.length - 1],
          dest = spots[route.id]
        c.fillStyle = gold
        c.beginPath()
        c.arc(X(end.x), Y(end.z), 2.6, 0, Math.PI * 2)
        c.fill()
        // The line stops at the interaction spot. The diamond marks the subject.
        if (
          !large &&
          (X(dest.x) < 10 ||
            Y(dest.z) < 10 ||
            X(dest.x) > w - 10 ||
            Y(dest.z) > h - 10)
        ) {
          let prev = path[0]
          for (const node of [...path.slice(1), dest]) {
            const x = X(node.x),
              z = Y(node.z)
            if (x < 10 || x > w - 10 || z < 10 || z > h - 10) {
              const dx = x - X(prev.x),
                dz = z - Y(prev.z)
              const t = Math.min(
                dx
                  ? (dx > 0 ? w - 10 - X(prev.x) : 10 - X(prev.x)) / dx
                  : Infinity,
                dz
                  ? (dz > 0 ? h - 10 - Y(prev.z) : 10 - Y(prev.z)) / dz
                  : Infinity,
              )
              symbol(c, X(prev.x) + dx * t, Y(prev.z) + dz * t, true, 5)
              break
            }
            prev = node
          }
        }
      }
    }
    cast.forEach((_, i) => {
      const a = b.people[i]
      symbol(c, X(a.x), Y(a.z), false, large ? 6 : 5)
    })
    const px = X(p.x),
      py = Y(p.z)
    c.save()
    c.translate(px, py)
    c.rotate(-p.yaw)
    const r = large ? 36 : 32,
      gradient = c.createLinearGradient(0, 0, 0, -r)
    gradient.addColorStop(0, '#57ffeebb')
    gradient.addColorStop(1, '#45fff200')
    c.fillStyle = gradient
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(-r * 0.64, -r)
    c.lineTo(r * 0.64, -r)
    c.fill()
    c.lineWidth = 3
    c.strokeStyle = ink
    c.fillStyle = aqua
    c.beginPath()
    c.moveTo(0, -10)
    c.lineTo(7, 7)
    c.lineTo(0, 4)
    c.lineTo(-7, 7)
    c.closePath()
    c.stroke()
    c.fill()
    c.restore()
    if (!large && route) {
      const q = spots[route.id],
        x = X(q.x),
        z = Y(q.z)
      if (
        x >= 10 &&
        z >= 10 &&
        x <= w - 10 &&
        z <= h - 10 &&
        Math.hypot(x - px, z - py) > 10
      )
        symbol(c, x, z, true, 5)
    }
  }
}
