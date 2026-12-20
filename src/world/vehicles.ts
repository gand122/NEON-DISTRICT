import * as T from 'three'
import { World, PI, trim, ash, black, steel, ivory, red } from './builder'
import { sign } from './art'
// Y, half width, front, rear, corner radius, offset of the side section
type Profile = [number, number, number, number, number, number]
function coachwork(rings: Profile[]) {
  const vertices: number[] = [],
    indices: number[] = []
  for (let i = 0; i < rings.length; i++) {
    const [y, w, f, b, r, dy] = rings[i]
    for (let corner = 0; corner < 4; corner++) {
      const signX = corner === 0 || corner === 3 ? 1 : -1,
        signZ = corner < 2 ? 1 : -1
      for (let j = 0; j <= 5; j++) {
        const a = PI * 0.5 * (corner + j / 5),
          s = Math.sin(a),
          c = Math.cos(a)
        vertices.push(
          (w - r) * signX + c * r,
          y + dy * Math.abs(c),
          (signZ === 1 ? b - r : f + r) + s * r,
        )
      }
    }
    if (i)
      for (let k = 0; k < 24; k++) {
        const a = (i - 1) * 24 + k,
          b = (i - 1) * 24 + ((k + 1) % 24)
        indices.push(a, a + 24, b, b, a + 24, b + 24)
      }
  }
  const top = vertices.length / 3 - 24
  for (let j = 1; j < 23; j++) indices.push(top, top + j + 1, top + j)
  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  mesh.setIndex(indices)
  mesh.computeVertexNormals()
  return mesh
}
export function vehicle(
  w: World,
  x: number,
  z: number,
  angle: number,
  c: number,
  model: number,
) {
  w.frame(x, z, angle, () => {
    const wagon = model === 1,
      lift = wagon ? 0.125 : 0,
      back = wagon ? 1.83 : 1.75,
      roof = wagon ? 1.64 : 0.88
    w.block(0, 0, 1.98, 4.59, 0, 1, 1.42 + lift, 'steel')
    w.shape(
      coachwork([
        [0.17, 0.82, -2.16, 2.13, 0.23, 0],
        [0.26, 0.98, -2.3, 2.27, 0.21, 0.03],
        [0.35, 0.996, -2.326, 2.28, 0.226, 0.03],
        [0.52, 0.991, -2.32, 2.27, 0.21, 0.02],
        [0.64, 1, -2.3, 2.26, 0.22, 0.02],
        [0.75, 0.979, -2.22, 2.24, 0.24, 0.055],
        [0.85 + lift, 0.906, -1.34, 2.11, 0.22, 0.021],
      ]),
      0,
      0,
      0,
      1,
      1,
      1,
      c,
      'paint',
    )
    w.shape(
      coachwork([
        [0.83 + lift, 0.913, -1.41, back, 0.18, 0],
        [1.286 + lift, 0.69, -0.55, roof, 0.212, 0.025],
        [1.34 + lift, 0.668, -0.45, roof - 0.09, 0.21, 0.017],
      ]),
      0,
      0,
      0,
      1,
      1,
      1,
      0x1e3541,
      'glass',
    )
    w.shape(
      coachwork([
        [1.286 + lift, 0.714, -0.588, roof + 0.04, 0.184, 0.023],
        [1.37 + lift, 0.674, -0.4, roof - 0.13, 0.215, 0],
        [1.394 + lift, 0.57, -0.27, roof - 0.26, 0.18, 0],
      ]),
      0,
      0,
      0,
      1,
      1,
      1,
      c,
      'paint',
    )
    for (const s of [-1, 1]) {
      w.line(
        s * 0.854,
        0.85 + lift,
        -1.306,
        s * 0.637,
        1.346 + lift,
        -0.47,
        0.049,
        c,
        'paint',
      )
      w.line(
        s * 0.886,
        0.854 + lift,
        0.24,
        s * 0.7,
        1.331 + lift,
        0.18,
        0.056,
        trim,
      )
      w.line(
        s * 0.846,
        0.864 + lift,
        back - 0.126,
        s * 0.646,
        1.306 + lift,
        roof - 0.09,
        0.084,
        c,
        'paint',
      )
      w.box(s * 0.967, 0.58, 0.02, 0.081, 0.063, 4.08, black, 'steel')
      w.box(s * 0.984, 0.265, 0, 0.096, 0.123, 2.41, trim, 'steel')
      for (const q of [-1, 1]) {
        w.box(
          s * 0.978,
          0.739,
          0.071 + q * 0.568,
          0.027,
          0.039,
          0.183,
          steel,
          'steel',
        )
        w.box(s * 0.993, 0.54, 0.24 + q * 0.897, 0.022, 0.49, 0.017, black)
      }
      w.line(
        s * 0.859,
        0.88 + lift,
        -0.83,
        s * 1.1,
        0.94 + lift,
        -0.84,
        0.039,
        black,
      )
      w.box(s * 1.09, 0.973 + lift, -0.826, 0.238, 0.101, 0.153, c, 'paint')
      w.box(s * 1.09, 0.933 + lift, -0.826, 0.245, 0.041, 0.165, black, 'steel')
      w.line(s * 0.81, 0.8 + lift, -1.47, s * 0.78, 0.74, -2.175, 0.017, trim)
      w.line(
        s * 0.89,
        0.842 + lift,
        -1.46,
        s * 0.907,
        0.842 + lift,
        back,
        0.018,
        steel,
      )
      w.line(s * 0.974, 0.72, -1.96, s * 0.975, 0.72, 2.01, 0.018, trim)
      w.line(s * 0.94, 0.341, -1.03, s * 0.965, 0.341, 0.98, 0.031, ash)
      w.line(
        s * 0.8,
        0.894 + lift,
        -1.313,
        s * 0.66,
        1.304 + lift,
        -0.503,
        0.016,
        black,
      )
      w.line(
        s * 0.82,
        0.882 + lift,
        -1.318,
        s * 0.113,
        0.928 + lift,
        -1.23,
        0.019,
        black,
      )
      w.line(
        s * 0.82,
        0.906 + lift,
        -1.328,
        s * 0.34,
        0.97 + lift,
        -1.167,
        0.013,
        trim,
      )
      w.box(s * 0.66, 0.352, 2.33, 0.41, 0.132, 0.034, black, 'steel')
      for (let i = 0; i < 6; i++)
        w.box(
          s * 0.66,
          0.299 + i * 0.021,
          2.356,
          0.38,
          0.008,
          0.02,
          steel,
          'steel',
        )
      for (let i = 0; i < 4; i++)
        w.box(
          s * 0.635,
          0.25 + i * 0.037,
          -2.34,
          0.353,
          0.018,
          0.02,
          trim,
          'steel',
        )
      if (model === 2)
        w.box(
          s * 0.523,
          0.796,
          -1.72,
          0.074,
          0.023,
          0.82,
          ivory,
          'plain',
          0,
          -0.116,
        )
      w.box(s * 1.09, 0.973 + lift, -0.74, 0.202, 0.085, 0.014, ash, 'glass')
      for (const at of [-1.46, 1.47]) {
        w.tube(s * 0.921, 0.369, at, 0.374, 0.258, 0x0c0e0f, 'plain', 0, PI / 2)
        w.tube(s * 1.046, 0.37, at, 0.267, 0.037, steel, 'steel', 0, PI / 2)
        w.tube(s * 1.06, 0.37, at, 0.236, 0.041, black, 'steel', 0, PI / 2)
        w.tube(s * 1.094, 0.37, at, 0.09, 0.04, trim, 'steel', 0, PI / 2)
        for (let j = 0; j < 10; j++) {
          w.box(
            s * 1.086,
            0.37 + 0.145 * Math.sin(j * 0.628),
            at + 0.145 * Math.cos(j * 0.628),
            0.021,
            0.038,
            0.181,
            ash,
            'steel',
            0,
            -j * 0.628 + 0.17,
          )
          const t = (j * PI) / 10
          w.line(
            s * 1.003,
            0.37 + 0.409 * Math.sin(t),
            at + 0.414 * Math.cos(t),
            s * 1.003,
            0.37 + 0.409 * Math.sin(t + 0.318),
            at + 0.414 * Math.cos(t + 0.318),
            0.051,
            trim,
          )
        }
        w.lights.contact(
          w.point(s * 0.92, 0, at).x,
          w.point(s * 0.92, 0, at).z,
          0.43,
          0.51,
        )
      }
      w.box(0, 0.558, s * 2.293, 1.79, 0.215, 0.059, 0x12161a, 'glass')
      w.box(0, 0.319, s * 2.287, 1.7, 0.157, 0.088, trim, 'steel')
      w.panel(
        0,
        0.338,
        s * 2.34,
        0.506,
        0.142,
        sign(w, '港 ' + (418 + model * 127), 'M I N A M I', 0xe8edcb, false, 2),
        s === 1 ? 0 : PI,
        0xffffff,
        0.29,
      )
      for (let i = 0; i < 3; i++)
        w.glow(
          s * (0.611 + i * 0.109),
          0.614,
          2.331,
          0.086,
          0.117,
          0.023,
          red,
          4,
        )
      w.glow(
        s * 0.617,
        0.643,
        -2.338,
        0.502,
        0.044,
        0.032,
        0xc0eaff,
        model === 0 ? 0.37 : 3.3,
      )
      w.glow(s * 0.859, 0.613, -2.338, 0.032, 0.092, 0.03, 0xff8826, 2)
      w.tube(s * 0.642, 0.213, 2.29, 0.079, 0.15, steel, 'steel', PI / 2)
      w.tube(s * 0.642, 0.213, 2.369, 0.063, 0.01, black, 'plain', PI / 2)
    }
    if (!wagon)
      for (let k = 0; k < 7; k++)
        w.box(
          0,
          0.924 + k * 0.057,
          1.62 - k * 0.108,
          1.51 - 0.043 * k,
          0.023,
          0.088,
          trim,
          'steel',
        )
    else
      for (const q of [-1, 1])
        w.box(q * 0.55, 1.59, 0.49, 0.07, 0.07, 1.88, trim)
    w.glow(0, 0.612, 2.331, 1.17, 0.029, 0.024, red, 3.8)
    w.lamp(0, 0.63, 2.53, red, 4.3, 3.43, 1.36)
    if (model !== 0) w.lamp(0, 0.62, -2.68, 0x99deff, 6, 4.1, 1.15)
    w.box(0, 0.904 + lift, 2.04, 1.74, 0.054, 0.21, c, 'paint')
    if (wagon) {
      w.box(0, 1.66, 0.48, 1.45, 0.125, 1.96, trim, 'steel')
      for (let i = 0; i < 7; i++)
        w.box(0, 1.748, i * 0.3 - 0.37, 1.42, 0.053, 0.08, steel, 'steel')
      w.box(0, 1.545, -0.523, 1.3, 0.093, 0.092, trim)
      for (let i = 0; i < 4; i++)
        w.glow(
          i * 0.288 - 0.437,
          1.54,
          -0.58,
          0.22,
          0.031,
          0.042,
          0xff8826,
          1.5,
        )
    }
    w.box(
      0,
      0.819 + lift * 0.48,
      -1.63,
      0.93,
      0.051,
      0.37,
      trim,
      'steel',
      0,
      -0.116,
    )
    for (let j = 0; j < 5; j++)
      w.box(
        0,
        0.85 + lift * 0.48,
        -1.77 + j * 0.066,
        0.85,
        0.047,
        0.021,
        black,
        'steel',
      )
  })
}
