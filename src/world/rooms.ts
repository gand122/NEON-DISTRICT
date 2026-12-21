import {
  World,
  PI,
  steel,
  ash,
  trim,
  black,
  ivory,
  red,
  cyan,
  amber,
  yellow,
} from './builder'
import { sign } from './art'
import {
  grade,
  homeFloor as base,
  loftFloor as loft,
  door,
} from '../simulation/levels'
import { paint } from '../render/assets'

const rust = 0x9b442e,
  pine = 0x38625c,
  warm = 0xffc686
const outer = -45.5
// Geometry and bounds share the same dimensions, including the elevated rooms.
function solid(
  w: World,
  x: number,
  z: number,
  a: number,
  d: number,
  y: number,
  h: number,
  c: number,
  m = 'plaster',
) {
  w.box(x, y + h / 2, z, a, h, d, c, m)
  w.block(
    x,
    z,
    a,
    d,
    0,
    0.68,
    y + h,
    m === 'wood' ? 'wood' : m === 'plaster' ? 'stone' : 'steel',
    y < 0.15 ? -1 : y,
  )
}
function furniture(
  w: World,
  key: string,
  x: number,
  z: number,
  a: number,
  d: number,
  h: number,
  y: number,
  scale = 1,
  angle = 0,
) {
  w.prop(key, x, y, z, scale, angle)
  w.block(x, z, a, d, angle, 0.8, y + h, 'wood', y < 0.15 ? -1 : y)
}
function books(w: World, x: number, y: number, z: number, count: number) {
  for (let i = 0; i < count; i++) {
    const c = [0x944421, 0x354459, 0xba9e5e, 0x3e5852, ivory][i % 5],
      h = 0.23 + ((i * 3) % 7) * 0.018
    w.box(x + i * 0.067, y + h / 2, z, 0.06, h, 0.22, c, 'plain')
    w.box(x + i * 0.067, y + h * 0.65, z + 0.114, 0.044, 0.014, 0.006, ivory)
  }
}
function lampshade(
  w: World,
  x: number,
  y: number,
  z: number,
  from: number,
  color: number,
) {
  w.line(x, from, z, x, y + 0.2, z, 0.013, black)
  w.tube(x, y + 0.24, z, 0.061, 0.17, black)
  for (let i = 0; i < 5; i++)
    w.tube(x, y + 0.15 - i * 0.036, z, 0.11 + i * 0.046, 0.044, pine, 'paint')
  w.tube(x, y - 0.025, z, 0.234, 0.041, color, 'lit', 0, 0, 3)
  w.lamp(x, y - 0.17, z, color, 16, 5.6, 1.1)
}

