// WAVs are local Vite assets, including for the file:// build. Decode before
// play so the first press doesn't have to wait for I/O or for a user gesture.
const files = import.meta.glob<string>('../audio/*.wav', {
  query: '?url',
  import: 'default',
  eager: true,
})
export const samples = new Map<string, AudioBuffer>()
export async function prepareAudio() {
  if (!window.OfflineAudioContext) return
  try {
    const decoder = new OfflineAudioContext(1, 1, 44100)
    await Promise.all(
      Object.entries(files).map(async ([name, url]) => {
        const data = await (await fetch(url)).arrayBuffer()
        const key = name.slice(name.lastIndexOf('/') + 1, -4)
        samples.set(key, await decoder.decodeAudioData(data))
      }),
    )
  } catch {
    // A restricted browser can fall back to the Web Audio generators.
  }
}
