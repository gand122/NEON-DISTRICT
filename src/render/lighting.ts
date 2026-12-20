import * as T from 'three'
import { paint } from './assets'

export const color = (rgb: number, scale = 1) =>
  new T.Color(rgb).multiplyScalar(scale)
export const u = {
  time: { value: 0 },
  fog: { value: 1 },
  lights: { value: null as T.Texture | null },
  shade: { value: null as T.Texture | null },
  reflectOn: { value: 1 },
  rainOn: { value: 1 },
  shadows: { value: 1 },
  mirror: { value: null as T.Texture | null },
  resolution: { value: new T.Vector2() },
  shadowTex: { value: null as T.DepthTexture | null },
  shadowMatrix: { value: new T.Matrix4() },
  shadowStep: { value: 1 / 2048 },
}
export class Lighting {
  private lamps: {
    x: number
    y: number
    z: number
    rgb: T.Color
    power: number
    radius: number
  }[] = []
  private contacts: number[][] = []
  lamp(
    x: number,
    y: number,
    z: number,
    rgb: number,
    power: number,
    radius = 9,
  ) {
    this.lamps.push({ x, y, z, rgb: color(rgb, power), power, radius })
  }
  contact(x: number, z: number, w: number, d: number, angle = 0, k = 0.85) {
    this.contacts.push([x, z, w, d, angle, k])
  }
  build() {
    // Bounded local light lists for 2 m tiles. Stores position / radius and linear intensity.
    const data = new Float32Array(16 * 16 * 48 * 4)
    for (let j = 0; j < 48; j++)
      for (let i = 0; i < 16; i++) {
        const x = i * 2 - 15,
          z = j * 2 - 47
        const score = (l: (typeof this.lamps)[number]) =>
          l.power / (4 + (l.x - x) ** 2 + (l.z - z) ** 2 + (l.y - 1.6) ** 2)
        const top = this.lamps
          .slice()
          .sort((a, b) => score(b) - score(a))
          .slice(0, 8)
        top.forEach((l, k) =>
          data.set(
            [l.x, l.y, l.z, l.radius, l.rgb.r, l.rgb.g, l.rgb.b, 0],
            ((j * 16 + i) * 16 + k * 2) * 4,
          ),
        )
      }
    u.lights.value = new T.DataTexture(data, 256, 48, T.RGBAFormat, T.FloatType)
    u.lights.value.needsUpdate = true
    u.shade.value = paint('contacts', 768, 2304, (g) => {
      g.fillStyle = 'white'
      g.fillRect(0, 0, 768, 2304)
      g.translate(384, 1152)
      g.scale(24, -24)
      for (const [x, z, w, d, a, k] of this.contacts) {
        g.save()
        g.translate(x, z)
        g.rotate(-a)
        g.fillStyle = 'black'
        for (let i = 0; i < 14; i++) {
          const s = i / 14,
            pad = s * s * Math.min(w + d, 3) * 0.22
          g.globalAlpha = k * (1 - s) * 0.35
          g.beginPath()
          g.roundRect(
            -w / 2 - pad,
            -d / 2 - pad,
            w + 2 * pad,
            d + 2 * pad,
            pad + 0.06,
          )
          g.fill()
        }
        g.restore()
      }
    })
  }
}
