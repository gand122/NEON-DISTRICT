import {
  World,
  PI,
  ivory,
  steel,
  ash,
  yellow,
  trim,
  cyan,
  amber,
  black,
} from './builder'
import { sign } from './art'
import { grade, galleryFloor as bed } from '../simulation/levels'

// The stairwells are open to the street. Railings guard three edges of each
// well. Only the short ends are high enough to pass underneath.
export function tunnel(w: World) {
  w.within('shaft', () => {
    for (const s of [-1, 1]) {
      const a = (s * PI) / 2
      for (const z of [14.35, 17.65]) {
        w.box(24 * s, -1.92, z, 10.1, 4.24, 0.14, 0x899190, 'cracks')
        w.block(24 * s, z, 10.1, 0.14, 0, 0.4, 1.3, 'steel', -4)
        for (let i = 0; i < 8; i++) {
          const x = s * (19 + i * 1.41)
          w.box(x, 0.66, z, 0.073, 1.24, 0.084, trim, 'iron')
          w.box(x, 1.1, z, 0.078, 0.15, 0.089, yellow, 'paint')
        }
        for (const y of [0.5, 0.8, 1.27])
          w.line(s * 19, y, z, s * 29, y, z, 0.041, y === 1.27 ? yellow : steel)
        const side = z < 16 ? 1 : -1
        w.line(
          s * 19,
          bed + 1,
          z + side * 0.176,
          s * 29,
          1.1,
          z + side * 0.176,
          0.046,
          steel,
        )
        for (let j = 0; j < 4; j++) {
          const x = 27.8 - j * 2.5
          w.box(
            s * x,
            0.38 - j,
            z + side * 0.078,
            1.8,
            0.082,
            0.024,
            black,
            'iron',
            0,
            0,
            0.386 * s,
          )
          w.glow(
            s * x,
            0.41 - j,
            z + side * 0.1,
            0.43,
            0.075,
            0.016,
            cyan,
            3,
            0,
          )
        }
      }
      for (let j = 0; j < 20; j++) {
        const x = s * (28.75 - j * 0.5),
          y = grade - (j + 1) * 0.2
        w.box(x, y - 0.15, 16, 0.5, 0.3, 3.32, 0x9ca6a3, 'cracks')
        w.box(
          x - s * 0.209,
          y + 0.006,
          16,
          0.056,
          0.014,
          3.29,
          j % 5 === 4 ? yellow : trim,
          'paint',
        )
      }
      w.block(19 * s, 16, 0.14, 3.36, 0, 0.31, 1.36, 'steel', -0.28)
      w.box(19 * s, 0.69, 16, 0.14, 1.29, 3.37, 0x385454, 'sheet')
      w.panel(
        19.08 * s,
        0.79,
        16,
        2.52,
        0.62,
        sign(w, 'Т-4', 'О Б Х О Д   /   П О Л У Н О Ч Ь', amber),
        a,
      )
      for (const z of [14.38, 17.62]) {
        w.box(s * 28.88, 1.61, z, 0.21, 3.13, 0.14, trim, 'steel')
        w.glow(s * 28.88, 1.59, z, 0.23, 0.084, 0.162, cyan, 3)
        w.block(s * 28.88, z, 0.21, 0.15, 0, 0.4, 3.12, 'steel')
      }
      w.box(s * 28.88, 3.06, 16, 0.26, 0.84, 3.46, 0x276162, 'paint')
      w.panel(
        s * 29.018,
        3.06,
        16,
        3.19,
        0.79,
        sign(
          w,
          s < 0 ? 'Т-4    ПОРТ' : 'Т-4    РЫНОК',
          'П Е Ш Е Х О Д Н Ы Й   П Е Р Е Х О Д',
          cyan,
        ),
        a,
      )
      w.glow(s * 28.88, 2.61, 16, 0.25, 0.052, 3.08, cyan, 4)
      w.lamp(s * 28.72, 2.39, 16, cyan, 14, 6, 1)
      w.lamp(s * 24, -0.58, 16, 0x76ceff, 13, 6)
    }
  })
  w.within('underground', () => {
    w.panel(0, bed, 16, 38, 3.34, 'drain', 0, 0xd3d9d8, 1, -PI / 2)
    w.box(0, -0.43, 16, 38, 0.3, 3.5, ash, 'cracks')
    w.block(0, 16, 38, 3.3, 0, 0, -0.28, 'stone', -0.58)
    for (const s of [-1, 1]) {
      const z = 16 + s * 1.65
      w.box(0, -2.2, z, 38, 3.5, 0.18, 0xa3a69d, 'cracks')
      w.block(0, z, 38, 0.31, 0, 0, -0.51, 'stone', -4)
      w.box(0, -3.39, z - s * 0.096, 38, 0.9, 0.027, 0x237476, 'paint')
      w.box(0, -2.86, z - s * 0.103, 38, 0.062, 0.032, 0xdb8d42, 'paint')
      w.box(0, bed + 0.018, z - s * 0.43, 38, 0.034, 0.24, trim, 'iron')
      w.box(0, bed + 0.012, z - s * 0.64, 38, 0.016, 0.045, 0xffcf7c, 'paint')
      for (let i = 0; i < 3; i++) {
        const c = [steel, 0x9e4728, 0x2d98ac][i],
          r = [0.085, 0.137, 0.194][i],
          pz = z - s * (0.23 + 0.36 * i)
        w.line(-19, -0.87, pz, 19, -0.87, pz, r, c, 'steel')
        for (let j = -18; j <= 18; j += 3)
          w.line(
            j - 0.065,
            -0.87,
            pz,
            j + 0.065,
            -0.87,
            pz,
            r + 0.037,
            steel,
            'steel',
          )
      }
      for (let i = 0; i < 4; i++)
        w.line(
          -19,
          -1.42 - 0.089 * i,
          z - s * 0.16,
          19,
          -1.42 - 0.089 * i,
          z - s * 0.16,
          0.038,
          i === 1 ? yellow : trim,
        )
      for (let x = -18; x <= 18; x += 3) {
        if (!(s === -1 && x === -9))
          w.box(x, -2.23, z - s * 0.152, 0.15, 3.27, 0.14, 0x427175, 'iron')
        w.box(x, -1.18, 16 + s * 0.81, 0.18, 0.11, 1.59, steel, 'steel')
        w.box(
          x,
          -1.4,
          z - s * 0.45,
          0.156,
          0.085,
          0.86,
          ash,
          'iron',
          0,
          s * 0.77,
        )
        w.glow(x, -3.45, z - s * 0.23, 0.094, 0.124, 0.029, amber, 2)
      }
      w.panel(
        17.91 * s,
        -1.66,
        16,
        2.72,
        0.66,
        sign(w, s < 0 ? 'РЫНОК' : 'ПОРТ', 'Т - 4     /     В Ы Х О Д', cyan),
        (-s * PI) / 2,
      )
      w.box(17.94 * s, -1.3, 16, 0.051, 1.43, 3.1, trim, 'iron')
    }
    for (let i = 0; i < 9; i++) {
      const x = 4.5 * (i - 4),
        c = i === 4 || i === 1 ? 0xff963a : 0x84e7ee
      w.box(x, -1.14, 16, 1.74, 0.139, 0.41, trim, 'steel')
      w.glow(x, -1.214, 16, 1.63, 0.042, 0.28, c, 4)
      w.lamp(x, -1.47, 16, c, i === 4 ? 19 : 12, 5.25, 0.78)
    }
    // A high-water stripe, a replacement pump and a service log tell the
    // same story as the unpaid invoice pinned up at the workshop.
    w.box(-9, -2.37, 14.48, 1.67, 1.17, 0.102, 0x554435, 'wood')
    w.panel(
      -9,
      -2.17,
      14.54,
      1.4,
      0.336,
      sign(w, 'ОБХОД', 'Т - 4    /    С М Е Н А   3', amber),
    )
    w.box(-9, -2.56, 14.55, 0.62, 0.37, 0.017, ivory, 'plain')
    for (let j = 0; j < 6; j++)
      w.box(
        -9.04,
        -2.45 - j * 0.04,
        14.56,
        0.45 - (j % 3) * 0.045,
        0.015,
        0.007,
        trim,
      )
    w.prop('portable_generator', 0.76, bed, 14.96, 1.33, 0.08)
    w.prop('plastic_crate_02', -0.34, bed, 14.86, 1.28, -0.11)
    w.block(0.39, 14.93, 2.28, 0.83, 0, 0.56, bed + 0.88, 'steel', bed)
    for (const x of [0.39, 0.94]) {
      w.line(x, -3.32, 14.74, x, -2.36, 14.74, 0.115, 0xaf5838, 'steel')
      w.line(x, -2.36, 14.74, x, -2.36, 14.35, 0.116, 0xb7552d, 'steel')
      w.tube(x, -2.64, 14.74, 0.158, 0.092, steel)
    }
    w.panel(
      2.4,
      -2.32,
      14.48,
      1.83,
      0.455,
      sign(w, 'ПОМПА  04', 'П Р Е Д Е Л   •   1 . 2  М', amber),
    )
    w.box(8.6, bed + 0.339, 17.16, 1.26, 0.68, 0.66, 0x20688c, 'sheet')
    w.box(8.6, bed + 0.682, 17.16, 1.27, 0.033, 0.69, steel, 'iron')
    w.block(8.6, 17.16, 1.26, 0.69, 0, 0.46, bed + 0.71, 'steel', bed)
    w.panel(
      8.6,
      -2.55,
      17.5,
      1.05,
      0.26,
      sign(w, '+  03', 'А П Т Е К А', 0x66ffc7),
      PI,
    )
  })
}
