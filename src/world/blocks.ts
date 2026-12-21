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
import { pick, rand } from '../render/assets'
import { bar, sidePanels } from './details'
import { sign } from './art'

const premises: [string, string, string, number, number][] = [
  ['夜食堂', 'RAMEN', '麺   /   酒   /   夜', 0xff3b1a, 0],
  ['電気街', 'DENKI', 'E L E C T R I C   •   2 4 H', 0x36efff, 2],
  ['ホテル', 'SABLE', 'H O T E L     /     空室', 0xff2666, -1],
  ['未来', 'MIRAI', 'M A R K E T    +    市場', 0x74ffce, 1],
  ['カラオケ', 'ECHO', 'S O U N D    /    B 1 F', 0xf64079, 3],
  ['薬局', 'MED+', 'N I G H T    C L I N I C', 0x40fddb, -1],
  ['部品', 'TORQ', 'A U T O    /    工房', 0xff942a, 2],
  ['酒場', 'YORU', 'B A R    •    営業', 0xff303b, 3],
  ['焼肉', '炭火焼肉', 'Y A K I N I K U', 0xff7840, 0],
  ['ゲーム', 'VECTOR', 'A R C A D E    /    2 F', 0x838aff, -1],
  ['通信', 'LINK', 'M E M O R Y    L A B', 0x4abde9, 2],
  ['市場', 'FRESH', 'M I N A M I    /    2 4', 0xf6cb54, 1],
  ['クラブ', 'RELAY', 'S T E R E O   +   L I V E', 0xff2361, 3],
  ['温泉', '温泉', 'B A T H    H O U S E', 0xffb462, -1],
  ['ラーメン', 'KAI', 'N O O D L E    B A R', 0xff4a21, 0],
  ['出口', 'TERMINAL', 'P O R T    A U T H O R I T Y', 0x53efff, -1],
]
function ac(w: World, x: number, y: number, z: number, scale: number) {
  const s = scale
  w.box(x, y, z, 1.08 * s, 0.8 * s, 0.52 * s, ash, 'steel')
  w.panel(x - 0.108 * s, y, z + 0.266 * s, 0.82 * s, 0.78 * s, 'machinery0')
  for (const k of [-1, 1])
    w.box(x + k * 0.38 * s, y - 0.44 * s, z, 0.06, 0.085, 0.68 * s, trim)
  w.line(
    x + 0.53 * s,
    y,
    z,
    x + 0.65 * s,
    y - 0.58 * s,
    z - 0.14 * s,
    0.035,
    black,
  )
  w.line(
    x + 0.65 * s,
    y - 0.58 * s,
    z - 0.14 * s,
    x + 0.65 * s,
    y - 0.65 * s,
    z - 0.51 * s,
    0.035,
    black,
  )
  for (let i = 0; i < 5; i++)
    w.box(
      x,
      y + (0.182 - i * 0.07) * s,
      z,
      0.011 + 1.08 * s,
      0.021,
      0.413 * s,
      trim,
      'steel',
    )
}
function blade(
  w: World,
  key: string,
  x: number,
  y: number,
  offset: number,
  b: number,
  h: number,
  c: number,
  style: number,
) {
  w.box(x, y, offset, 0.28, h + 0.19, b + 0.18, trim, 'steel')
  for (const s of [-1, 1]) {
    w.panel(x + s * 0.146, y, offset, b, h, key, (s * PI) / 2)
    w.box(
      x,
      y + s * h * 0.39,
      offset * 0.48,
      0.18,
      0.13,
      offset,
      steel,
      'steel',
    )
    w.line(x, y + s * h * 0.38, offset, x, y + s * h * 0.52, 0, 0.045, trim)
  }
  if (style !== 2)
    w.glow(x, y, offset + b * 0.5 + 0.096, 0.049, h * 0.87, 0.035, c, 1.5)
  w.lamp(x, y - 0.8, offset + 0.38, c, 19, 7, 1.9)
}
export function billboard(
  w: World,
  id: number,
  x: number,
  y: number,
  z: number,
  width: number,
  angle = 0,
) {
  w.frame(x, z, angle, () => {
    const h = width / 1.53
    w.box(0, y, -0.19, width + 0.25, h + 0.27, 0.35, trim, 'steel')
    w.panel(0, y, 0.001, width, h, 'ads' + id)
    for (const s of [-1, 1]) {
      w.box(s * width * 0.35, y, -0.53, 0.14, h + 0.88, 0.18, steel)
      w.box(
        0,
        y + s * (h * 0.5 + 0.09),
        0.02,
        width + 0.21,
        0.06,
        0.08,
        steel,
        'steel',
      )
      w.line(
        s * width * 0.32,
        y - h * 0.33,
        -0.28,
        s * width * 0.32,
        y - h * 0.76,
        -2.5,
        0.07,
        steel,
      )
    }
    w.lamp(0, y - 1, 0.8, [red, cyan, amber, yellow][id], 34, 10)
  })
}
function kiosk(w: World, x: number, id: number) {
  w.box(x, 1.19, 0.51, 1.28, 2.1, 0.94, id % 2 ? 0xa03929 : 0x324359, 'steel')
  w.panel(x, 1.19, 0.987, 1.24, 2.02, 'machinery3')
  w.box(x, 1.19, 0.995, 0.04, 2.01, 0.04, trim)
  w.glow(x, 1.92, 1, 1.18, 0.023, 0.03, 0xebfbff, 3.8)
  w.lamp(x, 1.8, 1.26, 0xaccdff, 3.5, 3.1)
  w.block(x, 0.53, 1.33, 0.97, 0, 0.8, 2.24, 'steel')
}
function storefront(w: World, id: number, width: number, side: number) {
  const [jp, title, sub, c, kind] = premises[id],
    style = [0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 0, 2, 1, 0, 1, 2][id]
  const main = width * 0.51,
    sx = -width * 0.147
  const signY = id % 4 === 0 ? 3.34 : 3.47
  w.box(
    0,
    2.13,
    -0.29,
    width,
    4.27,
    0.56,
    pick([0x777878, 0x656864, 0x897970]),
    'wall',
  )
  w.box(0, 0.27, 0.12, width, 0.25, 0.32, trim, 'iron')
  w.box(0, 4.21, 0.19, width, 0.25, 0.97, trim, 'steel')
  w.box(sx, 1.57, 0.097, main + 0.2, 2.78, 0.24, black, 'steel')
  if (kind >= 0) {
    w.panel(
      sx,
      1.55,
      0.225,
      main,
      2.48,
      'shops' + kind,
      0,
      0xffffff,
      kind === 2 ? 1.64 : 1,
    )
    const panes = [4, 3, 5, 2][id % 4]
    if (id % 4 === 0) {
      for (let j = 0; j < 7; j++)
        w.box(
          sx,
          2.77 - j * 0.073,
          0.543,
          main,
          0.039,
          0.127,
          0xbd9861,
          'wood',
          0,
          0.23,
        )
    } else if (id % 4 === 1) {
      w.box(
        sx,
        2.92,
        0.563,
        main + 0.38,
        0.095,
        1.07,
        0x366476,
        'sheet',
        0,
        0.14,
      )
      w.glow(sx, 2.78, 1.056, main - 0.21, 0.048, 0.077, c, 1.47)
    }
    for (let i = 0; i <= panes; i++) {
      const x = sx + main * (i / panes - 0.5)
      w.box(x, 1.6, 0.39, 0.066, 2.71, 0.26, trim, 'steel')
      if (i == 1 || i == 2) w.tube(x + 0.1, 1.52, 0.55, 0.026, 0.55, ash)
    }
    for (const y of id % 3 === 0 ? [0.31, 0.84, 2.49, 2.81] : [0.34, 2.72])
      w.box(sx, y, 0.391, main, 0.054, 0.21, trim, 'steel')
    w.lamp(
      sx,
      2.02,
      0.92,
      kind === 0 || kind === 3 ? 0xff7c36 : 0x98caff,
      12,
      6,
    )
  } else {
    w.box(sx, 1.55, 0.24, main, 2.6, 0.05, ivory, 'shutter')
    if (id % 3 !== 0) w.panel(sx, 1.54, 0.274, main * 0.63, 2.53, 'machinery2')
    w.panel(sx - main * 0.39, 1.42, 0.28, 0.8, 0.83, 'machinery5')
  }
  const door = width * 0.266
  sidePanels(w, door, id)
  w.box(door, 1.45, 0.09, 1.85, 2.52, 0.36, steel, 'steel')
  w.panel(
    door,
    1.45,
    0.278,
    1.69,
    2.41,
    id % 4 == 2 ? 'machinery5' : id % 3 ? 'machinery4' : 'machinery1',
  )
  w.box(door, 0.21, 0.45, 1.88, 0.15, 0.81, ash, 'wall')
  w.glow(door, 2.73, 0.34, 1.35, 0.04, 0.16, 0xffddb2, 3)
  w.lamp(door, 2.65, 0.62, 0xffb876, 3.2, 3)
  w.block(0, 0.16, width, 0.55, 0, 0.85, 4.2, 'glass')
  if (kind === 0 || kind === 3)
    w.block(sx, 0.67, main, 0.7, 0, 0.8, 1.02, 'wood')
  for (const i of [-1, 1]) {
    const x = i * (width / 2 - 0.31)
    w.box(x, 2.13, 0.14, 0.56, 4.14, 0.65, 0x858580, 'wall')
    w.panel(x, 1.53, 0.475, 0.47, 1.53, id % 3 ? 'machinery5' : 'machinery1')
    w.block(x, 0.25, 0.56, 0.52)
  }
  if (id % 3 !== 2 && width > 9) kiosk(w, width * 0.5 - 1.19, id)
  else {
    const x = width * 0.5 - 0.96
    w.panel(x, 1.6, 0.12, 1.04, 2.6, 'machinery1')
    for (let i = 0; i < 4; i++)
      w.tube(x + 0.09 * i, 2, 0.29, 0.034, 4, pick([ash, trim, steel]))
  }
  const awning = kind === 0 || kind === 3
  w.box(sx, signY, 0.35, main + 0.32, 1.08, 0.56, trim, 'steel')
  w.panel(
    sx,
    signY,
    0.637,
    main + 0.13,
    0.97,
    sign(w, title, sub, kind === 0 ? 0xffca72 : c, false, id % 3 === 2 ? 2 : 0),
  )
  w.box(
    sx,
    2.94,
    0.76,
    main + 0.52,
    0.16,
    1.66,
    awning ? 0x802623 : steel,
    'plain',
    0,
    0.12,
  )
  w.box(
    sx,
    2.81,
    1.54,
    main + 0.54,
    0.21,
    0.12,
    awning ? 0x651e15 : trim,
    'steel',
  )
  w.glow(sx, 2.71, 1.49, main + 0.26, 0.035, 0.075, c, 2.4)
  w.lamp(sx, 2.78, 1.8, c, 18, 8, 2.1)
  if (awning) {
    bar(w, sx, main, kind === 0)
    for (let i = 0; i < 5; i++) {
      const x = sx + (i - 2) * main * 0.195
      w.tube(
        x,
        2.34,
        1.24,
        0.146,
        0.47,
        i % 2 ? 0xff3814 : 0xff7830,
        'lit',
        0,
        0,
        2.25,
      )
      for (let j = -1; j < 2; j += 2)
        w.tube(x, 2.34 + j * 0.242, 1.24, 0.116, 0.067, black)
      w.fine(() => {
        for (let j = 0; j < 7; j++)
          w.tube(x, 2.15 + j * 0.061, 1.24, 0.15, 0.009, 0x651911)
      })
    }
    w.box(sx, 0.97, 0.65, main, 0.1, 0.7, 0x5c3726)
  }
  const bx = id === 0 ? 1.13 : id === 1 ? 2.36 : side * (width * 0.31)
  if (id !== 10 && id !== 11)
    blade(
      w,
      sign(w, jp, title, c, true, style),
      bx,
      (id === 0 ? 6.52 : 5.58) + (id % 3) * 0.51,
      id === 0 ? 2.32 : 1.55,
      id === 0 ? 1.46 : 1.07,
      (id === 0 ? 5.76 : 4.04) + (id % 3) * 0.43,
      c,
      style,
    )
  if (id === 3 || id === 8 || id === 11 || id === 13) {
    w.box(0.1, 8.74, 0.81, 4.1, 8.94, 0.97, steel, 'iron')
    for (let k = 0; k < 8; k++) {
      const x = k % 2 ? 1.03 : -0.83,
        y = 5.81 + Math.floor(k / 2) * 2
      w.panel(x, y, 1.309, 1.72, 1.72, 'machinery0')
      w.box(x, y - 0.88, 1.37, 1.89, 0.093, 0.37, trim, 'steel')
      w.glow(x + 0.73, y - 0.68, 1.33, 0.071, 0.032, 0.06, red)
    }
    w.line(-2.24, 4.45, 1.22, -2.24, 13.39, 1.22, 0.17, ash)
    w.line(-2.24, 13.39, 1.22, -2.24, 13.51, 0, 0.17, ash)
  }
  if (id === 1) billboard(w, 0, -width * 0.238, 8.96, 2.4, 7.8, 0.8)
  if (id === 4) billboard(w, 1, -1.15, 7.44, 1.5, 6.89, -0.62)
  if (id === 9) billboard(w, 3, 1.52, 6.45, 1.56, 5.6, -0.61)

  if (id === 7) billboard(w, 0, -0.8, 13.8, 1.9, 7.8, -0.52)
}
function floors(w: World, width: number, id: number) {
  const storeys = 5 + Math.floor(rand() * 7)
  const height = storeys * 3.13
  const base = pick([0x999e9b, 0x6a716c, 0x98a4a9, 0x797470, 0x595c5d])
  const trimColor = pick([0x45535d, 0x715249, 0x374150, 0x68706d])
  w.box(0, 4.29 + height * 0.5, -4.83, width, height, 9.6, base, 'wall')
  const bays = Math.floor(width / 2.5),
    spacing = (width - 1.1) / bays
  for (let j = 0; j < storeys; j++) {
    const y = 5.84 + j * 3.13
    w.box(0, y - 1.49, 0.14, width, 0.19, 0.53, trimColor, 'steel')
    if (id % 2) w.box(0, y + 1.23, 0.09, width, 0.41, 0.25, trimColor, 'iron')
    const balcony = id % 3 === 0 ? j % 3 !== 1 : j % 4 === 2
    for (let i = 0; i < bays; i++) {
      const x = (i - (bays - 1) / 2) * spacing,
        ww = spacing * (id % 3 === 1 ? 0.83 : 0.68)
      w.box(x, y, 0.112, ww + 0.2, 1.98, 0.24, trim, 'steel')
      const on = rand() < 0.37
      w.panel(
        x,
        y,
        0.237,
        ww,
        1.74,
        'room',
        0,
        on ? pick([0xffc689, 0x94b9d1, 0xa4ddd7, 0xfb9156]) : 0x273b4d,
        on ? rand() * 0.83 + 0.16 : 0.55,
      )
      w.box(x, y - 0.94, 0.18, ww + 0.29, 0.11, 0.44, ash, 'steel')
      if (id % 4 === 2)
        w.box(x - spacing * 0.48, y, 0.19, 0.21, 3.06, 0.39, trimColor, 'steel')
      if (rand() < 0.4 && j < 5)
        w.fine(() => ac(w, x + 0.24, y - 1.02, 0.49, 0.79))
    }
    if (balcony) {
      const dx = id % 2 ? 1 : -1,
        len = width * 0.62
      w.frame(dx * width * 0.105, 0, 0, () => {
        w.box(0, y - 1.3, 0.57, len, 0.17, 1.26, 0x8e9390, 'wall')
        w.box(0, y - 1, 1.14, len, 0.41, 0.12, trimColor, 'iron')
        w.box(0, y - 0.28, 1.157, len, 0.064, 0.082, steel, 'steel')
        for (let i = 0; i < 12; i++)
          w.box((i / 11 - 0.5) * len, y - 0.54, 1.16, 0.045, 0.58, 0.047, steel)
        for (const a of [-1, 1])
          w.box(a * len * 0.49, y - 0.68, 0.57, 0.091, 1.01, 1.14, trim)
      })
    }
  }
  for (const s of [-1, 1]) {
    const x = (width / 2 - 0.32) * s
    w.box(x, 4.3 + height / 2, 0.132, 0.49, height, 0.56, trimColor, 'wall')
    w.tube(x, 4.3 + height * 0.47, 0.52, 0.109, height * 0.94, steel)
    w.tube(x + 0.18, 4.3 + height * 0.35, 0.49, 0.048, height * 0.7, 0x97633d)
    w.fine(() => {
      for (let i = 1; i < height * 0.64; i += 1.36)
        w.tube(x, 4.3 + i, 0.52, 0.14, 0.105, trim)
    })
  }
  for (let i = 0; i < 3; i++)
    w.line(
      -width * 0.5,
      4.47 + i * 0.112,
      0.45,
      width * 0.5,
      4.47 + i * 0.112,
      0.45,
      0.048,
      i === 1 ? ash : steel,
    )
  if (id % 4 === 1) {
    w.box(-width * 0.36, 11.3, 0.61, 0.81, 13.9, 0.8, ash, 'steel')
    for (let i = 0; i < 10; i++)
      w.box(-width * 0.36, 5 + 0.95 * i, 0.61, 0.87, 0.091, 0.87, trim, 'steel')
  }
  w.box(0, height + 4.42, -3, width + 0.3, 0.31, 7.13, steel)
  w.box(-1.3, height + 5.52, -2.5, 3, 2.2, 3, ash, 'wall')
  w.tube(0.3, height + 7.13, -2, 0.044, 5.91, steel)
  w.glow(0.3, height + 10.14, -2, 0.14, 0.17, 0.14, red, 4)
}
export function buildings(w: World) {
  for (const s of [-1, 1]) {
    const lots =
      s < 0
        ? [
            [35.8, 47, 14],
            [23.6, 35.8, 0],
            [11.3, 20, 2],
            [-1.3, 11.3, 4],
            [-14, -1.3, 6],
            [-29, -17.4, 8],
            [-39.5, -29, 10],
            [-49, -39.5, 12],
          ]
        : [
            [34, 47, 11],
            [21.5, 34, 1],
            [9, 21.5, 3],
            [-6, 5.8, 5],
            [-18, -6, 7],
            [-28, -18, 9],
            [-43, -31.2, 13],
            [-53, -43, 15],
          ]
    for (const [a, b, id] of lots) {
      const x = 7.26 + rand() * 0.55
      w.frame(s * x, (a + b) * 0.5, (-s * PI) / 2, () => {
        const len = b - a
        w.block(0, -4, len, 8, 0, 0.85, 28)
        floors(w, len, id)
        storefront(w, id, len, s)
        for (const k of [-1, 1]) {
          w.box(
            k * (len * 0.5 - 0.04),
            2.13,
            -4,
            0.12,
            4.27,
            8,
            0x88867c,
            'wall',
          )
          for (let j = 0; j < 3; j++)
            w.tube(k * (len * 0.5 + 0.081), 4, -0.78 - j * 0.26, 0.08, 8, steel)
        }
      })
    }
    for (const z of s < 0 ? [21.8, -15.7] : [7.4, -29.6]) {
      w.frame(s * 13.9, z, (-s * PI) / 2, () => {
        w.box(0, 5.5, 0, 4, 5, 0.35, ash, 'iron')
        w.box(0, 4.87, -0.57, 3.8, 3.19, 3.65, trim, 'iron')
        w.block(0, 0, 4, 0.4, 0, 0, 8, 'steel', 3)
        w.glow(0, 3.28, 0.32, 2.74, 0.083, 0.15, red, 4)
        w.lamp(0, 3, 0.85, red, 21, 6, 2.6)
        w.panel(
          0,
          4.27,
          0.19,
          2.56,
          0.69,
          sign(
            w,
            s < 0 ? (z > 0 ? 'РЫНОК' : 'ДВОРЫ') : z > 0 ? 'ПОРТ' : 'СТВОР',
            s < 0 ? (z > 0 ? 'БАР   /   ОТЛИВ' : 'КЛИНИКА') : 'СЕКТОР    12',
            yellow,
            false,
            2,
          ),
        )
        w.lamp(0.92, 3.4, 4.36, cyan, 15, 6)
        for (const side of [-1, 1]) {
          const x = side * 1.53
          w.frame(x, 3.04, (-side * PI) / 2, () => {
            w.box(0, 1.69, -0.21, 6.54, 3.27, 0.35, 0x646769, 'iron')
            for (let i = 0; i < 4; i++) {
              const a = i * 1.46 - 2.1
              w.panel(
                a,
                1.53,
                0.036,
                1.44,
                2.31,
                i % 2 ? 'machinery1' : 'machinery5',
              )
              w.box(a - 0.72, 1.83, 0.054, 0.084, 3.5, 0.15, steel, 'steel')
            }
            w.block(0, 0, 6.6, 0.18)
            for (let i = 0; i < 4; i++)
              w.line(
                -3.2,
                2.72 + i * 0.155,
                0.164,
                3.24,
                2.72 + i * 0.155,
                0.164,
                0.058,
                i % 2 ? steel : ash,
              )
            ac(w, 0.52, 2.35, 0.275, 1.02)
            w.box(-0.25, 0.437, 0.21, 5.65, 0.42, 0.45, steel, 'iron')
            w.block(-0.25, 0.21, 5.65, 0.45)
          })
        }
        w.glow(0.84, 3.39, 4.36, 0.121, 0.083, 1.66, cyan, 4)
        for (const d of [1.73, 2.11, 4.42]) {
          w.line(-1.87, 4, d, 1.87, 4, d, 0.163, steel)
          w.box(0, 3.73, d, 0.142, 0.25, 0.16, trim)
        }
        w.prop('metal_trash_can', 1.06, 0.148, 2.6, 0.96, 2, 1)
        w.block(1.06, 2.6, 0.65, 0.65)
      })
    }
  }
}
