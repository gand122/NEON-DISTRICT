import * as T from 'three'
// HDR softboxes and neon strips reflected by the PBR materials. The street
// shader still uses its own world-space lighting and planar reflections.
let studio: T.DataTexture | undefined
export function reflection() {
  if (studio) return studio
  const w = 256,
    h = 128,
    data = new Uint16Array(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h
      const soft = (a: number, b: number, s: number, t: number) =>
        Math.exp(-((u - a) ** 2 / s + (v - b) ** 2 / t))
      const key =
        soft(0.32, 0.68, 0.007, 0.012) * 3.1 +
        soft(0.77, 0.74, 0.02, 0.004) * 2.1
      const pink = soft(0.54, 0.56, 0.00032, 0.05) * 5
      const teal =
        soft(0.96, 0.54, 0.0006, 0.03) * 5 + soft(0.16, 0.42, 0.001, 0.02) * 2
      const rgb = [
        0.038 + key + 0.92 * pink,
        0.046 + key * 0.99 + teal * 0.82 + pink * 0.08,
        0.079 + key * 1.14 + teal + pink * 0.18,
        1,
      ]
      rgb.forEach(
        (value, i) =>
          (data[(y * w + x) * 4 + i] = T.DataUtils.toHalfFloat(value)),
      )
    }
  studio = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType)
  studio.mapping = T.EquirectangularReflectionMapping
  studio.needsUpdate = true
  return studio
}
