import { MathUtils } from 'three'
import { turn } from '../simulation/space'
import { swapDuration } from '../game/weapons'
import type { Battle } from '../game/combat'

const { damp, clamp, smoothstep } = MathUtils
const { sin, cos, PI } = Math

// These filters follow the player's input, never the kick added to the camera.
// An ADS transition can reverse mid-stride without restarting a walk cycle.
export class Handling {
  walk = 0
  run = 0
  yaw = 0
  pitch = 0
  private lastYaw = 0
  private lastPitch = 0
  private last?: Battle
  update(b: Battle, dt: number) {
    const p = b.p
    if (this.last !== b) {
      this.last = b
      this.lastYaw = p.yaw
      this.lastPitch = p.pitch
      this.walk = this.run = this.yaw = this.pitch = 0
    }
    const lag = b.gun.handling.turnLag
    const dy = turn(p.yaw - this.lastYaw),
      dx = p.pitch - this.lastPitch
    this.lastYaw = p.yaw
    this.lastPitch = p.pitch
    // Reject discontinuities on restore/teleport, limit the offset on a flick.
    const attenuation = Math.exp((-dt * 2.35) / lag)
    const follow = (prev: number, delta: number) =>
      clamp(
        prev * attenuation + (Math.abs(delta) < 0.8 ? delta * lag : 0),
        -0.039,
        0.039,
      )
    this.yaw = follow(this.yaw, dy)
    this.pitch = follow(this.pitch, dx)
    const grounded = p.onGround ? p.speed : 0
    this.walk = damp(this.walk, clamp(grounded / 3.34, 0, 1), 13, dt)
    this.run = damp(
      this.run,
      !b.aim && !b.reload && b.shotAge > 0.26
        ? smoothstep(grounded, 3.55, 5.75)
        : 0,
      b.held || b.aim ? 27 : 10,
      dt,
    )
  }
}

// Separate attack and return, with a much faster action than wrist recovery.
const bump = (age: number, peak: number, end: number) =>
  smoothstep(age, 0, peak) * (1 - smoothstep(age, peak, end))

export function pose(
  b: Battle,
  aspect: number,
  pulse: number,
  motion: Handling,
) {
  const { p, gun, ads: aim } = b,
    rifle = gun.automatic,
    h = gun.handling
  const swap = smoothstep(b.swap, 0, swapDuration)
  const reload = b.reload ? 1 - b.reload / gun.reload : 0
  const { release, out, insert, seat, rack } = gun.magazine
  const reach =
    smoothstep(reload, 0, release) - smoothstep(reload, seat, rack + 0.09)
  const pull =
    smoothstep(reload, release, out) - smoothstep(reload, insert, seat)
  const raise = smoothstep(reload, 0, out) - smoothstep(reload, seat, 1)
  const seatHit = bump(Math.max(0, reload - seat + 0.025), 0.025, 0.093)
  const cycle = b.gun.recoil.cycle
  const age = Math.min(b.shotAge, 1)
  const slide = Math.max(
    bump(age, 0.017, cycle),
    pulse * 0.82,
    bump(Math.max(0, reload - rack + 0.055), 0.046, 0.117),
  )
  const punch = Math.max(bump(age, 0.022, cycle * 1.52), pulse * 0.68)
  const wrist =
    bump(age, 0.043, cycle * 1.78) -
    0.16 * bump(Math.max(0, age - cycle * 1.42), 0.7 * cycle, 1.63 * cycle)
  const kick = (rifle ? 0.66 + 0.045 * b.heat : 1) * (1 - 0.55 * aim)
  const f = (p.pace * PI) / 0.87
  const free = (1 - aim) * (1 - raise)
  const lagX = motion.yaw * free,
    lagY = motion.pitch * free
  const run = motion.run * free
  const stride = motion.walk * free * h.stride * (1 + 0.69 * motion.run)
  const rest = free * (1 - motion.walk)
  const breath = sin(b.time * 2.35)
  const sway = rest * 0.0028 * sin(b.time * 1.64) + stride * sin(f)
  const bounce =
    rest * 0.0025 * breath + stride * (0.59 * cos(2 * f) - 0.13 * sin(4 * f))
  const x =
    (rifle ? 0.15 : 0.149) * Math.min(1, aspect / 1.53) * (1 - aim) +
    sway +
    0.58 * lagX -
    0.038 * raise -
    0.053 * run
  const y =
    -(rifle ? 0.286 : 0.169) * (1 - aim) -
    (rifle ? 0.215 : 0.084) * aim -
    0.24 * swap +
    (rifle ? 0.084 : 0.071) * raise +
    bounce -
    0.61 * lagY -
    0.027 * run +
    0.009 * punch +
    0.012 * seatHit
  const z =
    (rifle ? -0.536 : -0.334) -
    (rifle ? 0.004 : 0.096) * aim -
    (rifle ? 0.12 : 0.028) * raise +
    0.032 * run +
    stride * sin(2 * f) * 0.36 +
    h.kickBack * punch * (1 - 0.37 * aim) -
    0.009 * seatHit
  const pitch =
    (rifle ? -0.033 : 0.006) * (1 - aim) +
    raise * (rifle ? 0.27 : 0.64) -
    lagY -
    0.081 * run +
    0.88 * bounce +
    h.kickUp * wrist * kick +
    0.027 * seatHit
  const yaw =
    (1 - aim) * (rifle ? 0.21 : 0.225) +
    raise * (rifle ? 0.51 : 0.66) -
    lagX * 0.94 +
    0.36 * run +
    sway * 0.56 -
    0.013 * punch * kick
  const roll =
    raise * (rifle ? 0.48 : 0.23) -
    0.053 * swap -
    0.34 * run +
    2.55 * sway +
    lagX +
    h.kickRoll * wrist * kick
  return {
    x,
    y,
    z,
    pitch,
    yaw,
    roll,
    punch,
    wrist,
    reach,
    pull,
    slide,
    seatHit,
  }
}
