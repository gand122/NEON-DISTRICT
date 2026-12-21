import type { Game } from './game'
import type { Reply } from './contract'
import { dist, turn, facing } from '../simulation/space'
import { inHome, inShop, passage } from '../simulation/levels'

export const landmarks = [
  { x: -44.35, z: 12.62, name: 'КВ. 08', place: 'home' },
  { x: -29.12, z: 16, name: 'Т-4', place: 'west' },
  { x: 29.12, z: 16, name: 'Т-4', place: 'east' },
  { x: 45.28, z: 22, name: 'РОТОР', place: 'shop' },
] as const

export const discoveries = {
  memo: { x: -49.8, z: 5.25, y: 4.53, name: 'Записка на сушилке' },
  water: { x: -51.91, z: 7.12, y: 4.46, name: 'Перекрыть воду' },
  breaker: { x: -54.57, z: 2.86, y: 7.08, name: 'Щиток 08' },
  release: { x: 45.22, z: 20.13, y: 1.55, name: 'Снять стопор ворот' },
  ledger: { x: 49.78, z: 19.79, y: 1.2, name: 'Книга заказов' },
  plan: { x: 55.18, z: 24.06, y: 1.62, name: 'Чертёж привода' },
  safe: { x: 51.83, z: 24.91, y: 1.1, name: 'Сервисный сейф' },
  roster: { x: -9, z: 14.6, y: -2.42, name: 'Памятка обходчику' },
  kit: { x: 8.6, z: 17.1, y: -3.03, name: 'Сумка обходчика' },
} as const
export type Discovery = keyof typeof discoveries
export const emptyExploration = () => ({
  home: false,
  shop: false,
  west: false,
  east: false,
  water: false,
  breaker: false,
  release: false,
  safe: false,
  kit: false,
  ledger: false,
  plan: false,
  memo: false,
  roster: false,
})
export type Exploration = ReturnType<typeof emptyExploration>

export function discover(g: Game) {
  const { p, explored: s } = g
  if (g.b.range) return
  const place = inHome(p.x, p.z)
    ? 'home'
    : inShop(p.x, p.z)
      ? 'shop'
      : passage(p.x, p.z) && p.feet < -0.6 && Math.abs(p.x) > 18
        ? p.x < 0
          ? 'west'
          : 'east'
        : undefined
  if (!place || s[place]) return
  s[place] = true
  g.pending = true
  g.message(
    'На карте   /   ' +
      {
        home: 'Квартира 08',
        shop: 'Мастерская «Ротор»',
        west: 'Т-4 · рынок',
        east: 'Т-4 · порт',
      }[place],
  )
}
export function inspection(g: Game) {
  const { p, explored: s } = g
  if (g.b.range || g.b.danger || p.hp <= 0) return
  let best = 2.85,
    chosen: Discovery | undefined
  for (const key of Object.keys(discoveries) as Discovery[]) {
    const q = discoveries[key]
    if (s[key] && ['release', 'water', 'breaker', 'safe', 'kit'].includes(key))
      continue
    const d = dist(q, p)
    if (d > 2.42 || Math.abs(q.y - p.y) > 1.85) continue
    const angle = Math.abs(turn(facing(p, q) - p.yaw))
    if (angle > 0.95 && d > 0.46) continue
    const score = d + angle * 0.65
    if (score >= best || !p.visible(p, q)) continue
    chosen = key
    best = score
  }
  return chosen
}
export function syncShutter(g: Game) {
  const door = g.p.shutter
  if (door) {
    door.low = g.explored.release ? 3.16 : -1
    g.b.nav.invalidate()
  }
}
export function investigate(g: Game, key: Discovery) {
  const { b, q, explored: s } = g
  const show = (title: string, text: string, choices: Reply[] = []) => {
    q.dialog = {
      id: 'discovery',
      title,
      text,
      npc: -1,
      role: discoveries[key].name,
      choices: choices.length ? choices : [['Закрыть', q.close]],
    }
  }
  const done = (msg: string) => {
    s[key] = true
    b.emit({ sound: 'grab' })
    g.pending = true
    g.message(msg)
  }
  switch (key) {
    case 'memo':
      s.memo = true
      g.pending = true
      show(
        'Для Таи',
        'Если сушилка опять выбьет свет, не трогай щиток мокрыми руками. Поверни красный вентиль у батареи, потом подними автомат наверху. За спасённые плёнки заплачу. Вся первая неделя рынка на этих негативах.\n\nЛев',
      )
      break
    case 'water':
      done('Вентиль закрыт   /   протечка остановлена')
      break
    case 'breaker':
      if (!s.water)
        show(
          'Аварийное отключение',
          'Вода под сушилкой на нижнем этаже. Защита не даст включить питание, пока течёт батарея.',
        )
      else {
        q.s.money += 85
        done('Сушилка запущена   /   +85 ₡')
        show(
          'Питание восстановлено',
          'Гул вернулся. На световом столе проступает ряд палаток на ещё пустой набережной. Сушка продолжена. Перевод от Льва за спасённый заказ — 85 ₡.',
        )
      }
      break
    case 'release':
      done('Стопор снят   /   ворота разблокированы')
      syncShutter(g)
      break
    case 'ledger':
      s.ledger = true
      g.pending = true
      show(
        'Заказы · последняя страница',
        '046  /  Помпа Т-4. Ремонт оплачен обходчиками, из городской сметы вычеркнут. Старый привод оставили на стенде.\n\nРебята, ящики забрали не все. Введите номер последнего оплаченного заказа на сейфе у жёлтых шкафов.',
      )
      break
    case 'plan':
      s.plan = true
      g.pending = true
      show(
        'Ротор · 04-Б',
        'На полях карандашом нарисован путь к лестнице слева от портовой конторы. Внизу приписка.\n\n«Ночью затопило третий пролёт. Запустили нашу помпу. До рынка снова можно пройти под дорогой».',
      )
      break
    case 'safe': {
      const code = (n: string): Reply => [
        n,
        () => {
          if (n !== '046') {
            show(
              'Нет доступа',
              'Код не принят. Подсказка на корпусе — «Последний оплаченный заказ».',
            )
            return
          }
          b.reserve[0] += 12
          b.reserve[1] += 30
          q.s.money += 120
          done('Тайник открыт   /   +120 ₡')
          show(
            'Заначка «Ротора»',
            'Под двойным дном нашлись 12 патронов для «Грани», 30 для «Вала» и 120 ₡ в старом конверте с расчётным листком.',
          )
        },
      ]
      show(
        'Сейф мастера',
        'На панели стёрты почти все цифры. Какой номер стоит в книге заказов?',
        [code('406'), code('046'), code('064'), ['Отойти', q.close]],
      )
      break
    }
    case 'roster':
      s.roster = true
      g.pending = true
      s.east = s.west = true
      show(
        'Т-4 · ночной обход',
        'Западная лестница выходит к палатке с горячей едой. Восточная — к портовой конторе. После паводка аптечку оставили у синего коллектора, за насосной станцией. Возьми, если нужно.',
      )
      break
    case 'kit': {
      const health = Math.min(100 - g.p.hp, 35)
      g.p.hp += health
      b.reserve[0] += 8
      done(
        'Сумка   /   +8 патронов' +
          (health ? '   ·   +' + health + ' здоровья' : ''),
      )
      break
    }
  }
}
