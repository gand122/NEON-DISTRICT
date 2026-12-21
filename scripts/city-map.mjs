// Run npm run test:city first to export the current collision survey.
import { chromium } from 'playwright'
import { readFileSync, writeFileSync } from 'node:fs'

const output = 'screenshots/city'
const images = [
  '.qa/city/survey.png',
  ...['lab', 'tunnel', 'garage'].map((name) => output + '/' + name + '.jpg'),
].map(
  (path) =>
    'data:image/' +
    (path.endsWith('.png') ? 'png' : 'jpeg') +
    ';base64,' +
    readFileSync(path).toString('base64'),
)
const br = await chromium.launch({ args: ['--no-sandbox'] })
try {
  const page = await br.newPage({ offline: true })
  const result = await page.evaluate(async (images) => {
    const canvas = document.createElement('canvas'),
      c = canvas.getContext('2d')
    const pics = await Promise.all(
      images.map(async (source) => {
        const img = new Image()
        img.src = source
        await img.decode()
        return img
      }),
    )
    canvas.width = 1760
    canvas.height = 1120
    const navy = '#07131d',
      light = '#def3f0',
      aqua = '#64f7d8',
      gold = '#ffd283',
      grey = '#96b6c6'
    const rect = (x, y, w, h, fill) => {
      c.fillStyle = fill
      c.fillRect(x, y, w, h)
    }
    const text = (
      s,
      x,
      y,
      px,
      color = light,
      align = 'left',
      bold = true,
      shadow = false,
    ) => {
      c.font = (bold ? 'bold ' : '') + px + 'px "DejaVu Sans"'
      c.textAlign = align
      c.textBaseline = 'middle'
      c.lineJoin = 'round'
      if (shadow) {
        c.lineWidth = 5
        c.strokeStyle = '#07131de6'
        c.strokeText(s, x, y)
      }
      c.fillStyle = color
      c.fillText(s, x, y)
    }
    const line = (x, y, x2, y2, stroke, w = 2) => {
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x2, y2)
      c.strokeStyle = stroke
      c.lineWidth = w
      c.stroke()
    }
    const index = (s, x, y, color) => {
      c.beginPath()
      c.arc(x, y, 21, 0, Math.PI * 2)
      c.fillStyle = color
      c.fill()
      c.strokeStyle = navy
      c.lineWidth = 4
      c.stroke()
      text(s, x, y + 1, 19, navy, 'center')
    }
    rect(0, 0, 1760, 1120, navy)
    rect(32, 32, 8, 56, aqua)
    text('NEON DISTRICT', 57, 57, 38)
    text('МИНАМИ    /    КАРТА ИССЛЕДОВАНИЯ', 468, 59, 23, aqua)
    text('СЕКТОР    07', 1724, 58, 18, grey, 'right')
    const X = (x) => 632 + x * 10,
      Y = (z) => 614 + z * 10
    c.drawImage(pics[0], 32, 114, 1200, 960)
    c.strokeStyle = '#4b6979'
    c.lineWidth = 2
    c.strokeRect(32, 114, 1200, 960)
    for (const [name, x, z] of [
      ['Х И Г А С И', -36, -29],
      ['Р Ы Н О К', -34, 21.9],
      ['С Т В О Р', 34, -24],
      ['П О Р Т', 33, 28],
    ]) {
      text(name, X(x), Y(z), 25, light, 'center', true, true)
    }
    c.save()
    c.translate(X(0), Y(-8))
    c.rotate(-Math.PI / 2)
    text('М И Н А М И', 0, 0, 23, light, 'center', true, true)
    c.restore()
    for (const [title, x, z] of [
      ['КЛИНИКА', -42, -4],
      ['БАР «ОТЛИВ»', -40, 33],
      ['ПРОХОДНАЯ', 34, -11],
      ['АРХИВ', 44.5, -39],
      ['АСТЕР', 36, 21.5],
    ]) {
      text(title, X(x), Y(z), 16, grey, 'center', true, true)
    }
    for (const [x, z, r] of [
      [-13, 21.8, Math.PI],
      [-13, -15.7, Math.PI],
      [13, 7.36, 0],
      [13, -29.65, 0],
    ]) {
      c.save()
      c.translate(X(x), Y(z))
      c.rotate(r)
      line(-13, 0, 11, 0, light, 2.4)
      line(3, -6, 11, 0, light, 2.4)
      line(3, 6, 11, 0, light, 2.4)
      c.restore()
    }
    const y = Y(16)
    line(X(-29), y, X(29), y, navy, 14)
    c.setLineDash([12, 7])
    line(X(-29), y, X(29), y, aqua, 5)
    c.setLineDash([])
    text('Т-4   /   ПОД ДОРОГОЙ', X(0), y - 23, 17, aqua, 'center', true, true)
    for (const x of [-29, 29]) index('02', X(x), y, aqua)
    index('01', X(-44.35), Y(12.62), gold)
    index('03', X(45.28), Y(22), gold)
    text('КВ. 08', X(-44.35), Y(12.62) - 35, 17, gold, 'center', true, true)
    text('РОТОР', X(50.7), Y(22), 16, gold, 'center', true, true)
    const start = Y(40.4)
    c.beginPath()
    c.moveTo(X(0), start - 17)
    c.lineTo(X(0) + 12, start + 11)
    c.lineTo(X(0), start + 5)
    c.lineTo(X(0) - 12, start + 11)
    c.closePath()
    c.fillStyle = light
    c.fill()
    text('СТАРТ', X(0) + 25, start, 17, light, 'left', true, true)
    line(67, 1040, 167, 1040, light, 4)
    for (let i = 0; i < 3; i++)
      line(67 + 50 * i, 1034, 67 + 50 * i, 1046, light, 2)
    text('10 м', 183, 1040, 16, light, 'left', true, true)
    text('С', 1183, 158, 18, light, 'center')
    line(1183, 180, 1183, 217, light, 3)
    line(1173, 195, 1183, 177, light, 3)
    line(1193, 195, 1183, 177, light, 3)
    const notes = [
      [
        'Квартира 08',
        'У киоска «Плёнка» поднимитесь по',
        'наружной лестнице. Осмотрите сушилку.',
      ],
      [
        'Переход Т-4',
        'Лестницы у рынка и порта соединены',
        'подземной галереей. Вход с двух сторон.',
      ],
      [
        'Мастерская «Ротор»',
        'К востоку от конторы «Астер» найдите',
        'стопор слева от ворот и книгу заказов.',
      ],
    ]
    for (let i = 0; i < notes.length; i++) {
      const [title, row1, row2] = notes[i],
        top = 114 + 317 * i,
        col = i === 1 ? aqua : gold
      const x = 1264,
        width = 462,
        img = pics[i + 1],
        h = 177,
        sh = (img.width * h) / width
      c.drawImage(
        img,
        0,
        (img.height - sh) / 2,
        img.width,
        sh,
        x,
        top,
        width,
        h,
      )
      rect(x, top, 70, 37, navy)
      text('0' + (i + 1), x + 27, top + 14, 21, col, 'center')
      text(title, x, top + 210, 25, col)
      text(row1, x, top + 249, 19, light, 'left', false)
      text(row2, x, top + 277, 19, light, 'left', false)
    }
    text('M   Карта района', 1264, 1064, 17, grey)
    text('E   Взаимодействие', 1726, 1064, 17, grey, 'right')
    return canvas.toDataURL()
  }, images)
  writeFileSync(
    output + '/map.png',
    Buffer.from(result.split(',')[1], 'base64'),
  )
} finally {
  await br.close()
}
