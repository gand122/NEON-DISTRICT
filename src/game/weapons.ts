// Times in seconds (reload steps are fractions). Distances in metres, angles
// in radians. The first-person pose, sound and action all use this clock.
export interface Weapon {
  name: string
  sound: 'pistol' | 'rifle'
  automatic: boolean
  mag: number
  delay: number
  reload: number
  power: number
  accuracy: {
    rest: number
    movement: number
    perHeat: number
    heat: number
    cooling: number
    aimed: number
  }
  recoil: {
    lift: number
    buildup: number
    climbLimit: number
    returnRate: number
    side: number[]
    aimed: number
    shake: number
    cycle: number
  }
  handling: {
    adsRate: number
    zoom: number
    turnLag: number
    stride: number
    kickBack: number
    kickUp: number
    kickRoll: number
    flash: number
    smoke: number
  }
  magazine: {
    release: number
    out: number
    insert: number
    seat: number
    rack: number
  }
  mix: { level: number; mechanism: number; reflection: number; pitch: number }
}
export const guns: Weapon[] = [
  {
    name: 'Грань · 9',
    sound: 'pistol',
    automatic: false,
    mag: 15,
    delay: 0.219,
    reload: 1.37,
    power: 44,
    accuracy: {
      rest: 0.0038,
      movement: 0.002,
      perHeat: 0.0018,
      heat: 1.48,
      cooling: 6.7,
      aimed: 0.14,
    },
    recoil: {
      lift: 0.032,
      buildup: 0.033,
      climbLimit: 0.048,
      returnRate: 19,
      side: [-0.0032, 0.0023, -0.0017, 0.0025],
      aimed: 0.58,
      shake: 0.0095,
      cycle: 0.11,
    },
    handling: {
      adsRate: 30,
      zoom: 0.22,
      turnLag: 0.14,
      stride: 0.011,
      kickBack: 0.045,
      kickUp: 0.143,
      kickRoll: -0.051,
      flash: 0.047,
      smoke: 0.46,
    },
    magazine: {
      release: 0.16,
      out: 0.34,
      insert: 0.53,
      seat: 0.705,
      rack: 0.828,
    },
    mix: { level: 0.92, mechanism: 0.31, reflection: 0.23, pitch: 0.98 },
  },
  {
    name: 'Вал · 30',
    sound: 'rifle',
    automatic: true,
    mag: 30,
    delay: 0.093,
    reload: 1.86,
    power: 27,
    accuracy: {
      rest: 0.0075,
      movement: 0.0023,
      perHeat: 0.0044,
      heat: 1.28,
      cooling: 4.9,
      aimed: 0.18,
    },
    recoil: {
      lift: 0.013,
      buildup: 0.081,
      climbLimit: 0.073,
      returnRate: 5.2,
      side: [
        -0.0015, -0.0027, -0.0048, -0.003, 0.002, 0.0042, 0.0053, 0.0021,
        -0.0021, -0.0043,
      ],
      aimed: 0.7,
      shake: 0.0058,
      cycle: 0.082,
    },
    handling: {
      adsRate: 24,
      zoom: 0.285,
      turnLag: 0.21,
      stride: 0.009,
      kickBack: 0.031,
      kickUp: 0.051,
      kickRoll: 0.024,
      flash: 0.034,
      smoke: 0.35,
    },
    magazine: {
      release: 0.21,
      out: 0.37,
      insert: 0.515,
      seat: 0.677,
      rack: 0.81,
    },
    mix: { level: 0.78, mechanism: 0.28, reflection: 0.155, pitch: 1.015 },
  },
]
export const swapDuration = 0.32
export const feedbackTime = 0.195

// Keep the ballistic displacement independent of shake, FOV and render rate.
// The fast term delays the peak until the projectile has left the barrel.
export class Recoil {
  private rise = 0
  private recovery = 0
  private horizontal = 0
  private lag = 0
  private rate = 0
  burst = 0
  get pitch() {
    return this.recovery - this.rise
  }
  get yaw() {
    return this.horizontal - this.lag
  }
  fire(gun: Weapon, ads: number, heat: number) {
    const r = gun.recoil
    if (!heat) this.burst = 0
    const weight = 1 - (1 - r.aimed) * ads
    const step = r.lift * (1 + r.buildup * heat) * weight
    const shift = r.side[this.burst++ % r.side.length] * weight
    const impulse = Math.min(step, Math.max(0, r.climbLimit - this.recovery))
    this.rate = r.returnRate
    this.rise += impulse
    this.recovery += impulse
    this.horizontal += shift
    this.lag += shift
  }
  tick(dt: number) {
    const hold = Math.exp(-this.rate * dt),
      attack = Math.exp(-108 * dt)
    this.recovery *= hold
    this.horizontal *= hold
    this.rise *= attack
    this.lag *= attack
  }
}
