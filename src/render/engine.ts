import { galleryFloor, belowRoad } from '../simulation/levels'
import type { ActionView } from './action'
import * as T from 'three'
import { Post, target } from './post'
import { u } from './lighting'
import { weather } from './weather'
import { street } from '../world/street'

export const presets = [
  {
    scale: 0.68,
    lod: 15,
    mirror: 0.34,
    rainCount: 2700,
    ao: false,
    bloom: true,
    shadows: false,
    reflections: true,
  },
  {
    scale: 0.88,
    lod: 24,
    mirror: 0.5,
    rainCount: 5400,
    ao: true,
    bloom: true,
    shadows: true,
    reflections: true,
  },
  {
    scale: 1,
    lod: 36,
    mirror: 0.65,
    rainCount: 9200,
    ao: true,
    bloom: true,
    shadows: true,
    reflections: true,
  },
]
export const defaults = {
  quality: 2,
  fov: 66,
  sensitivity: 1,
  shake: 0.6,
  steam: true,
  fog: true,
  showFPS: true,
  ...presets[2],
  rain: true,
}
export type Options = typeof defaults
export class Engine {
  action?: ActionView
  renderer = new T.WebGLRenderer({
    powerPreference: 'high-performance',
    antialias: false,
  })
  world = street()
  fx = weather(this.world)
  camera = new T.PerspectiveCamera(66, 1, 0.045, 160)
  mirror = this.camera.clone()
  hdr = this.renderer.extensions.has('EXT_color_buffer_float')
  post = new Post(this.hdr)
  reflection = target(this.hdr, true)
  depth = target(false, true)
  shadowCam = new T.OrthographicCamera(-65, 65, 56, -56, 1, 125)
  shadowMat = new T.MeshDepthMaterial()
  shadowReady = false
  time = 0
  constructor(public settings: Options) {
    const renderer = this.renderer
    renderer.info.autoReset = false
    this.camera.layers.enable(1)
    this.camera.layers.enable(3)
    this.world.scene.background = new T.Color(0.026, 0.079, 0.13)
    this.reflection.texture.generateMipmaps = true
    this.reflection.texture.minFilter = T.LinearMipmapLinearFilter
    u.mirror.value = this.reflection.texture
    this.shadowCam.position.set(-15, 60, -22.2)
    this.shadowCam.lookAt(0, 0, 0)
    this.shadowCam.layers.set(2)
    this.shadowCam.updateMatrixWorld()
    u.shadowMatrix.value.multiplyMatrices(
      this.shadowCam.projectionMatrix,
      this.shadowCam.matrixWorldInverse,
    )
    this.depth.setSize(2048, 2048)
    u.shadowTex.value = this.depth.depthTexture
    this.resize()
  }
  resize() {
    const o = this.settings
    const factor = Math.min(devicePixelRatio, 1.5, 2304 / innerWidth) * o.scale
    const x = Math.ceil(innerWidth * factor),
      y = Math.ceil(innerHeight * factor)
    this.renderer.setSize(x, y, false)
    u.resolution.value.set(x, y)
    this.camera.aspect = innerWidth / innerHeight
    this.camera.fov = o.fov
    this.camera.updateProjectionMatrix()
    this.reflection.setSize(Math.ceil(x * o.mirror), Math.ceil(y * o.mirror))
    this.post.size(x, y)
  }
  draw(dt: number) {
    const { world, renderer, camera, mirror, fx, settings: o } = this
    const { scene, player: p } = world
    renderer.info.reset()
    u.time.value = this.time += dt
    u.fog.value = +o.fog
    u.rainOn.value = +o.rain
    u.shadows.value = +o.shadows
    fx.rain.visible = o.rain
    fx.rain.geometry.setDrawRange(0, o.rainCount * 2)
    fx.steam.visible = o.steam
    fx.halos.visible = o.bloom
    camera.position.set(p.x, p.y, p.z)
    const b = this.action?.game.b
    // Only the roll and short lens pulse are cosmetic. Changing their scale
    // must not change the direction of the centre ray or the spread.
    const age = Math.min(b?.shotAge ?? 1, 1)
    const vibration =
      b && age < 0.24
        ? o.shake *
          (1 - 0.48 * b.ads) *
          Math.exp(-age * 24) *
          b.gun.recoil.shake
        : 0
    const roll = vibration * Math.sin(age * 87) * (b && b.shots % 2 ? 1 : -1)
    camera.rotation.set(b?.pitch ?? p.pitch, b?.yaw ?? p.yaw, roll, 'YXZ')
    const fov =
      o.fov * (1 - (b?.gun.handling.zoom ?? 0) * (b?.ads ?? 0)) +
      74 * vibration * Math.sin(age * 59)
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    this.action?.update(dt, this.time)
    world.lod(camera, o.lod)
    if (o.shadows && !this.shadowReady) {
      renderer.setRenderTarget(this.depth)
      scene.overrideMaterial = this.shadowMat
      renderer.render(scene, this.shadowCam)
      scene.overrideMaterial = null
      this.shadowReady = true
    }
    u.reflectOn.value = +o.reflections
    if (o.reflections) {
      mirror.copy(camera)
      mirror.layers.set(belowRoad(p.x, p.z, p.feet) ? 3 : 0)
      mirror.position.y =
        (belowRoad(p.x, p.z, p.feet) ? 2 * galleryFloor : 0) - p.y
      const dir = camera.getWorldDirection(new T.Vector3())
      dir.y *= -1
      mirror.up.set(0, -1, 0)
      mirror.lookAt(dir.add(mirror.position))
      u.mirror.value = null
      renderer.setRenderTarget(this.reflection)
      renderer.render(scene, mirror)
      u.mirror.value = this.reflection.texture
    }
    renderer.setRenderTarget(this.post.base)
    renderer.render(scene, camera)
    this.action?.equipment.draw(this.action.game, renderer, camera.aspect)
    this.post.draw(renderer, o.bloom, o.ao)
  }
}
