import { paint, rand, pick } from '../render/assets'
import { World } from './builder'
export function art() {
  paint('noise', 512, 512, (g) => {
    const field = new Float32Array(512 * 512)
    for (let n = 4; n <= 512; n *= 2) {
      const f = Float32Array.from({ length: n * n }, () => rand() - 0.5)
      const at = (x: number, y: number) => f[(x % n) + (y % n) * n]
      const smooth = (x: number) => x * x * (3 - 2 * x)
      for (let j = 0; j < 512; j++)
        for (let i = 0; i < 512; i++) {
          const x = (i * n) / 512,
            y = (j * n) / 512,
            a = Math.floor(x),
            b = Math.floor(y),
            p = smooth(x - a),
            q = smooth(y - b)
          field[i + j * 512] +=
            (((at(a, b) * (1 - p) + at(a + 1, b) * p) * (1 - q) +
              (at(a, b + 1) * (1 - p) + at(a + 1, b + 1) * p) * q) *
              0.93) /
            Math.pow(n, 0.31)
        }
    }
    const pixels = g.createImageData(512, 512)
    field.forEach((v, i) =>
      pixels.data.set(
        [
          Math.min(255, Math.max(0, 128 + v * 255)),
          rand() * 255,
          rand() * 255,
          255,
        ],
        i * 4,
      ),
    )
    g.putImageData(pixels, 0, 0)
  })
  paint('windows', 1024, 1024, (g) => {
    g.fillStyle = '#0c1520'
    g.fillRect(0, 0, 1024, 1024)
    for (let j = 0; j < 12; j++)
      for (let i = 0; i < 16; i++) {
        const x = i * 64,
          y = j * 85.33
        g.fillStyle = pick(['#121f2b', '#182835', '#101a24'])
        g.fillRect(x + 2, y, 60, 78)
        g.fillStyle =
          rand() < 0.7
            ? '#090f16'
            : pick(['#82b2c2', '#435964', '#b89364', '#487494', '#d9e3dd'])
        g.fillRect(x + 6, y + 9, 48, 44)
        g.fillStyle = '#08101b'
        g.fillRect(x + 24, y + 9, 3, 44)
        g.fillRect(x + 6, y + 22, 48, 3)
        if (rand() < 0.45) {
          g.fillStyle = '#101926b0'
          g.fillRect(x + 5, y + 24, 50, rand() * 31)
        }
        for (let k = 0; k < 4; k++) g.fillRect(x + 8, y + 59 + k * 4, 45, 2)
      }
  })
  // Distant city panorama used by glass and lacquer outside of the ground mirror.
  paint('panorama', 1536, 512, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 512)
    sky.addColorStop(0, '#1c3745')
    sky.addColorStop(0.47, '#446783')
    sky.addColorStop(0.5, '#182736')
    sky.addColorStop(1, '#070d1a')
    g.fillStyle = sky
    g.fillRect(0, 0, 1536, 512)
    for (let i = 0; i < 42; i++) {
      const x = i * 38,
        y = 32 + Math.sin(i * 0.27) * 39 + ((i * 137) % 109)
      g.fillStyle = i % 2 ? '#101521' : '#081017'
      g.fillRect(x, y, 39, 288 - y)
      for (let j = 0; j < 7; j++) {
        g.fillStyle = ['#ccd9ff', '#557985', '#132b35', '#ffb56a', '#344351'][
          (i * 3 + j * 7) % 5
        ]
        g.fillRect(x + 4, y + j * 17, 22, 4)
      }
      if (i % 3 == 0) {
        g.fillStyle = ['#ff3423', '#6affff', '#fff695', '#ff4488'][i % 4]
        g.shadowBlur = 14
        g.shadowColor = g.fillStyle
        g.fillRect(x + 2, 138 + (i % 4) * 16, 9, 83)
        g.fillRect(x - 25, 244, 56, 4)
        g.shadowBlur = 0
      }
    }
  })
  paint('room', 256, 256, (g) => {
    const grd = g.createLinearGradient(0, 0, 0, 256)
    grd.addColorStop(0, '#556169')
    grd.addColorStop(0.22, 'white')
    grd.addColorStop(1, '#45505b')
    g.fillStyle = grd
    g.fillRect(0, 0, 256, 256)
    g.fillStyle = '#101a21a0'
    for (let i = 0; i < 32; i++) g.fillRect(0, i * 8, 256, 3)
    g.fillRect(0, 0, 39, 256)
    g.fillRect(201, 0, 55, 256)
    g.fillStyle = '#10181f'
    g.fillRect(123, 0, 8, 256)
    g.fillRect(0, 64, 256, 7)
    for (let i = 0; i < 10; i++)
      g.fillRect(rand() * 256, 218 + rand() * 40, rand() * 23, 42)
  })
}
export function sign(
  w: World,
  title: string,
  sub: string,
  col: number,
  vertical = false,
  style = 0,
) {
  const key = title + sub
  if (w.materials[key]) return key
  const ink = '#' + col.toString(16).padStart(6, '0')
  const W = vertical ? 256 : 1024,
    H = vertical ? 1024 : 256
  paint(key, W, H, (g) => {
    const bg = style === 2 ? ink : '#0b1015'
    g.fillStyle = bg
    g.fillRect(0, 0, W, H)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const fg = style === 2 ? '#10131c' : ink
    g.fillStyle = fg
    g.strokeStyle = fg
    g.lineWidth = 5
    if (style === 0 || style === 2) {
      g.beginPath()
      g.roundRect(11, 11, W - 22, H - 22, 16)
      g.stroke()
      g.lineWidth = 2
      g.strokeRect(21, 21, W - 42, H - 42)
    }
    if (style !== 2) {
      g.shadowColor = ink
      g.shadowBlur = 15
    }
    if (vertical) {
      const step = 802 / title.length
      g.font = 'bold ' + Math.min(192, step * 0.94) + 'px Port, sans-serif'
      Array.from(title).forEach((letter, i) => {
        if (style === 1) g.strokeText(letter, 128, 56 + step * (i + 0.48))
        else g.fillText(letter, 128, 56 + step * (i + 0.48))
      })
      g.fillRect(42, 884, 172, 4)
      g.font = 'bold 44px sans-serif'
      g.fillText(sub, 128, 938, 185)
    } else {
      g.font = 'italic 1000 152px Arial, Port, sans-serif'
      if (style == 1) g.strokeText(title, 512, 108, 902)
      else g.fillText(title, 512, 108, 902)
      g.font = 'bold 34px monospace, Port'
      g.fillText(sub, 512, 201, 780)
      g.fillRect(56, 198, 62, 4)
      g.fillRect(905, 198, 62, 4)
    }
    g.shadowBlur = 0
    g.fillStyle = '#00000039'
    for (let i = 0; i < H; i += 5) g.fillRect(0, i, W, 1)
  })
  return w.mat(key, { tex: key, emit: style === 2 ? 1.48 : 3, glow: true })
}
