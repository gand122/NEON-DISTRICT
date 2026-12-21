import { furnishings, apartment, workshop } from './rooms'
import { tunnel } from './tunnel'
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
import { sign } from './art'
import { billboard } from './blocks'
import { vehicle } from './vehicles'
import { rand, pick } from '../render/assets'
import { spots, ids, covers } from '../game/places'
import { floor } from '../simulation/space'

function slab(
  w: World,
  x: number,
  z: number,
  a: number,
  d: number,
  top: number,
  col: number,
  m = 'wall',
  base = 0.14,
) {
  w.box(x, (top + base) / 2, z, a, top - base, d, col, m)
  w.block(
    x,
    z,
    a,
    d,
    0,
    0.81,
    top,
    m === 'wall' ? 'stone' : m === 'plain' ? 'wood' : 'steel',
    base > 0.21 ? base : -1,
  )
}
function board(
  w: World,
  x: number,
  y: number,
  z: number,
  a: number,
  text: string,
  sub: string,
  c: number,
  style = 0,
) {
  w.box(x, y, z, a + 0.15, a * 0.24 + 0.12, 0.16, trim, 'steel')
  w.panel(x, y, z + 0.089, a, a * 0.24, sign(w, text, sub, c, false, style))
  w.lamp(x, y - 0.32, z + 0.49, c, 11, 6, 1.3)
}
function facade(
  w: World,
  x: number,
  z: number,
  rot: number,
  len: number,
  industrial = false,
) {
  w.frame(x, z, rot, () => {
    const n = Math.max(1, Math.round(len / 9)),
      b = len / n
    for (let i = 0; i < n; i++) {
      const dx = b * (i + 0.5) - len / 2,
        h = industrial ? 9 + rand() * 12 : 17 + rand() * 23
      const c = pick([0x777e81, 0xa89b80, 0x787c77, 0x627788])
      const bay = Math.abs(Math.round(x * 1.72 + z * 2.7) + i * 7) % 5
      w.box(
        dx,
        h / 2,
        -1.62,
        b,
        h,
        3.2,
        c,
        bay === 3 ? 'cracks' : bay === 1 ? 'sheet' : 'wall',
      )
      w.box(
        dx,
        2,
        -0.038,
        b - 0.39,
        3.92,
        0.1,
        industrial ? ivory : ash,
        ['shutter', 'sheet', 'cracks', 'wood', 'iron'][bay],
      )
      const levels = Math.floor((h - 4.1) / 9)
      for (let q = 0; q < levels; q++) {
        w.panel(
          dx,
          8.6 + 9 * q,
          0.025,
          b - 0.44,
          8.82,
          bay === 2 || bay === 0 ? 'windows' : 'tile5',
          0,
          industrial ? 0x8ac0d7 : 0xffffff,
        )
        w.box(dx, 4.11 + 9 * q, 0.19, b, 0.236, 0.74, trim, 'steel')
        if (!industrial && (bay === 0 || bay === 3)) {
          const y = 7.21 + q * 9,
            px = dx + (q % 2 ? 1 : -1) * 0.132 * b
          w.box(px, y, 0.61, b * 0.57, 0.21, 1.32, c, 'cracks')
          w.box(px, y + 0.54, 1.23, b * 0.56, 0.73, 0.079, 0x477579, 'sheet')
          w.box(px, y + 1.04, 1.23, b * 0.58, 0.06, 0.085, trim, 'iron')
          for (let j = -2; j <= 2; j++)
            w.box(px + b * 0.137 * j, y + 0.57, 1.27, 0.058, 1, 0.083, steel)
          w.glow(
            px,
            y - 0.12,
            0.51,
            b * 0.39,
            0.051,
            0.056,
            q % 2 ? cyan : amber,
            1.34,
          )
        } else if (industrial && bay % 2 === 0) {
          for (let j = 0; j < 3; j++)
            w.box(
              dx + b * (j * 0.26 - 0.26),
              8.62 + q * 9,
              0.14,
              0.27,
              8.9,
              0.45,
              0xb88541,
              'iron',
            )
        }
      }
      w.box(dx, h - 0.3, 0, b, 0.48, 1.09, steel, 'steel')
      w.tube(dx - b / 2 + 0.24, h * 0.5, 0.204, 0.13, h, steel)
      w.box(dx + b * 0.44, 2, 0.19, 0.52, 4.04, 0.47, c, 'wall')
      w.panel(
        dx - b * 0.34,
        1.57,
        0.026,
        b * 0.23,
        2.77,
        'machinery' + pick([1, 4, 5]),
      )
      w.panel(
        dx + 0.69,
        1.65,
        0.03,
        b * 0.48,
        2.98,
        pick(
          !industrial && bay === 3
            ? ['shops2', 'shops1', 'shops0']
            : bay === 0
              ? ['tile3', 'shutter', 'sheet']
              : industrial
                ? ['tile3', 'machinery1', 'machinery4']
                : ['machinery2', 'machinery5', 'machinery4'],
        ),
      )
      const light = industrial
        ? pick([amber, red, 0x8ddfff])
        : pick([0x8ffaff, 0xff6580, amber])
      if (bay === 1 || bay === 3) {
        w.box(
          dx,
          3.46,
          0.57,
          b * 0.85,
          0.11,
          1.31,
          bay === 3 ? 0xb36436 : 0x436166,
          'sheet',
          0,
          0.18,
        )
        for (let j = -1; j <= 1; j++)
          w.line(
            dx + b * 0.37 * j,
            3.38,
            1.06,
            dx + b * 0.37 * j,
            3.99,
            0.04,
            0.039,
            steel,
          )
        if (bay === 3)
          for (let j = 0; j < 5; j++)
            w.box(
              dx + 0.69 + b * 0.115 * (j - 2),
              1.71,
              0.105,
              0.065,
              3.14,
              0.11,
              trim,
            )
      } else if (bay === 2) {
        for (let j = 0; j < 3; j++)
          w.line(
            dx - b * 0.392 + j * 0.127,
            0.12,
            0.246,
            dx - b * 0.392 + j * 0.127,
            6.42,
            0.246,
            0.059,
            j === 1 ? yellow : steel,
          )
        for (let j = 0; j < 7; j++)
          w.box(
            dx + 0.63,
            3.14 - j * 0.115,
            0.166,
            b * 0.48,
            0.065,
            0.19,
            c,
            'steel',
            0,
            0.3,
          )
      }
      w.glow(
        dx,
        bay % 2 ? 3.29 : 3.68,
        bay % 2 ? 1.14 : 0.37,
        b * (bay === 0 ? 0.73 : 0.4),
        0.057,
        0.21,
        light,
        bay === 2 ? 2 : 4,
      )
      w.lamp(dx, 3.4, 0.84, light, 22, 8)
      w.fine(() => {
        for (const s of bay === 3
          ? []
          : bay === 0
            ? [-1, 1]
            : [bay % 2 ? 1 : -1]) {
          w.box(dx + s * b * 0.32, 4.96, 0.29, 1.28, 1.17, 0.61, ash, 'steel')
          w.panel(dx + s * b * 0.32, 4.96, 0.604, 1.24, 1.12, 'machinery0')
        }
        for (let k = 0; k < 4; k++)
          w.line(
            dx - b / 2,
            4.27 + k * 0.104,
            0.4,
            dx + b / 2,
            4.27 + k * 0.104,
            0.4,
            0.046,
            k ? steel : yellow,
          )
      })
    }
  })
}
function interior(w: World, bar: boolean) {
  const x = bar ? -40 : -42,
    z = bar ? 33 : -4,
    d = bar ? 6 : 5,
    a = bar ? 8 : 7,
    col = bar ? 0xff542e : 0x42ffdb
  w.frame(x, z, bar ? PI : 0, () => {
    // Local +Z points out the open door.
    for (const s of [-1, 1]) {
      slab(w, s * a, 0, 0.32, 2 * d, 4.56, 0x958779)
      slab(w, (s * (a + 1.36)) / 2, d, a - 1.36, 0.34, 4.56, 0x948a7b)
      w.box(s * 1.35, 1.99, d, 0.147, 3, 0.54, trim, 'steel')
      w.glow(s * 1.25, 1.94, d + 0.28, 0.048, 2.64, 0.045, col, 2.5)
      w.glow(s * (a / 2), 3.72, d + 0.36, a - 0.4, 0.066, 0.15, col)
      w.panel(
        s * a * 0.61,
        1.96,
        d + 0.185,
        2.53,
        2.95,
        s < 0 ? 'machinery5' : bar ? 'ads1' : 'machinery1',
      )
      w.box(s * (a - 0.19), 1.01, 0, 0.105, 1.45, d * 2, steel, 'iron')
      for (let j = 0; j < 4; j++)
        w.frame(s * (a - 0.176), d * (j / 2 - 0.75), (-s * PI) / 2, () => {
          w.panel(
            0,
            2.42,
            0.057,
            d * 0.45,
            2.42,
            bar
              ? ['tile0', 'ads3', 'machinery5', 'ads1'][j]
              : j % 2
                ? 'tile2'
                : 'tile4',
          )
          w.glow(0, 3.68, 0.16, d * 0.46, 0.055, 0.05, col)
        })
    }
    slab(w, 0, -d, a * 2, 0.4, 4.56, 0x756253)
    slab(w, 0, d, 2.8, 0.38, 4.62, trim, 'steel', 3.24)
    w.box(0, 0.387, 0, a * 2, 0.478, 2 * d, bar ? 0x867169 : ivory, 'dry')
    slab(w, 0, 0, a * 2 + 0.17, d * 2 + 0.21, 4.72, steel, 'iron', 4.33)
    for (let i = 0; i < 3; i++) {
      const top = 0.146 + (i + 1) * 0.16
      w.box(0, top / 2, d + 1.25 - i * 0.5, 2.67, top, 0.5, ash, 'wall')
      w.glow(0, top - 0.055, d + 1.508 - i * 0.5, 2.4, 0.025, 0.02, col, 1)
    }
    w.box(0, 9.12, -1, a * 2, 9.1, 2 * (d - 1), 0x92a6ab, 'windows')
    for (const j of [-1, 0, 1]) {
      w.panel(
        j * a * 0.625,
        2.34,
        -d + 0.209,
        a * 0.6,
        2.98,
        bar ? 'tile0' : 'tile2',
      )
      w.box(j * a * 0.625, 3.98, 0, 0.12, 0.19, d * 2, trim, 'steel')
      w.glow(
        j * a * 0.625,
        3.873,
        0,
        0.076,
        0.031,
        d * 1.85,
        j === 0 ? col : bar ? 0xffbc56 : 0xb6ffff,
        2.6,
      )
      w.lamp(
        j * a * 0.58,
        3.37,
        0,
        j === 0 ? col : bar ? 0xff9752 : 0xb9edff,
        21,
        8,
      )
    }
    board(
      w,
      0,
      4.55,
      d + 0.39,
      6.48,
      bar ? 'ОТЛИВ' : '✚  ШОВ',
      bar ? 'Б А Р    /    0 7' : 'Э К С Т Р Е Н Н А Я   П О М О Щ Ь',
      col,
    )
    const insideSign = bar ? 'ТЁМНАЯ ВОДА' : 'КЛИНИКА'
    board(
      w,
      0.1,
      3.12,
      -d + 0.43,
      3.91,
      insideSign,
      bar ? 'Ж И В О Й   З В У К' : 'К Р У Г Л О С У Т О Ч Н О',
      col,
    )
    const k = bar ? -2.85 : 2.79
    slab(
      w,
      k,
      -d + 2.7,
      a * 0.99,
      0.88,
      1.54,
      bar ? 0x713b29 : ash,
      bar ? 'plain' : 'steel',
    )
    w.box(
      k,
      1.56,
      -d + 2.7,
      a + 0.25,
      0.13,
      1.06,
      bar ? 0x964e31 : ivory,
      'paint',
    )
    w.glow(k, 1.45, -d + 3.16, a - 0.22, 0.047, 0.044, col, 2.2)
    w.lamp(k, 2.6, -d + 2.2, col, 17, 7, 1.65)
    for (let i = 0; i < 6; i++) {
      const dx = k + a * (i / 6 - 0.42)
      w.line(dx, 4.34, -d + 2.65, dx, 3.36, -d + 2.65, 0.016, black)
      w.tube(dx, 3.25, -d + 2.65, 0.184, 0.22, trim)
      w.tube(
        dx,
        3.116,
        -d + 2.65,
        0.132,
        0.068,
        bar ? 0xffb051 : cyan,
        'lit',
        0,
        0,
        4,
      )
      w.fine(() => {
        for (let j = 0; j < 3; j++) {
          w.tube(
            dx + j * 0.097,
            1.755,
            -d + 2.52,
            0.04,
            0.26,
            bar ? [0x693916, 0x314331, 0x733111][j] : ivory,
            'glass',
          )
          w.tube(dx + j * 0.097, 1.91, -d + 2.52, 0.021, 0.079, ash)
          w.tube(
            dx + j * 0.097,
            1.763,
            -d + 2.52,
            0.042,
            0.087,
            j === 1 ? ivory : yellow,
          )
        }
      })
    }
    if (bar) {
      for (const px of [3.83, 6.31]) {
        w.block(px, 2.85, 1.35, 1.28, 0, 0.81, 1.57, 'wood')
        w.box(px, 1.54, 2.85, 1.39, 0.068, 1.36, 0xbd7745, 'wood')
        w.box(px, 1.479, 2.85, 1.32, 0.068, 1.29, trim, 'steel')
        w.tube(px, 1.046, 2.85, 0.13, 0.85, 0xb15b3e, 'iron')
        w.tube(px, 0.68, 2.85, 0.45, 0.117, steel, 'iron')
        for (const s of [-1, 1]) {
          w.box(
            px + 0.23 * s,
            1.582,
            2.85 + 0.35 * s,
            0.37,
            0.012,
            0.26,
            0x611e26,
            'plain',
            0.14 * s,
          )
          w.tube(
            px + 0.24 * s,
            1.591,
            2.85 + 0.35 * s,
            0.107,
            0.017,
            ivory,
            'paint',
          )
        }
      }
      for (let i = 0; i < 4; i++) {
        const px = -i * 1.56
        w.tube(px, 0.945, -1.94, 0.075, 0.65, steel)
        w.tube(px, 1.26, -1.94, 0.272, 0.144, 0x8f241a, 'paint')
        w.block(px, -1.94, 0.44, 0.44, 0, 0.64, 1.34, 'wood')
      }
      for (const dx of [3.83, 6.31]) {
        w.tube(dx, 1.691, 2.85, 0.07, 0.224, ivory, 'glass')
        w.tube(dx - 0.23, 1.734, 2.88, 0.045, 0.32, 0x405e4e, 'glass')
        w.tube(dx - 0.23, 1.908, 2.88, 0.023, 0.102, 0x678069, 'glass')
        w.tube(dx - 0.23, 1.731, 2.88, 0.048, 0.118, ivory)
        w.line(dx, 4.33, 2.85, dx, 2.8, 2.85, 0.019, black)
        w.tube(dx, 2.73, 2.85, 0.235, 0.221, trim)
        w.tube(dx, 2.61, 2.85, 0.198, 0.039, amber, 'lit', 0, 0, 2.6)
        w.lamp(dx, 2.55, 2.85, amber, 8, 4)
      }
      w.box(5.73, 1.15, 0.42, 1.23, 1, 0.97, 0x672b27, 'paint')
      w.block(5.73, 0.42, 1.23, 0.97, 0, 0.8, 1.65)
    } else {
      slab(w, 5.75, -0.53, 1.43, 2.86, 1.19, ash, 'steel')
      w.box(5.75, 1.32, -0.53, 1.42, 0.27, 2.81, ivory, 'paint')
      w.box(5.75, 1.52, -1.55, 1.14, 0.2, 0.61, 0xb0cccf)
      w.line(4.79, 0.65, -1.4, 4.79, 3.3, -1.4, 0.041, steel)
      w.box(4.79, 2.83, -1.4, 0.39, 0.61, 0.094, 0x61b8a6, 'glass')
      for (let j = 0; j < 3; j++)
        slab(w, -6 + j * 0.76, 3, 0.67, 0.67, 1.06, steel, 'paint')
    }
  })
}
function stall(w: World, x: number, z: number, a: number, i: number) {
  w.frame(x, z, a, () => {
    const col = [0xff6153, amber, 0x5be7ff, 0xfd4986][i % 4]
    if (i === 1) {
      slab(w, 0, 1.08, 5.8, 0.74, 1, steel, 'iron')
      w.box(0, 1.02, 1.08, 5.91, 0.068, 0.77, 0xbb7b39, 'wood')
      for (const x of [-1.52, -0.65, 1.02])
        w.prop('pot_enamel_01', x, 1.056, 1, 1.76, 0.29 + x)
      w.tube(0, 1.086, 1.13, 0.14, 0.062, ivory, 'paint')
      w.tube(0, 1.133, 1.13, 0.098, 0.061, 0x964623)
      w.prop('plastic_crate_02', 2.2, 1.06, 1, 1.11, 0.04)
    } else slab(w, 0, 0, 5.8, 2.9, 1, steel, 'iron')
    if (i === 7)
      w.box(-1.68, 2.88, 2.11, 3.54, 0.073, 1.46, 0x753331, 'sheet', 0, 0.13)
    w.box(0, 1.94, -1.3, 5.7, 2.67, 0.17, trim, 'steel')
    w.block(0, -1.3, 5.7, 0.17, 0, 0.8, 3.28, 'steel')
    for (const j of [-1, 1]) {
      w.panel(
        j * 1.39,
        1.83,
        -1.204,
        2.75,
        2.58,
        ['tile1', 'shops0', 'shops2', 'shops1'][i % 4],
      )
      w.tube(2.81 * j, 1.64, 1.34, 0.066, 3, steel)
      w.block(2.81 * j, 1.34, 0.14, 0.14, 0, 0.4, 3.2, 'steel')
      w.panel(j * 1.39, 1.88, -1.398, 2.72, 2.65, 'machinery5', PI)
    }
    w.box(
      0,
      3.26,
      0,
      6.34,
      0.176,
      3.77,
      i % 2 ? 0xa35023 : 0x215155,
      'paint',
      0,
      0.1,
    )
    w.box(0, 2.83, 1.88, 6.28, 0.45, 0.083, trim)
    w.glow(0, 2.57, 1.91, 6.18, 0.068, 0.054, col, 4)
    board(
      w,
      0,
      3.36,
      1.51,
      3.49,
      [
        'ПОМЕЛО',
        'ГОРЯЧЕЕ',
        'РАДИО',
        '24 / 7',
        'ФРУКТЫ',
        'РАМЭН',
        'СВЯЗЬ',
        'НОЧНАЯ',
      ][i],
      [
        'ＣＩＴＲＵＳ',
        'НОЧНАЯ  КУХНЯ',
        'FM   /   92.4',
        'ДО  УТРА',
        'СЕЗОН',
        '南港    •    市場',
        'РЕМОНТ   /   SIM',
        'ЛАВКА',
      ][i],
      col,
    )
    w.lamp(0, 2.39, 1.3, col, 20, 7)
    w.fine(() => {
      if (i === 2 || i === 6) {
        w.prop('boombox', 0, 1.01, 1, 1.1, 0.06)
        w.prop('cardboard_box_01', 1.62, 1, 1.05, 1.13, 0.14)
        w.prop('metal_toolbox', -1.24, 1, 1, 1.22, -0.26)
        w.panel(-0.63, 2.06, -1.191, 2.26, 1.36, 'machinery3')
      } else if (i === 5 || i === 7) {
        w.prop('plastic_crate_02', -1.88, 1, 1, 1.53, 0.04)
        for (let j = 0; j < 4; j++)
          w.prop('pot_enamel_01', j * 0.83 - 0.76, 1, 1.11, 1.34 + j * 0.25, j)
      }
      for (let j = 0; j < 8; j++) {
        const px = j * 0.74 - 2.6
        if ([0, 3, 4].includes(i))
          w.box(px, 1, 1, 0.67, 0.22, 0.79, 0x743c21, 'plain')
        if (i === 1 || i % 4 === 0 || j % 3 === 1)
          w.tube(
            px,
            2.38,
            1.56,
            0.127,
            0.292,
            j % 2 ? col : 0xffae5f,
            'lit',
            0,
            0,
            1.45,
          )
        for (let k = 0; k < 6; k++) {
          const tint = pick([red, yellow, ivory, 0x82c659])
          if (i === 0 || i === 4) {
            w.fruit(
              px + (k % 3) * 0.183 - 0.181,
              1.18,
              1.21 - Math.floor(k / 3) * 0.27,
              i === 4 ? (j % 2 ? 0xa9d342 : 0xd43c22) : 0xef9332,
            )
          } else if (i === 3)
            w.tube(
              px + (k % 3) * 0.16 - 0.16,
              1.17,
              1.22 - Math.floor(k / 3) * 0.25,
              0.078,
              0.17 + [0.12, 0, 0.05][k % 3],
              tint,
              'paint',
            )
        }
      }
    })
  })
}
function cable(
  w: World,
  x: number,
  X: number,
  z: number,
  h: number,
  col: number,
) {
  const n = 20
  const y = (t: number) => h - 6 * t * (1 - t)
  for (let i = 0; i < n; i++) {
    const t = i / n,
      a = x + (X - x) * t,
      b = a + (X - x) / n
    w.line(a, y(t), z, b, y(t + 1 / n), z, 0.024, black)
    if (i % 2 !== 0) {
      w.tube(a, y(t) - 0.26, z, 0.18, 0.39, col, 'lit', 0, 0, 2)
      w.tube(a, y(t) - 0.48, z, 0.12, 0.074, trim)
      if (i % 4 === 1) w.lamp(a, y(t) - 0.51, z, col, 13, 8, 1.3)
    }
  }
}
function market(w: World) {
  interior(w, true)
  interior(w, false)
  for (const [x, z, a, i] of [
    [-25, 27, PI, 0],
    [-25, 11.3, 0, 1],
    [-51, 12, PI / 2, 2],
    [-51, 21, PI / 2, 3],
    [-37, 9, 0, 4],
    [-28, 36, -PI / 2, 5],
    [-21, 3, -PI / 2, 6],
    [-36, 17, 0, 7],
  ])
    stall(w, x, z, a, i)
  for (const z of [6, 15, 23, 34])
    cable(
      w,
      z === 6 ? -42.8 : -56,
      -16,
      z,
      z === 34 ? 11 : 6.25,
      z === 15 ? amber : 0xff4234,
    )
  billboard(w, 2, -55.05, 9, 19, 8, PI / 2)
  billboard(w, 3, -16.78, 8, 30, 7.36, -PI / 2)
  w.vents.push([-47, 0.16, 22], [-32, 0.15, 36])
  for (const [x, z, wd, d] of [
    [-26, -8, 8, 13],
    [-44, -23, 10, 9],
    [-27, -31, 10, 15],
  ]) {
    slab(w, x, z, wd, d, 18, 0x848786)
    for (const s of [-1, 1]) {
      facade(w, x, z + s * d * 0.5, s > 0 ? 0 : PI, wd)
      facade(w, x + s * wd * 0.5, z, (s * PI) / 2, d)
    }
  }
  for (const z of [-14, -30, -41]) cable(w, -56, -16, z, 7, 0xf5ab56)
  w.frame(-42, -9.41, PI, () =>
    board(
      w,
      0,
      3.41,
      0,
      5.54,
      'ХИГАСИ',
      'Д О М   4   /   П О Д Ъ Е З Д   2',
      amber,
    ),
  )
  for (const x of [-52, -36, -20]) {
    w.tube(x, 3, -38, 0.096, 6, steel)
    w.block(x, -38, 0.26, 0.26)
    w.glow(x, 5.62, -38, 0.59, 0.22, 0.61, cyan, 4)
    w.lamp(x, 5, -38, cyan, 46, 9, 2.41)
    w.prop('metal_trash_can', x + 1, 0.146, -38, 1, 0, 1)
    w.block(x + 1, -38, 0.6, 0.62, 0, 0.91, 1, 'steel')
  }
  for (const z of [-12, -40, 35]) w.lamp(-33, 5, z, 0x8ae6ff, 48, 11)
  for (let i = 0; i < 4; i++) {
    const z = -18 - i * 2.7
    w.prop('trashbag', -53.6, 0.15, z, 1.2, i * 0.83)
    slab(w, -54.4, z, 1.1, 1.7, 1.27, 0x36544c, 'steel')
    w.box(-54.4, 1.31, z, 1.15, 0.12, 1.77, trim)
  }
}
function container(w: World, x: number, z: number, a = 0, c = 0xa35031) {
  w.frame(x, z, a, () => {
    slab(w, 0, 0, 2.98, 6.8, 3.13, c, 'steel')
    for (const s of [-1, 1]) {
      w.panel(0, 1.645, s * 3.411, 2.96, 2.93, 'tile3', s < 0 ? PI : 0)
      for (const y of [0.23, 3.04])
        w.box(s * 1.51, y, 0, 0.147, 0.159, 6.92, trim, 'steel')
      w.fine(() => {
        for (let j = 0; j < 21; j++)
          w.box(s * 1.48, 1.65, (j - 10) * 0.32, 0.16, 2.75, 0.154, c, 'steel')
      })
    }
  })
}
function dock(w: World) {
  vehicle(w, 25, 22, 0.03, 0x365259, 1)
  w.prop('metal_tool_chest', 27.11, 0.148, 22.94, 1.05, -PI / 2)
  w.prop('small_oil_can_01', 27.11, 0.813, 22.99, 1.1, 0.68)
  w.block(27.11, 22.94, 0.45, 0.72, 0, 0.61, 0.84, 'steel')
  w.prop('metal_toolbox', 26.23, 0.15, 19.92, 1.1, 0.2)
  w.lamp(26.42, 1.58, 20.13, 0xffcb82, 5, 4)
  vehicle(w, 42, 13, PI, 0xa8bec5, 2)
  container(w, 48, 34, PI / 2)
  container(w, 22, 35)
  container(w, 29, 34, PI / 2, 0x39617a)
  container(w, 51, 6)
  for (let i = 0; i < 3; i++) {
    const x = 33 + i * 7.76
    slab(w, x, 39, 7.49, 4.47, 6.16, ash, 'iron')
    w.panel(x, 2.66, 36.746, 6.5, 4.67, 'machinery4', PI)
    w.glow(x, 5.61, 36.67, 5.93, 0.08, 0.102, amber, 3)
    w.lamp(x, 5.24, 36.37, amber, 42, 10, 1.43)
  }
  w.frame(36, 21.5, PI, () => {
    slab(w, 0, 0, 8.6, 3.8, 5.3, 0xa6b7b4, 'steel')
    w.panel(0, 2.05, 1.911, 8.31, 3.46, 'shops2')
    w.box(0, 4, 3, 9, 0.22, 3.42, steel, 'steel')
    board(w, 0, 4.81, 2.91, 5.9, 'АСТЕР', 'С Л У Ж Б А   П О Р Т А', cyan)
    w.lamp(0, 3.53, 4.54, 0x8dd9ff, 25, 7)
  })
  for (const z of [7, 29, -17, -37]) {
    const h = z > 0 ? 8.3 : 10.3
    for (const x of [19, 54]) {
      slab(w, x, z, 0.64, 0.65, h, 0xd18d35, 'steel')
      w.line(x, h - 3, z, x + (x > 20 ? -3 : 3), h, z, 0.19, steel)
      for (let k = 0; k < 6; k++)
        w.box(x, 0.4 + k * 0.26, z, 0.67, 0.18, 0.67, k % 2 ? yellow : black)
    }
    w.box(36.5, h, z, 38, 0.68, 1.27, 0xc28332, 'steel')
    for (let k = 0; k < 19; k++) {
      w.line(18 + k * 2, h + 0.31, z, 19 + k * 2, h + 1.51, z, 0.075, steel)
      w.line(19 + k * 2, h + 1.51, z, 20 + k * 2, h + 0.31, z, 0.075, steel)
    }
    w.box(36.5, h + 1.51, z, 38, 0.16, 1, steel, 'steel')
    for (let k = 0; k < 5; k++) {
      const x = 21 + 7.61 * k
      w.glow(x, h - 0.41, z, 2.58, 0.11, 0.46, 0xbde9ff, 6)
      w.lamp(x, h - 0.76, z, z === -37 ? 0xffb172 : 0x98d9fa, 85, 13, 3.14)
    }
  }
  for (const [x, z] of [
    [26, 29],
    [44.34, 24],
    [44, -2],
    [22, 10],
  ]) {
    w.tube(x, 2.8, z, 0.093, 5.6, steel)
    w.block(x, z, 0.2, 0.2)
    w.glow(x, 5.5, z, 1.2, 0.106, 0.5, ivory, 4)
    w.lamp(x, 5.28, z, 0xffb552, 63, 11, 2.3)
  }
  billboard(w, 1, 55.23, 8, 19, 10.31, -PI / 2)
}
function factory(w: World) {
  for (const [x, len] of [
    [23.5, 15],
    [44, 14],
  ]) {
    slab(w, x, -8, len, 0.47, 4.86, 0x7f8882, 'wall')
    for (let j = -1; j < 2; j++)
      w.panel(x + j * 4.44, 2.08, -7.75, 3.83, 3.51, j ? 'machinery1' : 'tile3')
    w.glow(x, 4.55, -7.67, len, 0.085, 0.097, red)
  }
  slab(w, 34, -8, 6, 0.59, 5.34, steel, 'steel', 3.65)
  board(
    w,
    34,
    4.55,
    -7.62,
    6.54,
    'СТВОР',
    'Р Е Ж И М Н А Я   З О Н А',
    0xff6935,
  )
  w.lamp(34, 3.3, -8, red, 26, 8, 2.1)
  // A low maintenance gallery behind a solid acoustic baffle.
  slab(w, 53.62, -8, 5.42, 0.96, 4.9, steel, 'iron', 1.48)
  w.glow(53.6, 1.53, -7.48, 4.56, 0.063, 0.078, cyan)
  board(
    w,
    53.44,
    2.54,
    -7.41,
    3.51,
    'СЕРВИС',
    'П Р И С Е С Т Ь    /    C',
    cyan,
  )
  slab(w, 50.7, -21.5, 0.65, 27, 3.92, ash, 'wall')
  for (const z of [-12, -21, -32, -42]) {
    w.glow(51.16, 2.47, z, 0.12, 0.076, 2.2, cyan, 3)
    w.lamp(51.44, 2.41, z, cyan, 13, 8)
    w.panel(51.09, 1.62, z, 2.31, 2.21, 'machinery1', PI / 2)
  }
  for (let i = 0; i < 4; i++)
    w.line(52.4 + i * 0.52, 3.45, -8, 52.4 + i * 0.52, 3.45, -44, 0.192, steel)
  // Recorder vault, open to the patrol yard and the service gallery.
  slab(w, 38, -40, 0.5, 10, 5.1, ash)
  slab(w, 44.5, -45, 13, 0.4, 5.1, steel, 'iron')
  for (const x of [40.5, 48.5]) slab(w, x, -35, 5, 0.44, 5.1, ash)
  for (const z of [-36.7, -43.3])
    slab(w, 50.81, z, 0.6, 3.4, 5.1, steel, 'iron')
  slab(w, 44.5, -40, 13.4, 10.5, 5.26, ash, 'iron', 4.85)
  slab(w, 44.5, -35, 3.25, 0.43, 5.1, steel, 'steel', 3.43)
  board(w, 44.5, 4.26, -34.69, 5, 'АРХИВ', 'К О Н Т У Р   3', amber)
  slab(w, 43.72, -39.55, 0.61, 5, 3.36, steel, 'iron')
  w.panel(44.04, 1.88, -39.55, 4.83, 2.95, 'tile4', PI / 2)
  for (let j = 0; j < 5; j++) {
    w.panel(39.55 + j * 2.43, 1.96, -44.78, 2.4, 3.38, 'machinery1')
    w.glow(39.55 + j * 2.43, 4.44, -40, 0.084, 0.085, 7.97, amber, 3)
  }
  w.lamp(46, 3, -41, amber, 29, 8)
  w.lamp(40, 3, -38, cyan, 19, 7)
  for (const [x, z, a] of [
    [22, -20, 0],
    [34, -20, PI / 2],
    [45, -15, 0],
    [44, -30, PI / 2],
    [28, -39, PI / 2],
    [24, -39, 0],
  ])
    container(w, x, z, a, z < -20 ? 0x326071 : 0xac5534)
  for (const [x, z] of covers) {
    slab(w, x, z, 3.61, 1.12, 1.42, 0x636e6f, 'steel')
    w.box(x, 1.47, z, 3.64, 0.123, 1.16, trim, 'steel')
    for (const s of [-1, 1]) {
      w.box(x, 0.93, z + s * 0.57, 3.31, 0.154, 0.038, yellow)
      for (let k = 0; k < 6; k++)
        w.box(
          x + k * 0.55 - 1.38,
          0.86,
          z + s * 0.595,
          0.092,
          1.12,
          0.069,
          trim,
        )
    }
  }
  for (const z of [-11, -26, -33])
    for (let i = 0; i < 15; i++) {
      w.box(19 + i * 2.13, 0.151, z, 1.23, 0.009, 0.089, 0xe5ca6c)
    }
  w.frame(43, -44.3, 0, () =>
    board(w, -2, 3.69, 0, 4.4, 'КОНТУР 3', 'А Р Х И В   /   3 1 7', amber),
  )
  for (const x of [21.8, 31.8, 36.1]) {
    w.tube(x, 5.7, -44, 1.76, 11.4, ash)
    w.block(x, -44, 3.45, 3.45, 0, 0.95, 11.4, 'steel')
    for (let k = 0; k < 6; k++)
      w.tube(
        x,
        k * 2 + 1,
        -44,
        1.804,
        0.178,
        k === 5 ? red : steel,
        k === 5 ? 'lit' : 'steel',
      )
    w.lamp(x, 6, -41, red, 38, 10)
  }
  w.vents.push([24, 0.15, -24], [35, 0.15, -16], [48, 0.15, -34])
}
function gallery(w: World) {
  slab(w, 78, -10, 19, 40, 0.146, ash, 'dry', 0.02)
  slab(w, 78, -10, 19, 40, 6.45, trim, 'iron', 6)
  for (const x of [68.5, 87.5]) slab(w, x, -10, 0.4, 40, 6, ash)
  for (const z of [10, -30]) slab(w, 78, z, 19, 0.4, 6, ash, 'iron')
  for (let j = 0; j < 8; j++) {
    const z = 7 - j * 5
    for (const x of [68.85, 87.15]) {
      w.glow(x, 1.1, z, 0.082, 0.062, 4.76, j % 2 ? amber : cyan, 3)
      w.panel(
        x,
        3.38,
        z,
        4.45,
        3.54,
        j % 2 ? 'machinery4' : 'machinery1',
        x < 78 ? PI / 2 : -PI / 2,
      )
    }
    w.glow(78, 5.86, z, 18, 0.05, 0.22, cyan, 3)
    w.lamp(78, 5.44, z, 0xb6ebff, 62, 12)
    for (const x of [72, 84]) {
      w.lamp(x, 4.56, z, 0xc1def3, 26, 9)
      w.box(x, 0.15, z, 0.094, 0.012, 5, amber)
      w.box(x, 3.16, z - 1.6, 0.14, 5.7, 0.16, steel)
      w.block(x, z - 1.6, 0.14, 0.16, 0, 0.32, 5.99, 'steel')
    }
  }
  for (const x of [73, 78, 83]) {
    w.box(x, 2.1, -29.68, 4.86, 3.87, 0.14, trim, 'shutter')
    for (const s of [-1, 1])
      w.glow(x + s * 2.35, 2.19, -29.57, 0.087, 3.7, 0.06, amber, 2)
    for (const s of [-1, 1])
      w.box(x + s * 1.52, 0.157, -9, 0.076, 0.01, 36, yellow)
  }
  board(w, 78, 3.72, -29.65, 9.48, 'ТИР  /  07', 'И С П Ы Т А Н И Я', cyan)
}
export function extension(w: World) {
  for (const s of [-1, 1]) {
    // Keep an actual opening above each stairwell.
    for (const [a, b, c, d] of [
      [14.4, 56.4, -46, 14.35],
      [14.4, 56.4, 17.65, 44],
      [14.4, 19, 14.35, 17.65],
      [29, 56.4, 14.35, 17.65],
    ])
      w.panel(
        (s * (a + b)) / 2,
        0.146,
        (c + d) / 2,
        b - a,
        d - c,
        'walk',
        0,
        0xcbced1,
        0.75,
        -PI / 2,
      )
    w.block(0, s * 43.1, 32, 1, 0, 0, 6)
    w.block(s * 56.5, -1, 1, 90, 0, 0, 35)
    facade(w, s * 56.08, -1, (-s * PI) / 2, 90, s > 0)
    for (const z of [42, -46]) {
      w.block(s * 36, z, 42, 0.61, 0, 0, 35)
      facade(w, s * 36, z, z > 0 ? PI : 0, 40, s > 0)
    }
    const ends =
      s < 0 ? [-46, -17.4, -14, 20, 23.6, 42] : [-46, -31.2, -28, 5.8, 9, 42]
    for (let j = 0; j < 6; j += 2) {
      const len = ends[j + 1] - ends[j],
        z = ends[j] + len / 2
      w.block(s * 15.42, z, 1.36, len, 0, 0.71, 30)
      facade(w, s * 16.1, z, (s * PI) / 2, len, s > 0)
    }
  }
  market(w)
  dock(w)
  factory(w)
  gallery(w)
  furnishings(w)
  apartment(w)
  workshop(w)
  tunnel(w)
  for (const id of ids) {
    const spot = spots[id]
    if (spot.npc >= 0 || id === 'service') continue
    const { x, z } = spot,
      ground = floor(x, z),
      col =
        id === 'core'
          ? amber
          : id === 'supply' || id === 'cache'
            ? 0x71ffaf
            : cyan
    const wide = id === 'core' || id === 'supply' || id === 'cache'
    const height = ground + (wide ? 0.68 : 1.55)
    slab(w, x, z, wide ? 1.32 : 1, 0.71, height, steel, 'steel', ground)
    if (ground > 0.21) w.block(x, z, 1, 0.73, 0, 0.7, height, 'steel')
    for (const s of [-1, 1]) {
      w.panel(
        x,
        height - (wide ? 0.3 : 0.57),
        z + s * 0.364,
        0.91,
        wide ? 0.49 : 1.03,
        wide ? 'machinery4' : 'tile4',
        s > 0 ? 0 : PI,
      )
      w.glow(x, height - 0.1, z + s * 0.39, 0.84, 0.042, 0.065, col, 4)
    }
    w.lamp(x, height + 0.4, z, col, 5, 4, 1.41)
  }
}
