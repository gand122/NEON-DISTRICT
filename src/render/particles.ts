import * as T from 'three'
import { paint } from './assets'

let cloud: T.Texture, fire: T.Texture
// Layered, feathered lobes suit both slow rising smoke and impact dust.
function cloudTexture() {
  return (cloud ??= paint('powder', 128, 128, (c) => {
    let seed = 10591
    const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
    for (let i = 0; i < 190; i++) {
      const a = random() * Math.PI * 2,
        r = 37 * Math.sqrt(random())
      const x = 64 + r * Math.cos(a),
        y = 64 + r * Math.sin(a),
        s = 4 + random() * 21
      const g = c.createRadialGradient(x, y, 0, x, y, s)
      g.addColorStop(
        0,
        'rgba(255,255,255,' + (0.065 + random() * 0.23) * (1 - r / 42) + ')',
      )
      g.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = g
      c.fillRect(x - s, y - s, 2 * s, 2 * s)
    }
  }))
}
export function flashSprite() {
  fire ??= paint('muzzle', 256, 256, (c) => {
    c.translate(128, 128)
    const jet = (rx: number, ry: number, opacity: number) => {
      c.save()
      c.scale(rx, ry)
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      g.addColorStop(0, '#ffffea')
      g.addColorStop(0.21, '#ffec93ee')
      g.addColorStop(0.52, '#ff8b27ae')
      g.addColorStop(0.81, '#ff511831')
      g.addColorStop(1, '#da370000')
      c.globalAlpha = opacity
      c.fillStyle = g
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    jet(98, 98, 0.24)
    for (let i = 0; i < 11; i++) {
      c.rotate(2.4)
      c.save()
      c.translate(26, 0)
      jet(46 + 24 * Math.sin(i * 7.2), 4 + (i % 4) * 3, 0.74)
      c.restore()
    }
    jet(40, 38, 1)
    jet(121, 2, 0.48)
  })
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: fire,
      color: new T.Color(4.5, 2.1, 1.08),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  sprite.visible = false
  return sprite
}

// Fixed pools, no textures or geometry allocated per shot.
export class Smoke {
  private cursor = 0
  private particles
  constructor(parent: T.Object3D, count: number) {
    this.particles = Array.from({ length: count }, () => {
      const sprite = new T.Sprite(
        new T.SpriteMaterial({
          map: cloudTexture(),
          transparent: true,
          depthWrite: false,
        }),
      )
      sprite.visible = false
      parent.add(sprite)
      return {
        sprite,
        start: new T.Vector3(),
        velocity: new T.Vector3(),
        size: 0,
        age: 1,
        duration: 0,
        alpha: 0,
      }
    })
  }
  emit(
    pos: T.Vector3,
    velocity: T.Vector3,
    color: number,
    size: number,
    seconds: number,
    alpha: number,
  ) {
    const puff = this.particles[this.cursor++ % this.particles.length]
    puff.start.copy(pos)
    puff.velocity.copy(velocity)
    puff.size = size
    puff.duration = seconds
    puff.age = 0
    puff.alpha = alpha
    puff.sprite.material.color.setHex(color)
    puff.sprite.material.rotation = this.cursor * 2.39
  }
  reset() {
    for (const p of this.particles) {
      p.duration = 0
      p.sprite.visible = false
    }
  }
  update(dt: number) {
    for (const p of this.particles) {
      if (!p.duration) continue
      const t = p.age / p.duration
      p.sprite.visible = t < 1
      if (t >= 1) {
        p.duration = 0
        continue
      }
      p.sprite.position
        .copy(p.start)
        .addScaledVector(p.velocity, p.age * (1 - 0.38 * t))
      p.sprite.scale.setScalar(p.size * (0.19 + Math.sqrt(t)))
      p.sprite.material.rotation += dt * 1.25
      p.sprite.material.opacity = p.alpha * (1 - t) ** 1.85
      p.age += dt
    }
  }
}