// The negatives on the drying line are printed from the actual shop atlas.
function prints(w: World, x: number, y: number, z: number) {
  w.line(x - 1.6, y, z, x + 1.6, y - 0.065, z, 0.009, black)
  for (let i = 0; i < 9; i++) {
    const u = x + (i - 4) * 0.343,
      v = y - 0.009 * i
    w.box(
      u,
      v - 0.166,
      z,
      0.29,
      0.327,
      0.013,
      ivory,
      'plain',
      0,
      0,
      0.08 * sin(i),
    )
    w.panel(
      u,
      v - 0.146,
      z + 0.012,
      0.249,
      0.246,
      'shops' + (i % 4),
      0,
      0xd4c19b,
      0.59,
    )
    w.box(u, v - 0.005, z + 0.024, 0.023, 0.09, 0.033, i % 2 ? red : ash)
  }
}
const { sin, cos } = Math
function galleryStair(w: World) {
  // The climb starts at a working film kiosk, on the south side of the market.
  w.box(-50.7, 1.61, 5.71, 10.43, 3.2, 6.51, 0x969493, 'sheet')
  w.block(-50.7, 5.74, 10.4, 6.52, 0, 0.92, base, 'steel')
  w.panel(-47.78, 1.59, 8.981, 4.2, 2.52, 'shops2')
  w.panel(-52.83, 1.53, 8.981, 5.33, 2.5, 'tile1')
  for (let i = 0; i < 8; i++)
    w.box(-55.72 + i * 1.41, 1.57, 9.02, 0.08, 2.87, 0.13, trim, 'steel')
  w.panel(
    -48.4,
    2.71,
    9.129,
    3.9,
    0.78,
    sign(w, 'ПЛЁНКА', 'П Р О Я В К А    /    0 8', amber),
  )
  w.lamp(-48.5, 2.62, 9.37, amber, 14, 7)
  solid(w, -45.5, 10.7, 0.12, 3.65, 0, 1.36, steel, 'iron')
  for (let i = 0; i < 16; i++) {
    const z = 12.25 - i * 0.5,
      y = grade + (i + 1) * 0.2
    w.box(-44.35, y / 2, z, 2.3, y, 0.5, ash, 'cracks')
    w.box(-44.35, y - 0.044, z + 0.245, 2.26, 0.087, 0.039, steel, 'iron')
    w.glow(
      -44.34,
      y - 0.063,
      z + 0.27,
      1.51,
      0.018,
      0.012,
      i % 4 ? warm : amber,
      1.56,
    )
  }
  w.box(-44.35, base / 2, 3.5, 2.3, base, 2, ash, 'wall')
  for (const x of [-43.2, -45.5]) {
    if (x === -43.2) {
      w.block(x, 7.44, 0.113, 9.99, 0, 0.71, 4.7, 'steel')
      w.box(x, 1.67, 3.51, 0.12, 3.38, 2.08, steel, 'sheet')
    }
    for (let i = 0; i <= 8; i++) {
      const y = grade + 0.4 * i
      w.line(x, y, 12.37 - i, x, y + 1.13, 12.37 - i, 0.039, trim)
    }
    for (const dy of [0.56, 1.11])
      w.line(
        x,
        grade + dy,
        12.37,
        x,
        base + dy,
        4.37,
        0.043,
        dy > 1 ? yellow : steel,
      )
  }
  w.line(-43.2, base + 1.11, 4.37, -43.2, base + 1.11, 2.6, 0.049, yellow)
  w.block(-44.34, 2.5, 2.3, 0.15, 0, 0.68, 5.7)
  w.box(-44.34, 2.56, 2.5, 2.3, 5.12, 0.15, ash, 'iron')
  w.panel(
    -44.3,
    4.35,
    2.591,
    1.88,
    0.5,
    sign(w, '←   08', 'В Х О Д   /   2   Э Т А Ж', warm),
  )
  w.lamp(-44.4, 4.97, 3.44, amber, 10, 5)
  w.frame(-43.15, 10.12, PI / 2, () => {
    w.box(0, 2.12, 0, 0.81, 2.64, 0.17, black, 'steel')
    w.panel(
      0,
      2.12,
      0.092,
      0.778,
      2.54,
      sign(w, '０８', 'F I L M', amber, true),
    )
  })
}
export function apartment(w: World) {
  galleryStair(w)
  const h = 8.55
  // Raised floor in the west bay. The partition conceals the service void.
  w.box(-50.72, base - 0.12, 5.75, 10.5, 0.24, 6.5, 0xf5cda8, 'oak')
  solid(w, -50.75, 2.5, 10.52, 0.23, grade, h, 0xc0ad95)
  solid(w, -55.65, 5.75, 0.58, 6.5, grade, h, 0x9c7658)
  solid(w, outer, 6.75, 0.22, 4.56, grade, h, 0x467477)
  solid(w, outer, 3.53, 0.22, 2, 5.95, 2.6, 0x487070)
  solid(w, -50.68, 5.74, 10.57, 6.63, h, 0.26, steel, 'iron')
  w.box(-50.76, 14.4, 5.56, 10.5, 11.3, 6.2, 0xd6c9bf, 'windows')
  w.box(-50.76, 8.58, 9.13, 10.67, 0.33, 0.72, trim, 'iron')
  // The long south window overlooks the covered stalls.
  solid(w, -50.75, 9, 10.52, 0.22, base, 0.86, pine)
  solid(w, -50.75, 9, 10.52, 0.22, 6.23, 2.32, 0xc5c1a6)
  w.block(-50.75, 9, 10.52, 0.18, 0, 0, 8.6, 'glass', base)
  w.box(-50.75, 4.23, 9, 10.51, 0.1, 0.59, 0xbd937a, 'wood')
  for (let j = 0; j <= 8; j++)
    w.box(-55.74 + 1.26 * j, 5.17, 9, 0.084, 2.33, 0.16, black, 'steel')
  for (const y of [5.82, 6.24])
    w.box(-50.75, y, 9, 10.5, 0.08, 0.2, trim, 'steel')
  for (let i = 0; i < 13; i++)
    w.box(
      -48.92,
      6.1 - i * 0.069,
      8.83,
      6.55,
      0.024,
      0.083,
      ash,
      'steel',
      0,
      0.39,
    )
  w.box(-53.68, 5.12, 9, 3.32, 2.19, 0.28, pine, 'plaster')
  w.panel(
    -48.81,
    7.21,
    9.121,
    5.75,
    1.22,
    sign(w, 'ЛАБОРАТОРИЯ', 'О П Т И К А    /   0 8', 0x69ffd3, false, 1),
  )
  w.lamp(-48.81, 6.91, 9.68, cyan, 19, 7, 1.21)
  w.within('home', () => {
    // Return stair alongside the negatives bench. No jump required.
    const wallX = -52.3
    for (let j = 0; j < 12; j++) {
      const x = -47.25 - j * 0.5,
        y = base + 0.2 * (j + 1)
      w.box(x, (y + base) / 2, 3.56, 0.5, y - base, 2.08, 0xb38a5c, 'wood')
      w.box(x + 0.229, y - 0.018, 3.56, 0.046, 0.041, 2.08, trim, 'steel')
      w.glow(x + 0.256, y - 0.11, 3.57, 0.01, 0.025, 1.62, warm, 1.4)
      if (j % 2 === 1) w.line(x, y, 4.6, x, y + 1.04, 4.6, 0.026, black)
    }
    for (const a of [0.51, 1.04])
      w.line(-47.64, base + a + 0.38, 4.6, -53.27, loft + a, 4.6, 0.04, steel)
    w.block(-50.35, 4.6, 5.7, 0.13, 0, 0, loft + 1, 'steel', base)
    w.box(-50.31, base + 0.95, 4.59, 5.38, 1.88, 0.115, pine, 'sheet')
    w.box(-54.16, loft - 0.095, 5.75, 2.34, 0.19, 6.5, ivory, 'oak')
    w.box(-52.65, loft - 0.095, 6.79, 0.72, 0.19, 4.42, ivory, 'oak')
    w.box(-53.86, base + 1.13, 6.8, 3.12, 2.25, 4.4, 0x585852, 'wood')
    w.block(wallX, 6.81, 0.16, 4.42, 0, 0.5, loft + 1.1, 'steel', base)
    for (let i = 0; i <= 10; i++)
      w.box(wallX, loft + 0.47, 4.64 + i * 0.43, 0.045, 1, 0.045, trim, 'steel')
    w.box(wallX, loft + 1, 6.8, 0.12, 0.08, 4.38, 0xc88149, 'wood')
    w.glow(wallX + 0.037, loft - 0.067, 6.8, 0.036, 0.027, 4.3, warm, 2)
    w.box(-52.69, loft + 0.42, 4.6, 0.84, 0.83, 0.09, trim, 'steel')
    for (const x of [-54.84, -52.27, -49.12, -45.94]) {
      w.box(x, 8.34, 5.8, 0.17, 0.22, 6.4, 0x775236, 'wood')
      w.line(x + 0.24, 8.23, 2.7, x + 0.24, 8.23, 9, 0.055, steel)
    }
    // Sleeping loft, night reading light and a fuse panel with its cover open.
    furniture(
      w,
      'vintage_day_bed',
      -54.56,
      6.73,
      2.08,
      0.94,
      1.2,
      loft,
      1.09,
      PI / 2,
    )
    w.prop('throw_pillows_01', -54.51, loft + 0.49, 7.27, 0.68, 0.14)
    furniture(w, 'cardboard_box_01', -52.97, 8.29, 0.49, 0.59, 0.42, loft, 1.15)
    w.panel(
      -53.31,
      loft + 0.013,
      6.74,
      1.07,
      2.5,
      'rug',
      0,
      0x99aebe,
      1,
      -PI / 2,
    )
    for (const y of [6.83, 7.36]) {
      w.box(-54.02, y, 8.705, 2.33, 0.047, 0.35, 0x9d7641, 'wood')
      for (const x of [-54.97, -53.1])
        w.box(x, y - 0.14, 8.81, 0.062, 0.28, 0.099, black, 'steel')
      books(w, -54.78, y + 0.023, 8.69, y < 7 ? 11 : 7)
    }
    w.prop('potted_plant_02', -53.39, 7.39, 8.67, 0.66, PI)
    w.prop('vintage_video_camera', -53.51, 6.856, 8.69, 1.77, PI)
    w.glow(-54.18, 7.34, 8.56, 1.74, 0.026, 0.033, warm, 2)
    w.lamp(-54.08, 7.16, 8.31, warm, 3, 2.82)
    w.prop('boombox', -52.99, loft + 0.4, 8.23, 0.7, PI)
    w.panel(-55.34, 7.42, 6.69, 2.37, 1.39, 'ads3', PI / 2, 0xffdba8, 0.32)
    w.box(-54.55, 7.07, 2.71, 1.05, 1.15, 0.22, trim, 'steel')
    w.panel(-54.55, 7.07, 2.829, 1.01, 1.08, 'machinery1')
    w.box(-53.89, 7.08, 3.17, 0.82, 1.13, 0.052, 0x888d85, 'iron', -1.21)
    w.panel(
      -54.57,
      7.85,
      2.66,
      1.62,
      0.39,
      sign(w, '08   /   AC', 'П И Т А Н И Е', yellow, false, 2),
    )
    w.tube(-54.89, 8.14, 2.71, 0.033, 0.81, steel)
    lampshade(w, -53.93, 7.89, 5.04, h, 0xffb875)
    // Light table and wet prints.
    furniture(w, 'metal_office_desk', -49.78, 5.17, 2, 0.94, 0.79, base)
    w.prop('desk_lamp_arm_01', -50.51, base + 0.798, 5.12, 0.74, 0.36)
    w.prop('vintage_video_camera', -49.16, base + 0.81, 5.06, 1.51, 0.42)
    w.prop('binder_notebook', -49.77, base + 0.81, 5.31, 1.03, -0.05)
    w.panel(
      -49.82,
      base + 1.48,
      4.663,
      2.16,
      0.41,
      sign(w, 'NEG  /  08', 'С У Ш К А    П Л Ё Н К И', 0xff7241),
    )
    prints(w, -49.87, base + 2.17, 4.81)
    w.prop('industrial_wall_lamp', -51.71, 5.06, 4.76, 0.86, 0)
    w.lamp(-49.64, 4.98, 5.26, 0xff6034, 9, 4, 0.78)
    furniture(w, 'metal_stool_01', -48.58, 5.97, 0.41, 0.42, 0.71, base, 0.79)
    for (let i = 0; i < 10; i++)
      w.box(
        -52.15,
        base + 0.54,
        6.45 + i * 0.151,
        0.17,
        0.81,
        0.11,
        ash,
        'iron',
      )
    for (const dy of [0.28, 0.88])
      w.line(-52, base + dy, 6.34, -52, base + dy, 7.99, 0.049, steel)
    w.tube(-52.03, base + 1.58, 6.39, 0.074, 3.15, rust)
    w.line(-52.03, 4.46, 6.39, -52.03, 4.46, 7.12, 0.06, steel)
    w.block(-52.11, 7.12, 0.25, 1.69, 0, 0.4, 4.49, 'steel', base)
    w.tube(-51.44, base + 0.137, 7.09, 0.29, 0.27, steel, 'paint')
    w.tube(-51.44, base + 0.28, 7.09, 0.28, 0.013, 0x324350, 'glass')
    w.block(-51.44, 7.09, 0.56, 0.58, 0, 0.3, base + 0.3, 'steel', base)
    // Kitchenette and record shelf.
    solid(w, -46.12, 7.04, 0.93, 2.38, base, 0.82, 0x56746b, 'wood')
    w.box(-46.12, base + 0.855, 7.04, 1.01, 0.07, 2.46, 0xddcdb3, 'cracks')
    for (let i = 0; i < 4; i++) {
      w.box(
        -46.601,
        base + 0.44,
        6.14 + i * 0.587,
        0.038,
        0.72,
        0.55,
        0x438886,
        'paint',
      )
      w.box(
        -46.64,
        base + 0.69,
        6.14 + i * 0.587,
        0.052,
        0.045,
        0.36,
        ivory,
        'steel',
      )
    }
    w.prop('pot_enamel_01', -46.09, base + 0.91, 7.41, 1.3, -0.17)
    w.prop('potted_plant_02', -46.17, base + 0.91, 6.22, 0.88, PI)
    w.box(-45.86, base + 1.68, 7.04, 0.43, 0.065, 2.43, 0xd7b98d, 'wood')
    for (let i = 0; i < 10; i++)
      w.tube(
        -45.96,
        base + 1.85,
        6 + i * 0.21,
        0.08,
        0.27,
        i % 2 ? ivory : rust,
        'paint',
      )
    w.panel(
      -45.64,
      base + 2.45,
      6.51,
      2.71,
      1.07,
      'tile0',
      -PI / 2,
      0x98bbbb,
      0.57,
    )
    w.glow(-46.08, base + 1.638, 7.04, 0.06, 0.025, 2.36, 0xafffff, 2.4)
    w.lamp(-46.44, base + 1.51, 6.47, 0x89e0ff, 6, 3)
    furniture(w, 'sofa_03', -49.43, 8.22, 2.72, 0.92, 1.06, base, 0.97, PI)
    w.prop('potted_plant_02', -51.54, base, 8.48, 0.96, 2)
    w.prop('cardboard_box_01', -47.39, base, 8.38, 1.14, -0.3)
    w.prop('cardboard_box_01', -47.39, base + 0.39, 8.38, 0.88, 0.18)
    w.box(-50.55, base + 2.9, 2.99, 3.12, 0.083, 0.46, 0xb28e66, 'wood')
    books(w, -51.8, base + 2.95, 3, 18)
    w.panel(-49.1, base + 0.013, 6.87, 3.51, 1.63, 'rug', 0, ivory, 1, -PI / 2)
    lampshade(w, -48.17, 6.42, 6.73, h, 0xffbd76)
    w.lamp(-49, base + 1.35, 8.64, 0x43f4eb, 13, 5)
    w.lamp(-46.98, 5.75, 3.88, warm, 14, 6)
  })
}

