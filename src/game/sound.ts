import { samples } from './samples'
import { guns } from './weapons'
import type { Cue, Sound } from './combat'
import type { Player } from '../simulation/player'
import { dist, facing, inside, type Point } from '../simulation/space'
export class Soundscape {
  ctx?: BaseAudioContext
  noise?: AudioBuffer
  master?: GainNode
  rain?: GainNode
  enabled = true
  private variant = [0, 0]
  constructor(private p: Player) {}
  start() {
    if (!this.enabled || !window.AudioContext) return
    if (this.ctx) {
      if (this.ctx instanceof AudioContext && this.ctx.state === 'suspended')
        void this.ctx.resume()
      return
    }
    this.connect(new AudioContext({ latencyHint: 'interactive' }))
  }
  // Also accepts OfflineAudioContext to audition a timeline with this same mix.
  connect(a: BaseAudioContext) {
    this.ctx = a
    const out = (this.master = a.createGain())
    const limit = a.createDynamicsCompressor()
    limit.threshold.value = -8
    limit.ratio.value = 8
    limit.knee.value = 9
    limit.attack.value = 0.002
    limit.release.value = 0.12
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
      !raining ? 0 : inside(this.p.x, this.p.z, this.p.feet) ? 0.007 : 0.056,
      this.ctx.currentTime,
      0.19,
    )
  }
  play(c: Cue, delay = 0) {
    if (!this.ctx || !this.enabled) return
    this.one(c.sound, c.at, delay, c)
    if (c.hit && c.hit.distance < 48)
      this.one(
        c.hit.kind,
        c.hit,
        delay + Math.min(0.17, 0.016 + c.hit.distance * 0.003),
      )
  }
  private one(sound: Sound, at?: Point, delay = 0, cue?: Cue) {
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
    const index = cue?.weapon ?? +(sound === 'rifle')
    const gun = guns[index]
    const play = (
      name: string,
      vol: number,
      rate: number,
      d = 0,
      hz = 0,
      stereo = 0,
    ) => {
      const buffer = samples.get(name)
      if (!buffer) return false
      const src = a.createBufferSource(),
        gain = a.createGain()
      src.buffer = buffer
      src.playbackRate.value = rate
      gain.gain.value = vol * v
      src.connect(gain)
      let link: AudioNode = gain
      if (hz) {
        const filter = a.createBiquadFilter()
        filter.frequency.value = hz
        filter.Q.value = -0.8
        link.connect(filter)
        link = filter
      }
      if (stereo) {
        const field = a.createStereoPanner()
        field.pan.value = stereo
        link.connect(field)
        link = field
      }
      link.connect(pan)
      src.start(a.currentTime + d + delay)
      return true
    }
    const variation = 1 + 0.064 * (Math.random() - 0.5)
    switch (sound) {
      case 'pistol':
      case 'rifle': {
        const { mix } = gun,
          room = inside(this.p.x, this.p.z, this.p.feet)
        const key = sound + (this.variant[index]++ % 2)
        const rate = mix.pitch * variation
        if (!play(key, mix.level, rate, 0, at ? 3700 + v * 4200 : 0)) {
          tone(index ? 162 : 211, 45, index ? 0.19 : 0.33, 0.59)
          noise(6900, 0.131, 1.1)
          noise(980, 0.55, 0.69, 0.023)
        }
        // Filtered, asymmetric early reflections. A short room slap in the
        // range and a wider, later return from the opposite street frontage.
        play(
          key,
          mix.reflection,
          rate * 0.949,
          room ? 0.027 : 0.076,
          room ? 4400 : 1980,
          -0.56,
        )
        play(
          key,
          mix.reflection * 0.76,
          rate * 0.883,
          room ? 0.049 : 0.117,
          room ? 3020 : 1450,
          0.64,
        )
        if (!at) {
          play(
            'pistol-catch',
            mix.mechanism,
            rate * (index ? 1.32 : 1.04),
            gun.recoil.cycle * 0.51,
            0,
            0.24,
          )
          noise(7550, 0.049, 0.18, 0.009)
        }
        break
      }
      case 'release':
      case 'seat':
      case 'rack':
        if (
          !play(
            gun.sound + '-' + sound,
            sound === 'seat' ? 0.31 : 0.44,
            variation,
          )
        ) {
          noise(5800, 0.084, 0.32)
        }
        if (sound === 'seat') tone(155, 57, 0.16, 0.28)
        break
      case 'load':
        noise(840, 0.167, 0.17)
        if (!play('pistol-catch', 0.39, variation * (index ? 0.8 : 1.03)))
          noise(5100, 0.083, 0.32)
        break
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
      case 'mark': {
        // Confirmation is local and dry, separated from the impact in space.
        const hard = cue?.result === 'critical' || cue?.result === 'kill'
        const when = index ? 0.033 : 0.046
        noise(8900, 0.052, 0.44, when)
        tone(hard ? 2510 : 1770, hard ? 1160 : 990, 0.109, 0.18, when + 0.005)
        if (hard) tone(3680, 2600, 0.153, 0.127, when + 0.032)
        if (cue?.result === 'kill') {
          noise(880, 0.245, 0.4, when + 0.04)
          tone(491, 140, 0.18, 0.22, when + 0.05)
        }
        break
      }
      case 'steel':
      case 'glass': {
        const k = variation * (sound === 'glass' ? 1.59 : 1)
        tone(842 * k, 824 * k, 0.53, 0.27)
        tone(2173 * k, 2158 * k, 0.34, 0.25, 0.004)
        tone(3493 * k, 3481 * k, 0.19, 0.15, 0.003)
        noise(7150, 0.15, 0.51)
        break
      }
      case 'wood':
        tone(440, 155, 0.22, 0.46)
        noise(1000, 0.19, 0.52)
        break
      case 'body':
        noise(665, 0.26, 1.08)
        noise(4350, 0.086, 0.34)
        tone(130, 53, 0.13, 0.38)
        break
      default:
        noise(2900, 0.145, 0.49)
        tone(242, 85, 0.12, 0.19)
    }
  }
}
