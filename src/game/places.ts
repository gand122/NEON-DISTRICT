export const cast = [
  ['Лика Рэй', 'информатор', -44, 32.5],
  ['Сол', 'бармен', -36.5, 37.14],
  ['Доктор Юна', 'медик', -44.5, -4],
  ['Кэн Мори', 'представитель «Астер»', 36, 17],
  ['Грач', 'бригадир ночной смены', -36, -19],
  ['Ника Вольт', 'пиратское радио', -48, 12.5],
] as const
export const spots = {
  lika: { x: -44, z: 32.5, name: 'Лика Рэй', npc: 0 },
  bar: { x: -36.5, z: 37.14, name: 'Сол', npc: 1 },
  medic: { x: -44.5, z: -4, name: 'Доктор Юна', npc: 2 },
  mori: { x: 36, z: 17, name: 'Кэн Мори', npc: 3 },
  rook: { x: -36, z: -19, name: 'Грач', npc: 4 },
  nika: { x: -48, z: 12.5, name: 'Ника Вольт', npc: 5 },
  log: { x: -49, z: -34, name: 'Табельная будка', npc: -1 },
  manifest: { x: 48, z: 28, name: 'Архив накладных', npc: -1 },
  service: { x: 53.4, z: -6.83, name: 'Сервисная галерея', npc: -1 },
  gate: { x: 30, z: -5.5, name: 'Связь с проходной', npc: -1 },
  sensor: { x: 27, z: -25, name: 'Пульт очистки', npc: -1 },
  core: { x: 46, z: -41, name: 'Самописец «Якорь»', npc: -1 },
  escrow: { x: -46, z: 36.8, name: 'Ячейка 317', npc: -1 },
  supply: { x: 22, z: 3, name: 'Склад снабжения', npc: -1 },
  cache: { x: 1.55, z: -23, name: 'Ящик патруля', npc: -1 },
} as const
export type Id = keyof typeof spots
export const ids = Object.keys(spots) as Id[]
export const targets = [
  { x: 78, z: -6 },
  { x: 73, z: -12 },
  { x: 83, z: -17 },
  { x: 75.5, z: -24 },
]
export const covers = [
  [25, -14],
  [40, -19],
  [31, -29],
  [22, -33],
  [38, -31],
  [44, -25],
] as const
