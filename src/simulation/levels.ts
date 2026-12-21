// The outside stairs are split out of the street mesh. The road and the
// utility gallery overlap in XZ, so feet height selects the active deck.
export const grade = 0.146
export const homeFloor = grade + 3.2,
  loftFloor = homeFloor + 2.4
export const galleryFloor = grade - 4
export const inHome = (x: number, z: number) =>
  x >= -56 && x <= -45.5 && z >= 2.5 && z <= 9
export const inShop = (x: number, z: number) =>
  x >= 45.5 && x < 56 && z >= 19 && z < 26
export const passage = (x: number, z: number) =>
  Math.abs(x) < 29 && Math.abs(z - 16) < 1.65
const climb = (d: number, count: number) =>
  Math.min(count, Math.ceil(d * 2)) * 0.2
export function deck(x: number, z: number) {
  if (x >= -45.5 && x <= -43.2 && z >= 2.5 && z < 12.5)
    return grade + climb(12.5 - z, 16)
  if (inHome(x, z)) {
    if (z < 4.6) return x <= -47 ? homeFloor + climb(-47 - x, 12) : homeFloor
    return x < -52.3 ? loftFloor : homeFloor
  }
  if (Math.abs(x) >= 19 && passage(x, z))
    return grade - climb(29 - Math.abs(x), 20)
}
export const belowRoad = (x: number, z: number, feet: number) =>
  Math.abs(x) < 19 && passage(x, z) && feet < -1
export const door = { x: 45.5, z: 22, width: 2.6 }
