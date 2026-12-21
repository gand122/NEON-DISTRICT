import {
  World,
  PI,
  amber,
  cyan,
  red,
  trim,
  ash,
  black,
  steel,
  ivory,
  yellow,
} from './builder'
import { buildings, billboard } from './blocks'
import { sign, art } from './art'
import { pick, rand } from '../render/assets'
import { extension } from './extension'
import { crossing } from './details'
import { vehicle } from './vehicles'

function bridge(w: World, z: number, h: number, rail: boolean) {
  w.frame(0, z, 0, () => {
    const col = rail ? 0xa9d9cc : 0x606b71
    w.box(0, h, 0, 17, 0.66, 3.8, col, 'wall')
    for (const s of [-1, 1]) {
      w.box(0, h - 0.245, s * 1.83, 16, 0.36, 0.25, trim, 'steel')
      w.line(-8, h - 0.56, s * 1.36, 8, h - 0.56, s * 1.36, 0.174, steel)
      w.line(
        -8,
        h - 0.68,
        s * 1.78,
        8,
        h - 0.68,
        s * 1.78,
        0.086,
        rail ? yellow : ash,
      )
      w.box(0, h + 0.64, s * 1.74, 16, 0.69, 0.32, steel, 'iron')
      for (let i = 0; i < 19; i++) {
        const x = i * 0.8 - 7.2
        w.box(x, h + 1.15, s * 1.84, 0.045, 1.58, 0.074, trim, 'steel')
        w.box(x, h - 0.41, s * 1.68, 0.083, 0.82, 0.92, trim, 'steel')
        if (!rail)
          w.line(
            x,
            h + 0.78,
            s * 1.78,
            x + 0.77,
            h + 1.94,
            s * 1.78,
            0.068,
            ash,
          )
      }
      for (let i = 0; i < 3; i++)
        w.box(0, h + 1.15 + i * 0.39, s * 1.83, 16, 0.066, 0.085, trim, 'steel')
      if (!rail) {
        w.box(0, h + 2.16, 0, 16, 0.55, 4, steel, 'steel')
        w.glow(0, h + 1.85, s * 1.64, 13, 0.075, 0.04, 0x93d9ef, 1.8)
      }
      for (const j of [-1, 1]) {
        w.glow(
          j * 4.86,
          h + 0.35,
          s * 1.958,
          1.89,
          0.081,
          0.082,
          rail ? amber : red,
          4,
        )
        w.glow(j * 5.7, h + 2.05, s * 1.84, 0.111, 0.16, 0.122, red, 5)
      }
      w.box(-0.55, h + 0.14, s * 2.04, 5.51, 1.18, 0.23, black, 'steel')
      const route = rail ? '南港   MINAMI   ↗' : '港北   NORTH   ↑'
      w.panel(
        -0.55,
        h + 0.14,
        s * 2.17,
        5.33,
        1.08,
        sign(
          w,
          route,
          rail
            ? 'SECTOR   07     /     SOUTH   DOCKS'
            : 'TRANSFER    /    LINE   04',
          rail ? 0xafffee : 0xffb863,
        ),
        s > 0 ? 0 : PI,
        0xffffff,
        0.56,
      )
      w.box(s * 5.49, h * 0.46, 0, 0.54, h * 0.91, 1.29, ash, 'wall')
      w.block(s * 5.49, 0, 0.57, 1.34)
      w.line(s * 5.49, h - 2.85, 0, s * 3.86, h - 0.33, 0, 0.23, steel)
      for (let i = 0; i < 5; i++)
        w.box(
          s * 5.49,
          0.47 + i * 0.3,
          0,
          0.571,
          0.146,
          1.32,
          i % 2 ? black : yellow,
        )
      w.glow(s * 3.84, h - 0.39, 0, 2.4, 0.076, 0.52, 0xc3eeff, 5)
      w.lamp(s * 3.84, h - 0.65, 0, 0x89eaff, 58, 11, 2.3)
    }
  })
}
function wire(
  w: World,
  x: number,
  y: number,
  z: number,
  X: number,
  Y: number,
  Z: number,
  sag: number,
  r: number,
) {
  const p = (a: number, b: number, t: number) => a + (b - a) * t
  const h = (t: number) => p(y, Y, t) - 4 * sag * t * (1 - t)
  const sections = 12
  for (let j = 0; j < sections; j++) {
    const t = j / sections,
      b = (j + 1) / sections
    w.line(
      p(x, X, t),
      h(t),
      p(z, Z, t),
      p(x, X, b),
      h(b),
      p(z, Z, b),
      r,
      0x0d1013,
    )
  }
}
function lamp(w: World, s: number, z: number, warm: boolean) {
  const x = s * 4.54,
    col = warm ? 0xffb462 : 0xaff3ff
  w.tube(x, 2.86, z, 0.083, 5.56, steel)
  w.tube(x, 0.71, z, 0.146, 1.33, trim)
  w.tube(x, 0.19, z, 0.237, 0.27, ash)
  w.block(x, z, 0.3, 0.3)
  w.line(x, 5.53, z, x - s * 0.59, 5.98, z, 0.082, steel)
  w.line(x - s * 0.59, 5.98, z, x - s * 2.08, 5.98, z, 0.068, steel)
  w.line(x, 5.03, z, x - s * 1.23, 5.96, z, 0.045, steel)
  w.box(x - s * 2.14, 5.96, z, 1.06, 0.146, 0.41, trim, 'steel')
  w.glow(x - s * 2.14, 5.855, z, 0.945, 0.062, 0.36, col, 8.5)
  w.lamp(x - s * 2.14, 5.67, z, col, 92, 12, 3.24)
  w.box(x, 2.16, z, 0.218, 0.44, 0.238, trim, 'steel')
  for (const y of [0.57, 0.94, 1.38])
    w.tube(x, y, z, 0.152, 0.108, y === 1.38 ? ivory : yellow)
}
function rail(w: World, s: number, z: number) {
  const x = s * 4.52
  w.block(x, z, 0.132, 3.29, 0, 0.42, 1.04, 'steel')
  for (let i = 0; i < 3; i++) {
    const p = z + i * 1.56 - 1.56
    w.tube(x, 0.57, p, 0.048, 0.87, steel)
    w.tube(x, 0.87, p, 0.06, 0.151, yellow)
    w.tube(x, 0.217, p, 0.122, 0.152, trim)
  }
  for (const y of [0.48, 0.99])
    w.line(x, y, z - 1.61, x, y, z + 1.61, 0.045, ash)
  w.box(x, 0.716, z + 0.74, 0.093, 0.423, 1.06, trim)
  for (let j = 0; j < 5; j++)
    w.box(
      x,
      0.716,
      z + 0.36 + j * 0.18,
      0.099,
      0.399,
      0.083,
      yellow,
      'plain',
      0,
      -0.39,
    )
}
function background(w: World) {
  for (const s of [-1, 1]) {
    const z = s * 56
    w.box(-0.9, 35, z, 10.6, 70, 8, 0x819cae, 'windows')
    for (const a of [-1, 1]) {
      w.box(-0.9 + a * 4.62, 36, z, 1.1, 72, 9.3, steel)
      w.glow(-0.9 + a * 4.62, 41, z - s * 4.71, 0.19, 57, 0.16, 0x5cdafa, 2.2)
    }
    for (let i = 0; i < 8; i++) {
      w.box(-0.9, 17 + 7 * i, z, 11.4, 0.74, 9.52, trim)
      w.glow(-0.9, 17.4 + 7 * i, z - s * 4.81, 10.6, 0.16, 0.13, cyan, 2.4)
    }
    w.panel(
      -0.9,
      32,
      z - s * 4.96,
      5.86,
      17,
      sign(w, '南港', 'M I N A M I', 0x66eeff, true),
      s < 0 ? 0 : PI,
    )
  }

  for (let i = 0; i < 65; i++) {
    const s = i % 2 ? 1 : -1,
      z = i < 39 ? rand() * 145 - 73 : s * (64 + rand() * 55)
    const x =
      i < 39
        ? s * ((s > 0 && z > -41 && z < 21 ? 100 : 72) + rand() * 38)
        : rand() * 90 - 45
    const wdt = 8 + rand() * 12,
      d = 9 + rand() * 9,
      h = 22 + rand() * 86
    w.box(
      x,
      h / 2,
      z,
      wdt,
      h,
      d,
      pick([0x98b1c9, 0x87989b, 0x83989f]),
      'windows',
    )
    w.box(x, h + 1, z, wdt * 0.75, 2, d * 0.74, steel, 'steel')
    for (let j = 0; j < 4; j++) {
      const off = rand() * wdt - wdt / 2
      w.box(x + off, h / 2, z, 0.36, h, d + 0.59, trim, 'steel')
    }
    w.box(x, h * 0.72, z, wdt + 0.5, 1.51, d + 0.51, steel)
    w.glow(
      x,
      h * 0.72 + 0.8,
      z,
      wdt + 0.6,
      0.195,
      d + 0.56,
      i % 4 ? cyan : red,
      1.9,
    )
    w.tube(x, h + 4, z, 0.096, 9, steel)
    w.glow(x, h + 8.59, z, 0.36, 0.48, 0.36, red, 6)
  }
  for (const s of [-1, 1]) {
    const z = s * 49
    w.box(s * 6, 16, z, 19, 32, 5, 0xa0c0d0, 'windows')
    w.box(0, 3.8, z, 21, 7.6, 6, ash, 'wall')
    w.frame(0, z - s * 3.11, s < 0 ? 0 : PI, () => {
      w.box(0, 2.5, 0, 11, 5, 0.31, ivory, 'shutter')
      w.panel(
        0,
        5.86,
        0.24,
        7.26,
        1.28,
        sign(w, '07  /  CLOSED', '南港    •    PORT   AUTHORITY', amber),
      )
      w.glow(0, 4.78, 0.28, 10, 0.12, 0.19, red, 3)
      w.lamp(0, 4.5, 1.83, red, 45, 11, 4)
      billboard(w, s < 0 ? 1 : 2, s * 2, 12.51, 0.49, 9.3)
    })
    for (let n = -2; n <= 2; n++) {
      w.prop(
        'concrete_road_barrier_02',
        n * 1.903,
        0,
        s * 42.92,
        1.16,
        PI * (n % 2),
      )
      w.block(n * 1.903, s * 42.92, 1.86, 0.53, 0, 0.8, 1.33)
      w.glow(n * 1.903, 1.34, s * 42.92, 0.17, 0.13, 0.16, amber, 5)
    }
  }
}
export function street() {
  art()
  const w = new World()
  w.panel(0, 0, 0, 8.7, 99, 'road', 0, 0xffffff, 0.43, -PI / 2)
  for (const s of [-1, 1]) {
    w.panel(s * 9.39, 0.146, 0, 10.2, 96, 'walk', 0, 0xe3eff2, 0.78, -PI / 2)
    for (let k = -34; k < 34; k++) {
      w.box(
        s * 4.367,
        0.083,
        k * 1.37,
        0.185,
        0.165,
        1.352,
        pick([0x949692, 0x787e7a, 0x747675]),
        'wall',
      )
      if (Math.abs(k) % 7 === 1) {
        const z = k * 1.37,
          x = s * 4.124
        w.box(x, 0.009, z, 0.302, 0.018, 0.806, black)
        for (let i = 0; i < 12; i++)
          w.box(
            x,
            0.021,
            z - 0.363 + i * 0.065,
            0.29,
            0.02,
            0.026,
            steel,
            'steel',
          )
        if (k % 3) w.vents.push([x, 0.07, z])
      }
      if ((k % 9 === 1 && k !== 28) || k === -6 || k === -18 || k === -28)
        rail(w, s, k * 1.37)
    }
    for (const j of s < 0 ? [38.25, 13.2, -3, -18, -37] : [39, 21, 3, -14, -32])
      lamp(w, s, j, j % 3 === 0)
    for (let j = -2; j < 3; j++) {
      const z = j * 18
      for (let k = 0; k < 3; k++)
        wire(
          w,
          s * (4.68 + k * 0.145),
          6.2,
          z - 9,
          s * (4.68 + k * 0.145),
          6.2,
          z + 9,
          0.47 + rand(),
          0.018 + k * 0.007,
        )
      w.tube(s * 4.75, 3.26, z - 9, 0.079, 6.51, steel)
      w.block(s * 4.75, z - 9, 0.18, 0.18)
      w.box(s * 4.75, 6.2, z - 9, 1.24, 0.088, 0.12, trim)
      if (j % 2 === 0)
        for (let k = 0; k < 5; k++)
          wire(
            w,
            s * 7,
            8.55 + rand(),
            z + 10,
            -s * 7,
            8 + rand() * 1.7,
            z + 5 + k * 0.46,
            1.1 + rand() * 1.75,
            0.016 + rand() * 0.028,
          )
    }
    for (const z of s < 0
      ? [39.1, 19.28, -7.2, -26]
      : [32, 4.85, -31.85, -38]) {
      const x = s * 5.48
      w.fine(() => {
        w.prop(
          'metal_trash_can',
          x,
          0.15,
          z,
          1,
          rand() * 3,
          rand() < 0.5 ? 1 : 0,
        )
        w.block(x, z, 0.59, 0.59, 0, 0.75, 1, 'steel')
        for (let i = 0; i < 3; i++) {
          const dz = z + 0.62 + rand() * 0.47,
            dx = x + s * (rand() - 0.5) * 0.8
          w.prop('trashbag', dx, 0.145, dz, 0.74 + rand() * 0.38, rand() * 6.28)
          w.block(dx, dz, 0.42, 0.42, 0, 0.8, 0.58)
        }
      })
    }
    for (const z of s < 0 ? [13.4, -11.2] : [24.5, -21.6]) {
      const x = s * 5.15
      w.block(x, z, 0.62, 1.73, 0, 0.75, 1.1, 'wood')
      for (let j = 0; j < 5; j++)
        w.box(
          x + (j - 2) * 0.103,
          0.596,
          z,
          0.088,
          0.073,
          1.72,
          0x736158,
          'iron',
        )
      w.box(x + s * 0.286, 0.88, z, 0.09, 0.43, 1.69, steel, 'steel')
      for (const i of [-1, 1])
        w.box(x, 0.343, z + 0.67 * i, 0.53, 0.44, 0.123, steel, 'steel')
    }
  }
  for (const z of [-38.3, 8.4, 25.32]) {
    w.tube(-1.68, 0.009, z, 0.483, 0.015, trim)
    for (const t of [-1, 1])
      for (let i = 0; i < 8; i++)
        w.box(
          -1.68 + t * 0.17,
          0.018,
          z + (i - 3.5) * 0.078,
          0.244,
          0.008,
          0.031,
          steel,
          'steel',
        )
  }
  for (let i = 0; i < 224; i++) {
    const x = pick([-1, 1]) * (3.74 + rand() * 2.75)
    w.fine(() =>
      w.box(
        x,
        Math.abs(x) > 4.34 ? 0.152 : 0.007,
        rand() * 86 - 43,
        0.05 + rand() * 0.117,
        0.007,
        rand() * 0.244,
        pick([ash, trim, 0x9d8d69, 0x683e33]),
        'plain',
        rand() * 6.28,
      ),
    )
  }
  buildings(w)
  background(w)
  vehicle(w, -3.04, 29.3, 0.019, 0x893423, 0)
  vehicle(w, 3.07, 18.83, PI - 0.042, 0x798989, 1)
  vehicle(w, 3.05, -4.2, PI + 0.021, 0x932e22, 2)
  vehicle(w, -3.05, -12, 0.014, 0x445661, 1)
  vehicle(w, 3.06, -26, 0.045, 0xbd8b28, 0)
  vehicle(w, -3.04, -34.54, PI - 0.027, 0x74818a, 2)
  rail(w, 1, 36.4)
  // Crossing service cables and an unlit supply main.
  for (const z of [12, -13, 33]) {
    for (let i = 0; i < 6; i++)
      wire(
        w,
        -7.2,
        8.38 + i * 0.089,
        z - 2.6,
        7.27,
        9.81 + i * 0.206,
        z + 1.6,
        1.38 + rand() * 1.08,
        0.015 + rand() * 0.026,
      )
  }
  crossing(w, -1, 17.74)
  crossing(w, 1, -17.74)
  bridge(w, 9.32, 6.87, true)
  bridge(w, -22.3, 8.13, false)
  extension(w)
  w.finish()
  return w
}
