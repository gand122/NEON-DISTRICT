import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import font from '../assets/port.woff?url'
export const textures: Record<string, T.Texture> = {}
export const props: Record<string, T.Group> = {}
const sources = import.meta.glob<string>('../assets/*.{webp,glb}', {
  query: '?url',
  import: 'default',
  eager: true,
})
export async function load() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  document.fonts.add(await new FontFace('Port', 'url(' + font + ')').load())
  await Promise.all(
    Object.entries(sources).map(async ([file, url]) => {
      const name = file.split('/').pop()!.split('.')[0]
      if (file.endsWith('glb')) {
        const glb = await loader.parseAsync(
          await (await fetch(url)).arrayBuffer(),
          '',
        )
        props[name] = glb.scene
        return
      }
      const t = await new T.TextureLoader().loadAsync(url)
      t.wrapS = t.wrapT = T.RepeatWrapping
      t.anisotropy = name.includes('road') || name.includes('walk') ? 8 : 4
      textures[name] = t
    }),
  )
}
let seed = 8273457
export const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
export const pick = <U>(items: U[]) => items[Math.floor(rand() * items.length)]
export function paint(
  name: string,
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D) => void,
) {
  const elem = document.createElement('canvas')
  elem.width = w
  elem.height = h
  draw(elem.getContext('2d')!)
  const t = new T.CanvasTexture(elem)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  textures[name] = t
  return t
}
