import * as T from 'three'
import { group } from './actors'
import { props } from './assets'
import { surface, type Surface } from './surfaces'
import type { Game } from '../game/game'
import { door, galleryFloor } from '../simulation/levels'

function part(
  parent: T.Object3D,
  geo: T.BufferGeometry,
  x: number,
  y: number,
  z: number,
  col: number,
  style?: Surface,
) {
  const mat = surface(style)
  mat.uniforms.dye.value.setHex(col)
  const mesh = new T.Mesh(geo, mat)
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}
const light = { glow: true, emit: 3 }
export class Fieldwork {
  private home: T.Group
  private garage: T.Group
  private shutter: T.Group
  private valve: T.Group
  private drops: T.Mesh[]
  private kit: T.Group
  private fuse
  private lock
  private safe
  private dryer
  constructor(scene: T.Scene) {
    this.garage = group(scene)
    this.home = group(scene)
    this.shutter = group(this.garage, door.x, 1.65, door.z)
    part(this.shutter, new T.BoxGeometry(0.172, 3, 2.61), 0, 0, 0, 0xbfb3a7, {
      tex: 'shutter',
      pbr: true,
      arm: true,
      world: 3.74,
      metal: 0.64,
    })
    for (const y of [-1.4, 0.69, 0.79])
      part(
        this.shutter,
        new T.BoxGeometry(0.19, 0.064, 2.59),
        0,
        y,
        0,
        0xec922d,
        { metal: 0.55 },
      )
    part(
      this.shutter,
      new T.BoxGeometry(0.13, 0.062, 0.64),
      -0.126,
      -0.96,
      0,
      0x29333f,
      { metal: 0.75 },
    )
    this.lock = part(
      this.garage,
      new T.BoxGeometry(0.028, 0.063, 0.21),
      45.171,
      1.66,
      20.13,
      0xff7037,
      light,
    )
    this.safe = part(
      this.garage,
      new T.BoxGeometry(0.3, 0.039, 0.018),
      51.83,
      1.43,
      24.931,
      0xff7037,
      light,
    )
    this.fuse = part(
      this.home,
      new T.BoxGeometry(0.28, 0.071, 0.032),
      -54.57,
      7.37,
      2.849,
      0xff6233,
      light,
    )
    this.dryer = part(
      this.home,
      new T.BoxGeometry(1.11, 0.042, 0.06),
      -49.84,
      5.08,
      4.761,
      0xffdfa0,
      light,
    )
    this.valve = group(this.home, -51.83, 4.46, 7.12)
    this.valve.rotation.y = Math.PI / 2
    const enamel = { lacquer: true, metal: 0.42, rough: 0.27 }
    part(
      this.valve,
      new T.TorusGeometry(0.181, 0.027, 10, 40),
      0,
      0,
      0,
      0xf42e17,
      enamel,
    )
    part(
      this.valve,
      new T.CylinderGeometry(0.061, 0.061, 0.27, 20),
      0,
      0,
      -0.077,
      0xe14224,
      enamel,
    ).rotation.x = Math.PI / 2
    for (let i = 0; i < 3; i++)
      part(
        this.valve,
        new T.BoxGeometry(0.36, 0.028, 0.031),
        0,
        0,
        0,
        0xe74521,
        enamel,
      ).rotation.z = (i * Math.PI) / 3
    part(
      this.home,
      new T.CylinderGeometry(0.038, 0.038, 0.51, 12),
      -51.762,
      4.22,
      7.11,
      0x987555,
      { metal: 0.76 },
    ).rotation.z = Math.PI / 2
    this.drops = Array.from({ length: 7 }, () =>
      part(this.home, new T.SphereGeometry(0.012, 6, 5), 0, 0, 0, 0x88dde7, {
        glass: true,
        emit: 0.57,
      }),
    )
    this.kit = props.medical_box.clone()
    this.kit.traverse((obj) => {
      if (obj instanceof T.Mesh) {
        obj.material = surface({ rough: 0.52 }, obj.material)
        obj.layers.set(3)
      }
    })
    const box = new T.Box3().setFromObject(this.kit)
    this.kit.position
      .copy(box.getCenter(new T.Vector3()))
      .negate()
      .add(new T.Vector3(8.6, galleryFloor + 0.76, 17.1))
    scene.add(this.kit)
  }
  update(g: Game, dt: number) {
    const { explored: s, p, b } = g
    this.kit.visible = !s.kit && p.feet < -0.3
    this.garage.visible = p.x > 22 && p.z > 0
    this.home.visible = p.x < -33 && p.z < 21
    const set = (lamp: typeof this.fuse, ok: boolean) => {
      lamp.material.uniforms.dye.value.setHex(ok ? 0x4ff8ac : 0xff6935)
      lamp.material.uniforms.emission.value = ok
        ? 2.45
        : 2.55 + 1.6 * Math.sin(b.time * 5.7)
    }
    set(this.lock, s.release)
    set(this.safe, s.safe)
    set(this.fuse, s.breaker)
    this.dryer.visible = s.breaker
    this.shutter.scale.y = s.release
      ? Math.max(0.001, this.shutter.scale.y - dt * 3.8)
      : 1
    this.shutter.position.y = 3.15 - this.shutter.scale.y * 1.5
    this.shutter.visible = this.shutter.scale.y > 0.002
    this.valve.rotation.z = s.water
      ? Math.min(Math.PI * 0.5, this.valve.rotation.z + dt * 5)
      : 0
    this.drops.forEach((v, i) => {
      v.visible = !s.water
      const t = (b.time * 2.7 + i * 0.177) % 1
      v.position.set(
        -51.522 + t * 0.086,
        4.196 - t * t * 0.57,
        7.11 + Math.sin(i * 1.9) * 0.022,
      )
      v.scale.y = 1 + t * 3
    })
  }
}
