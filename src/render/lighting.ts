import * as T from 'three'
import { paint } from './assets'

export const color = (rgb: number, scale = 1) =>
  new T.Color(rgb).multiplyScalar(scale)
export const u = {
  time: { value: 0 },
  flash: { value: new T.Vector4(0, 0, 0, 0) },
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
    const data = new Float32Array(16 * 96 * 128 * 4)
    for (let j = 0; j < 128; j++)
      for (let i = 0; i < 96; i++) {
        const x = i * 2 - 95,
          z = (j % 64) * 2 - 63
        const score = (l: (typeof this.lamps)[number]) =>
          l.power /
          (4 +
            (l.x - x) ** 2 +
            (l.z - z) ** 2 +
            (l.y - (j >= 64 ? -2 : 1.6)) ** 2)
        const top = this.lamps
          .filter(
            (l) =>
              (j >= 64 ? l.y < 0 : l.y >= 0) &&
              Math.abs(l.x - x) < l.radius + 2 &&
              Math.abs(l.z - z) < l.radius + 2,
          )
          .sort((a, b) => score(b) - score(a))
          .slice(0, 8)
        top.forEach((l, k) =>
          data.set(
            [l.x, l.y, l.z, l.radius, l.rgb.r, l.rgb.g, l.rgb.b, 0],
            ((j * 96 + i) * 16 + k * 2) * 4,
          ),
        )
      }
    u.lights.value = new T.DataTexture(
      data,
      1536,
      128,
      T.RGBAFormat,
      T.FloatType,
    )
    u.lights.value.needsUpdate = true
    u.shade.value = paint('contacts', 3072, 2048, (g) => {
      g.fillStyle = 'white'
      g.fillRect(0, 0, 3072, 2048)
      g.translate(1536, 1024)
      g.scale(16, -16)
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
