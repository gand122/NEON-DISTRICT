import type { Cue, Sound } from './combat'
import type { Player } from '../simulation/player'
import { dist, facing, inside, type Point } from '../simulation/space'
export class Soundscape {
  ctx?: AudioContext
  noise?: AudioBuffer
  master?: GainNode
  rain?: GainNode
  enabled = true
  constructor(private p: Player) {}
  start() {
    if (!this.enabled || !window.AudioContext) return
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume()
      return
    }
    const a = (this.ctx = new AudioContext()),
      out = (this.master = a.createGain())
    const limit = a.createDynamicsCompressor()
    out.gain.value = 0.65
    out.connect(limit)
    limit.connect(a.destination)
    const buf = (this.noise = a.createBuffer(1, a.sampleRate * 3, a.sampleRate))
    const values = buf.getChannelData(0)
    for (let i = 0; i < values.length; i++) values[i] = Math.random() * 2 - 1
    const filter = a.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 2650
    const rain = (this.rain = a.createGain()),
      loop = a.createBufferSource()
    loop.buffer = buf
    loop.loop = true
    loop.connect(filter)
    filter.connect(rain)
    rain.connect(out)
    loop.start()
    rain.gain.value = 0.052
    for (const f of [47, 70.2, 94.3]) {
      const hum = a.createOscillator(),
        v = a.createGain()
      hum.frequency.value = f
      v.gain.value = 0.023
      hum.connect(v)
      v.connect(out)
      hum.start()
    }
  }
  adjust(paused: boolean, raining: boolean) {
    if (!this.ctx) return
    this.master!.gain.setTargetAtTime(
      this.enabled ? (paused ? 0.14 : 0.65) : 0,
      this.ctx.currentTime,
      0.08,
    )
    this.rain!.gain.setTargetAtTime(
      !raining ? 0 : inside(this.p.x, this.p.z) ? 0.007 : 0.056,
      this.ctx.currentTime,
      0.19,
    )
  }
  play(c: Cue) {
    if (!this.ctx || !this.enabled) return
    this.one(c.sound, c.at)
    if (c.hit && c.hit.distance < 48)
      this.one(
        c.hit.kind,
        c.hit,
        Math.min(0.17, 0.016 + c.hit.distance * 0.003),
      )
  }
  private one(sound: Sound, at?: Point, delay = 0) {
    const a = this.ctx!,
      v = at ? 1 / (1 + dist(this.p, at) * 0.18) : 1
    if (v < 0.1) return
    const pan = a.createStereoPanner()
    if (at) pan.pan.value = Math.sin(this.p.yaw - facing(this.p, at)) * 0.84
    pan.connect(this.master!)
    function envelope(t: number, n: number, gain: number) {
      const volume = a.createGain()
      volume.gain.setValueAtTime(0.0001, t)
      volume.gain.exponentialRampToValueAtTime(gain * v, t + 0.003)
      volume.gain.exponentialRampToValueAtTime(0.0001, t + n)
      volume.connect(pan)
      return volume
    }
    const tone = (f: number, end: number, n: number, vol: number, d = 0) => {
      const t = a.currentTime + d + delay,
        o = a.createOscillator()
      o.frequency.setValueAtTime(f, t)
      o.frequency.exponentialRampToValueAtTime(end, t + n)
      o.connect(envelope(t, n, vol))
      o.start(t)
      o.stop(t + n)
    }
    const noise = (hz: number, n: number, vol: number, d = 0) => {
      const t = a.currentTime + d + delay,
        o = a.createBufferSource(),
        filter = a.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = hz
      o.buffer = this.noise!
      o.connect(filter)
      filter.connect(envelope(t, n, vol))
      o.start(t, Math.random())
      o.stop(t + n)
    }
    switch (sound) {
      case 'pistol':
      case 'rifle':
        tone(sound === 'pistol' ? 192 : 158, 32, 0.31, 0.89)
        noise(6300, 0.134, 1.48)
        noise(1050, 0.61, 0.77, 0.027)
        noise(1900, 0.18, 0.23, 0.118)
        tone(1760, 309, 0.059, 0.14, 0.037)
        break
      case 'load':
      case 'grab':
        noise(5300, 0.087, 0.33)
        tone(519, 121, 0.084, 0.29)
        noise(6500, 0.076, 0.45, 0.106)
        tone(909, 480, 0.11, 0.14, 0.107)
        break
      case 'alarm':
        for (let i = 0; i < 3; i++) tone(486, 980, 0.53, 0.45, i * 0.55)
        break
      case 'step':
        noise(510, 0.226, 0.82)
        noise(2470, 0.157, 0.147, 0.027)
        tone(88, 39, 0.152, 0.118)
        break
      case 'hurt':
        tone(105, 31, 0.38, 0.64)
        noise(1450, 0.24, 0.71)
        break
      case 'mark':
        tone(1360, 790, 0.107, 0.116)
        break
      case 'steel':
      case 'glass':
        tone(sound === 'glass' ? 4100 : 2660, 1108, 0.43, 0.48)
        noise(6550, 0.18, 0.51)
        break
      case 'wood':
        tone(440, 155, 0.22, 0.46)
        noise(1000, 0.19, 0.52)
        break
      case 'body':
        noise(405, 0.35, 1)
        tone(130, 53, 0.13, 0.38)
        break
      default:
        noise(2900, 0.145, 0.49)
        tone(242, 85, 0.12, 0.19)
    }
  }
}
