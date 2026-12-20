export type Block = {
  x: number
  z: number
  w: number
  d: number
  angle: number
}
export class Player {
  x = -0.18
  z = 40.4
  yaw = 0.006
  pitch = 0.138
  y = 1.6
  keys = new Set<string>()
  blocks: Block[] = []
  block(x: number, z: number, w: number, d: number, angle = 0) {
    this.blocks.push({ x, z, w, d, angle })
  }
  look(dx: number, dy: number, s: number) {
    this.yaw -= dx * 0.0017 * s
    this.pitch = Math.max(-1.48, Math.min(1.48, this.pitch - dy * 0.0017 * s))
  }
  tick(dt: number) {
    const key = (k: string) => +this.keys.has('Key' + k)
    const f = key('W') - key('S'),
      r = key('D') - key('A'),
      c = Math.cos(this.yaw),
      s = Math.sin(this.yaw)
    const steps = Math.max(1, Math.ceil(dt * 60)),
      v =
        (dt * (this.keys.has('ShiftLeft') ? 5.4 : 3.1)) /
        steps /
        Math.max(1, Math.hypot(f, r))
    for (let i = 0; i < steps; i++) {
      this.x += (r * c - f * s) * v
      this.z += (-f * c - r * s) * v
      this.resolve()
    }
    this.y +=
      (1.6 + (Math.abs(this.x) > 4.34 ? 0.145 : 0) - this.y) *
      (1 - Math.exp(-dt * 17))
  }
  // Circle against oriented rectangles, retaining the tangential component of motion.
  resolve() {
    const radius = 0.29
    for (let k = 0; k < 3; k++)
      for (const b of this.blocks) {
        const dx = this.x - b.x,
          dz = this.z - b.z
        if (
          Math.max(Math.abs(dx), Math.abs(dz)) >
          Math.max(b.w, b.d) * 0.72 + radius
        )
          continue
        const c = Math.cos(b.angle),
          s = Math.sin(b.angle)
        const x = c * dx - s * dz,
          z = s * dx + c * dz
        const px = b.w / 2 - Math.abs(x),
          pz = b.d / 2 - Math.abs(z)
        if (px <= -radius || pz <= -radius) continue
        let ax = Math.max(0, -px) * Math.sign(x),
          az = Math.max(0, -pz) * Math.sign(z)
        const len = Math.hypot(ax, az)
        if (len >= radius) continue
        if (len) {
          ax *= radius / len - 1
          az *= radius / len - 1
        } else if (px < pz) ax = (Math.sign(x) || 1) * (radius + px)
        else az = (Math.sign(z) || 1) * (radius + pz)
        this.x += c * ax + s * az
        this.z += c * az - s * ax
      }
    this.z = Math.max(-42.25, Math.min(42.25, this.z))
    this.x = Math.max(-13.4, Math.min(13.4, this.x))
  }
}
