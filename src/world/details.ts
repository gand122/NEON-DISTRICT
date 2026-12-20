import {
  World,
  PI,
  red,
  trim,
  ash,
  black,
  steel,
  ivory,
  yellow,
} from './builder'
import { sign } from './art'

export function crossing(w: World, s: number, z: number) {
  w.frame(4.53 * s, z, 0, () => {
    w.tube(0, 2.88, 0, 0.088, 5.63, 0x69767b)
    w.tube(0, 0.61, 0, 0.158, 0.96, steel)
    w.block(0, 0, 0.28, 0.28)
    w.line(0, 5.43, 0, -s * 3.13, 5.43, 0, 0.084, steel)
    w.line(0, 4.76, 0, -s * 1.52, 5.43, 0, 0.052, trim)
    for (const [x, y] of [
      [-s * 2.7, 4.99],
      [0, 2.64],
    ]) {
      w.box(x, y, 0, 1.099, 0.461, 0.31, trim, 'steel')
      w.box(x, y + 0.246, 0, 1.14, 0.043, 0.398, ash, 'steel')
      w.line(x, y + 0.21, 0, x, 5.38, 0, 0.04, steel)
      for (const dir of [-1, 1]) {
        for (let k = -1; k <= 1; k++) {
          const on = k === s
          w.tube(
            x + k * 0.335,
            y,
            0.17 * dir,
            0.148,
            0.055,
            black,
            'steel',
            PI / 2,
          )
          w.tube(
            x + k * 0.335,
            y,
            0.206 * dir,
            0.111,
            0.022,
            on ? red : 0x111f20,
            on ? 'lit' : 'glass',
            PI / 2,
            0,
            6,
          )
          w.box(
            x + k * 0.335,
            y + 0.131,
            0.26 * dir,
            0.245,
            0.031,
            0.173,
            trim,
            'steel',
          )
        }
      }
      w.lamp(x + s * 0.335, y, 0.29, red, 2, 2, 1.02)
    }
    w.box(0, 1.51, 0, 0.25, 0.42, 0.26, yellow, 'steel')
    w.box(-s * 1.14, 5.069, 0, 1.41, 0.481, 0.106, steel, 'steel')
    for (const dir of [-1, 1])
      w.panel(
        -s * 1.14,
        5.069,
        dir * 0.061,
        1.36,
        0.452,
        sign(w, '港  07', 'M I N A M I', 0xcaf2ff),
        dir < 0 ? PI : 0,
        0xffffff,
        0.34,
      )
  })
}
export function bar(w: World, x: number, width: number, lamps: boolean) {
  w.fine(() => {
    for (let i = 0; i < 4; i++) {
      const a = x + width * (i / 4 - 0.375)
      w.tube(a, 0.256, 1.22, 0.188, 0.09, black)
      w.tube(a, 0.475, 1.22, 0.049, 0.424, steel)
      w.tube(a, 0.684, 1.22, 0.19, 0.07, 0x85291b)
      w.tube(a, 0.647, 1.22, 0.194, 0.026, black)
      w.block(a, 1.22, 0.38, 0.38, 0, 0.75, 0.73, 'wood')
      for (let j = 0; j < 3; j++) {
        const b = a + j * 0.067 - 0.22
        w.tube(
          b,
          1.113,
          0.659,
          0.029,
          0.198,
          j === 1 ? 0x5c200f : 0x36341a,
          'glass',
        )
        w.tube(b, 1.217, 0.659, 0.021, 0.034, j === 1 ? red : trim)
        w.tube(b, 1.112, 0.659, 0.031, 0.062, lamps ? ivory : yellow)
      }
    }
    w.box(x, 0.65, 0.482, width, 0.61, 0.082, steel, 'iron')
    for (let i = 0; i < 9; i++)
      w.box(
        x + width * (i / 9 - 0.445),
        0.643,
        0.528,
        width / 10,
        0.6,
        0.038,
        trim,
        'steel',
      )
  })
}
export function sidePanels(w: World, x: number, kind: number) {
  w.fine(() => {
    w.box(x, 2.51, 0.313, 0.39, 0.272, 0.25, trim, 'steel')
    w.glow(x, 2.532, 0.444, 0.228, 0.039, 0.023, 0xff7849, 1.86)
    for (let i = 0; i < 5; i++) {
      w.line(
        x + 0.24,
        3.54 + i * 0.066,
        0.195,
        x - 0.87,
        3.54 + i * 0.066,
        0.195,
        0.022,
        i % 2 ? steel : trim,
      )
      w.line(
        x - 0.87,
        3.54 + i * 0.066,
        0.195,
        x - 0.87 - i * 0.067,
        4.26,
        0.195,
        0.022,
        i % 2 ? steel : trim,
      )
    }
    if (kind % 2 === 0) {
      w.panel(
        x,
        3.218,
        0.377,
        1.57,
        0.79,
        'ads' + (kind === 0 ? 2 : kind % 3),
        0,
        0xffffff,
        0.31,
      )
      w.box(x, 3.218, 0.275, 1.64, 0.86, 0.194, trim)
    } else {
      w.box(x, 3.35, 0.134, 1.998, 0.793, 0.251, trim)
      for (let i = 0; i < 11; i++)
        w.box(
          x,
          3.066 + i * 0.058,
          0.274,
          1.764,
          0.027,
          0.064,
          ash,
          'steel',
          0,
          0.273,
        )
    }
  })
}