export function furnishings(w: World) {
  paint('rug', 512, 256, (c) => {
    c.fillStyle = '#75261d'
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 10; i++) {
      c.strokeStyle = ['#d09356', '#2a2933', '#cf6641', '#304a4c'][i % 4]
      c.lineWidth = 2 + (i % 3)
      c.strokeRect(i * 3, i * 3, 512 - i * 6, 256 - i * 6)
    }
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 3; j++) {
        c.save()
        c.translate(64 + i * 64, 62 + j * 64)
        c.rotate(PI / 4)
        for (let k = 42; k > 0; k -= 9) {
          c.fillStyle = ['#c58051', '#c6a777', '#3a2a27', '#193334'][
            Math.floor(k / 9) % 4
          ]
          c.fillRect(-k / 2, -k / 2, k, k)
        }
        c.restore()
      }
    c.fillStyle = '#0806042b'
    for (let i = 0; i < 256; i += 3) c.fillRect(0, i, 512, 1)
  })
  w.mat('rug', { tex: 'rug', rough: 0.89 })
}

export function workshop(w: World) {
  const wall = (x: number, z: number, a: number, d: number) =>
    solid(w, x, z, a, d, grade, 4.81, 0xa1b7ae, 'cracks')
  wall(50.74, 19, 10.56, 0.24)
  wall(50.74, 26, 10.56, 0.24)
  wall(55.68, 22.5, 0.51, 7.15)
  wall(door.x, 19.85, 0.29, 1.71)
  wall(door.x, 24.65, 0.29, 2.7)
  solid(w, door.x, 22, 0.34, 2.64, 3.15, 1.79, 0xd99051, 'sheet')
  solid(w, 50.7, 22.49, 10.7, 7.3, 4.88, 0.21, trim, 'sheet')
  w.player.shutter = w.player.block(
    door.x,
    door.z,
    0.24,
    door.width,
    0,
    3.19,
    'steel',
  )
  w.box(50.58, 0.156, 22.5, 10.36, 0.018, 6.93, 0x939fa1, 'cracks')
  w.frame(45.29, 22, -PI / 2, () => {
    w.panel(
      0.13,
      4.03,
      0,
      5.51,
      1.26,
      sign(
        w,
        'РОТОР',
        'Э Л Е К Т Р О М А Ш И Н Ы    /    0 4',
        yellow,
        false,
        2,
      ),
    )
    w.box(0, 3.27, 0.53, 5.58, 0.126, 1.62, trim, 'iron')
    for (const a of [-1, 1]) {
      w.box(1.34 * a, 1.65, 0.09, 0.16, 3.21, 0.17, 0x995025, 'iron')
      for (let i = 0; i < 6; i++)
        w.box(
          1.34 * a,
          0.26 + i * 0.29,
          0.18,
          0.17,
          0.12,
          0.02,
          i % 2 ? black : yellow,
        )
    }
    w.glow(0, 3.16, 1.2, 3.86, 0.079, 0.12, warm, 3)
    w.lamp(0, 2.94, 1.22, warm, 24, 7, 1.5)
    w.box(-1.87, 1.57, 0.046, 0.41, 0.76, 0.064, 0x737e87, 'iron')
    w.box(-1.87, 1.54, 0.084, 0.31, 0.49, 0.032, trim, 'steel')
    w.box(-1.87, 1.48, 0.111, 0.24, 0.065, 0.091, yellow, 'paint')
    w.panel(
      -1.86,
      2.13,
      0.052,
      1.11,
      0.28,
      sign(w, 'СТОПОР', 'Р У Ч Н О Й', amber),
    )
    w.panel(2.62, 1.71, 0.04, 1.85, 2.82, 'machinery4')
  })
  for (const z of [18.84, 26.16]) {
    const side = z < 20 ? PI : 0
    for (let i = 0; i < 4; i++) {
      w.box(47 + i * 2.35, 2.51, z, 0.13, 4.86, 0.18, steel, 'iron')
      w.panel(
        48 + i * 2.35,
        2.55,
        z,
        1.77,
        3.6,
        i === 1 ? 'tile3' : i === 2 ? 'machinery4' : 'sheet',
        side,
      )
    }
    w.line(45.7, 4.71, z, 55.58, 4.71, z, 0.14, rust)
  }
  w.within('garage', () => {
    for (let i = 0; i < 5; i++) {
      const x = 46.82 + i * 1.94
      w.box(x, 4.56, 22.5, 0.15, 0.44, 6.9, steel, 'iron')
      w.line(x, 4.17, 19.31, x, 4.17, 20.78, 0.11, steel)
      w.line(x, 4.17, 20.78, x, 4.62, 21.14, 0.11, steel)
      if (i % 2 === 0) {
        w.box(x, 3.99, 22.45, 0.31, 0.14, 3.15, trim, 'iron')
        w.glow(x, 3.905, 22.45, 0.18, 0.038, 3.1, 0xc3eeff, 3.24)
        w.lamp(x, 3.72, 22.45, i === 4 ? 0x69daff : 0xceeaff, 29, 6)
      }
    }
    for (const z of [19.25, 25.75]) {
      w.box(50.65, 1.23, z, 9.79, 2.13, 0.085, pine, 'sheet')
      w.box(50.65, 2.31, z, 9.81, 0.071, 0.11, yellow, 'paint')
    }
    // Tool rail, milling head, vice, oil stains and a half-filled order book.
    solid(w, 49.94, 19.94, 5.86, 1.06, grade, 0.85, 0x4d5656, 'sheet')
    w.box(49.94, 1.026, 19.94, 5.99, 0.094, 1.13, 0xa18063, 'wood')
    for (let j = 0; j < 7; j++) {
      w.box(
        47.48 + j * 0.816,
        0.568,
        20.49,
        0.77,
        0.71,
        0.06,
        j % 3 ? pine : rust,
        'paint',
      )
      for (let k = 0; k < 4; k++)
        w.box(
          47.49 + j * 0.816,
          0.29 + k * 0.176,
          20.55,
          0.47,
          0.031,
          0.063,
          ash,
          'steel',
        )
    }
    w.prop('drill_press_01', 52, 1.076, 19.91, 1.54, -0.22)
    w.prop('bench_vice_01', 50.66, 1.081, 20.17, 1.14, 0.39)
    w.prop('binder_notebook', 49.78, 1.08, 19.91, 1.22, -0.16)
    w.prop('small_oil_can_01', 48.99, 1.078, 20.18, 1.25, 1.16)
    w.prop('metal_tool_chest', 47.75, 1.077, 19.79, 1.13, 0)
    w.panel(49.85, 1.89, 19.32, 2.84, 1.27, 'machinery5')
    w.box(49.76, 2.58, 19.47, 3.61, 0.12, 0.39, steel, 'iron')
    w.glow(49.72, 2.51, 19.61, 3.24, 0.037, 0.062, warm, 2.7)
    w.lamp(49.75, 2.28, 19.97, warm, 13, 4, 0.81)
    for (let j = 0; j < 6; j++) {
      const x = 48.77 + j * 0.32
      w.prop(
        'adjustable_wrench',
        x,
        1.56 + (j % 3) * 0.06,
        19.38,
        1.22 + (j % 3) * 0.41,
        0,
      )
      w.box(x, 2.07, 19.36, 0.084, 0.085, 0.12, yellow, 'paint')
    }
    w.panel(
      51.14,
      3.43,
      19.14,
      5.02,
      0.92,
      sign(w, '04  /  РОТОР', 'Ц Е Х    П Е Р Е М О Т К И', 0x6ae8ee, false, 1),
    )
    w.lamp(52, 3.45, 19.71, cyan, 13, 5)
    furniture(w, 'metal_stool_01', 48.27, 21.09, 0.49, 0.5, 0.89, 0.16)
    // Salvaged pump on a striped stand. A cutaway shows the copper windings.
    solid(w, 51.57, 22.92, 2.51, 1.05, 0.154, 0.69, 0xb37426, 'iron')
    w.box(51.57, 0.86, 22.92, 2.65, 0.14, 1.22, trim, 'iron')
    w.block(51.57, 22.92, 2.58, 1.13, 0, 0.7, 1.89, 'steel')
    for (let i = 0; i < 13; i++)
      w.box(
        50.45 + i * 0.185,
        0.59,
        22.376,
        0.093,
        0.37,
        0.036,
        black,
        'paint',
        0,
        0,
        0.43,
      )
    w.line(50.21, 1.414, 22.92, 52.92, 1.414, 22.92, 0.133, ash)
    for (let i = 0; i < 19; i++)
      w.line(
        50.64 + 0.1 * i,
        1.414,
        22.92,
        50.723 + 0.1 * i,
        1.414,
        22.92,
        i < 9 ? 0.36 : 0.47,
        i < 9 ? 0xbd683d : pine,
        'paint',
      )
    for (const x of [50.52, 51.51, 52.63]) {
      w.line(
        x - 0.061,
        1.414,
        22.92,
        x + 0.051,
        1.414,
        22.92,
        0.497,
        steel,
        'iron',
      )
      for (let i = 0; i < 12; i++) {
        const a = (PI * i) / 6
        w.line(
          x - 0.09,
          1.414 + 0.43 * sin(a),
          22.92 + 0.43 * cos(a),
          x + 0.08,
          1.414 + 0.43 * sin(a),
          22.92 + 0.43 * cos(a),
          0.037,
          ivory,
        )
      }
    }
    w.prop('small_oil_can_01', 50.58, 0.95, 23.39, 0.8, 0)
    w.lamp(50.6, 2.8, 22.67, 0xff8844, 9, 4)
    for (const dx of [-1, 1]) {
      w.box(51.57 + dx * 1.67, 0.169, 22.92, 0.054, 0.007, 1.98, yellow)
      w.box(51.57, 0.169, 22.92 + dx * 0.99, 3.4, 0.007, 0.054, yellow)
    }
    for (let j = 0; j < 3; j++) {
      furniture(
        w,
        'steel_frame_shelves_01',
        46.68 + j * 1.28,
        25.34,
        1.23,
        0.54,
        2.49,
        0.16,
        0.117,
        PI,
      )
      for (let k = 0; k < 4; k++)
        w.prop(
          (k + j) % 2 ? 'cardboard_box_01' : 'plastic_crate_02',
          46.63 + j * 1.28,
          0.27 + 0.558 * k,
          25.32,
          0.93,
          PI,
        )
    }
    for (let j = 0; j < 5; j++) {
      w.box(
        50.43 + j * 0.71,
        1.147,
        25.31,
        0.68,
        2,
        0.56,
        j === 2 ? trim : 0xc4913d,
        'iron',
      )
      w.box(50.29 + j * 0.71, 1.13, 25.009, 0.12, 0.05, 0.07, black, 'steel')
      for (let k = 0; k < 4; k++)
        w.box(
          50.43 + j * 0.71,
          1.75 + 0.054 * k,
          25.013,
          0.42,
          0.022,
          0.042,
          trim,
        )
    }
    w.block(51.84, 25.31, 3.51, 0.64, 0, 0.76, 2.17, 'steel')
    w.box(51.83, 1.14, 24.986, 0.6, 0.77, 0.04, 0x547684, 'iron')
    w.box(51.83, 1.14, 24.961, 0.41, 0.69, 0.033, trim, 'paint')
    for (let i = 0; i < 12; i++)
      w.box(
        51.72 + (i % 3) * 0.111,
        1.302 - Math.floor(i / 3) * 0.125,
        24.933,
        0.085,
        0.081,
        0.052,
        i === 11 ? yellow : ivory,
        'steel',
      )
    w.panel(
      51.83,
      1.6,
      24.98,
      0.61,
      0.163,
      sign(w, 'КОД', 'Р О Т О Р', amber),
      PI,
    )
    w.lamp(51.85, 2.51, 24.47, amber, 11, 4, 0.6)
    w.panel(55.39, 1.7, 24.08, 2.69, 2.03, 'tile4', -PI / 2)
    w.panel(
      55.36,
      2.93,
      24.08,
      2.58,
      0.53,
      sign(w, 'Т-4  /  04-Б', 'С Х Е М А   С Б О Р К И', cyan),
      -PI / 2,
    )
    w.lamp(54.62, 2.56, 24, cyan, 9, 4)
    furniture(
      w,
      'tool_cart',
      54.51,
      20.86,
      1.39,
      0.77,
      1.06,
      0.16,
      1.1,
      -PI / 2,
    )
    w.prop('metal_toolbox', 54.42, 1.22, 20.96, 1.08, 0.46)
    for (let i = 0; i < 4; i++)
      w.prop('old_tyre', 54.06 + i * 0.25, 0.163, 25.09, 1.16, PI / 2)
    w.block(54.44, 25.08, 1.06, 0.78, 0, 0.8, 0.89, 'steel')
  })
}
