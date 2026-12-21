import { Space, clamp, level as surface } from './space'
export class Player extends Space {
  x = -0.18
  z = 40.4
  y = 1.6
  yaw = 0.006
  pitch = 0.12
  feet = 0
  vy = 0
  crouch = false
  onGround = true
  jump = false
  speed = 0
  pace = 0
  hp = 100
  keys = new Set<string>()
  look(dx: number, dy: number, s: number) {
    this.yaw -= dx * 0.0017 * s
    this.pitch = clamp(this.pitch - dy * 0.0017 * s, -1.48, 1.48)
  }
  place(x: number, z: number, yaw = 0, pitch = 0, feet = 0) {
    this.x = x
    this.z = z
    this.yaw = yaw
    this.pitch = pitch
    this.vy = 0
    this.speed = 0
    this.jump = false
    this.onGround = true
    this.keys.clear()
    this.feet = surface(x, z, feet)
    this.crouch = !this.clear(x, z, 1.76, this.feet, 0.28)
    this.y = this.feet + (this.crouch ? 1 : 1.6)
  }
  tick(dt: number, aiming = false) {
    const steps = Math.ceil(dt * 120)
    for (let i = 0; i < steps; i++) this.step(dt / steps, aiming)
  }
  private step(dt: number, aim: boolean) {
    const key = (k: string) => +this.keys.has(k)
    const f = key('KeyW') - key('KeyS'),
      r = key('KeyD') - key('KeyA'),
      c = Math.cos(this.yaw),
      s = Math.sin(this.yaw)
    this.crouch =
      !!(key('ControlLeft') || key('ControlRight') || key('KeyC')) ||
      !this.clear(this.x, this.z, 1.76, this.feet, 0.288)
    const h = this.crouch ? 1.18 : 1.76
    const v =
      (dt *
        (this.crouch
          ? 1.8
          : aim
            ? 2.16
            : key('ShiftLeft') || key('ShiftRight')
              ? 5.9
              : 3.34)) /
      Math.max(1, Math.hypot(f, r))
    const ox = this.x,
      oz = this.z
    this.x += (r * c - f * s) * v
    this.z += (-f * c - r * s) * v
    this.slide(this, this.feet, h)
    const base = surface(this.x, this.z, this.feet)
    if (
      base > this.feet + 0.236 ||
      (this.onGround && surface(ox, oz, this.feet) - base > 0.4)
    ) {
      this.x = ox
      this.z = oz
    }
    const moved = Math.hypot(this.x - ox, this.z - oz)
    this.speed = moved / dt
    if (this.onGround) this.pace += moved
    if (this.jump && this.onGround && !this.crouch) {
      this.vy = 5.1
      this.onGround = false
    }
    this.jump = false
    this.vy -= 15.5 * dt
    let next = this.feet + this.vy * dt
    let level = surface(this.x, this.z, this.feet)
    if (this.onGround && this.vy < 0 && Math.abs(level - this.feet) <= 0.21)
      next = level
    for (const b of this.local(this.x, this.z)) {
      const dx = this.x - b.x,
        dz = this.z - b.z
      if (
        Math.hypot(
          Math.max(0, Math.abs(b.c * dx - b.s * dz) - b.w / 2),
          Math.max(0, Math.abs(b.s * dx + b.c * dz) - b.d / 2),
        ) >= 0.288
      )
        continue
      if (b.top <= this.feet + 0.005) level = Math.max(level, b.top)
      if (b.low >= this.feet + h - 0.005 && next + h > b.low) {
        next = b.low - h
        this.vy = 0
      }
    }
    this.onGround = next <= level + 0.001
    this.feet = Math.max(level, next)
    if (this.onGround) this.vy = 0
    this.y +=
      (this.feet + (this.crouch ? 1 : 1.6) - this.y) * (1 - Math.exp(-dt * 22))
  }
}
