import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

// Fixed camera studies in the same WebGL scene used by the game.
// Run after npm run build. Optional arguments restrict the shots by name.
const studies = [
  // file, actor ID, camera distance, vertical offset, turn angle, action
  ['lika', 0, 0.66, 0.054, 0.15],
  ['profile', 0, 0.67, 0.046, 1.04],
  ['talk', 0, 1.27, 0.21, -0.19, 'talk'],
  ['sol', 1, 0.91, 0.068, 0.23],
  ['yuna', 2, 0.82, 0.057, -0.22],
  ['mori', 3, 0.78, 0.024, 0.31],
  ['rook', 4, 0.92, 0.026, -0.16],
  ['nika', 5, 0.9, 0.071, -0.37],
  ['patrol', 10, 1.25, 0.236, 0.53, 'ready'],
  ['warden', 12, 1.46, 0.209, 0.71, 'ready'],
  ['walk', 10, 2.77, 0.68, 0.85, 'walk'],
  ['run', 12, 2.96, 0.68, 0.63, 'run'],
  // file, unused actor, equipped slot, optional inspection view
  ['pistol', null, 0],
  ['pistol-detail', null, 0, 'reload'],
  ['pistol-ads', null, 0, 'ads'],
  ['rifle', null, 1],
  ['rifle-detail', null, 1, 'reload'],
  ['rifle-ads', null, 1, 'ads'],
]
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: [
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--no-sandbox',
  ],
})
try {
  const path = 'screenshots/models'
  mkdirSync(path, { recursive: true })
  const width = 1280,
    height = 720
  const page = await browser.newPage({
    offline: true,
    viewport: { width, height },
  })
  page.setDefaultTimeout(150000)
  const errors = []
  page.on('pageerror', (err) => errors.push(String(err).slice(-360)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(-300))
  })
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) errors.push(req.url())
  })
  await page.goto(pathToFileURL('NEON-DISTRICT.html').href + '?test')
  await page.waitForFunction(() => window.engine)
  const fov = await page.evaluate(() => {
    const { cast, equipment } = engine.action
    for (const { root, joint } of cast.bodies) {
      for (const name of ['Body', 'high-poly', 'eyelashes01']) {
        const mesh = root.getObjectByName(name)
        if (
          !mesh?.isSkinnedMesh ||
          !mesh.material.isMeshStandardMaterial ||
          !mesh.skeleton.bones.includes(joint.head)
        )
          throw Error('Missing skinned geometry: ' + name)
      }
      if (!joint.jaw || !joint.eye_L || !joint.wrist_R)
        throw Error('Incomplete skeleton')
    }
    for (const [i, kit] of equipment.kits.entries()) {
      const { b } = game
      b.slot = i
      const part = (name) => kit.base.getObjectByName(name)
      const mag = part('Magazine'),
        trigger = part('Trigger'),
        hand = part('Support').parent
      kit.update(game, 16 / 9, 0)
      const start = mag.position.clone(),
        wrist = hand.position.clone(),
        neutral = trigger.quaternion.clone()
      const slide = part('Slide')?.position.x
      kit.update(game, 16 / 9, 0.06)
      if (
        neutral.equals(trigger.quaternion) ||
        (!i && slide === part('Slide').position.x)
      )
        throw Error('Static trigger or slide')
      b.reload = b.gun.reload * 0.5
      kit.update(game, 16 / 9, 0)
      if (start.y - mag.position.y < 0.14 || wrist.y - hand.position.y < 0.14)
        throw Error('Static magazine or hand')
      b.reload = 0
      kit.update(game, 16 / 9, 0)
      if (!start.equals(mag.position)) throw Error('Magazine drift')
    }
    game.b.slot = 0
    return engine.settings.fov
  })
  for (const study of studies) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(study[0]))
      continue
    await page.evaluate(
      ({ study, width, height, fov }) => {
        const [, index, distance, offset, angle = 0, act = 'idle'] = study
        const { p, b, q } = game
        const { cast, equipment } = engine.action
        q.dialog = null
        b.reload = 0
        b.ads = 0
        b.slot = 0
        equipment.camera.clearViewOffset()
        engine.time = 0.24
        engine.settings.fov = fov
        if (index === null) {
          p.place(-0.18, 40.4, 0.006, 0.12)
          b.slot = distance
          if (offset === 'ads') b.ads = 1
          if (offset === 'reload') {
            b.reload = b.gun.reload * 0.28
            const zoom = b.slot ? 0.79 : 0.61
            equipment.camera.setViewOffset(
              width,
              height,
              width * (1 - zoom),
              height * (1 - zoom),
              width * zoom,
              height * zoom,
            )
          }
        } else {
          engine.settings.fov = 49
          const a = [...b.people, ...b.guards].find(
            (actor) => actor.id === index,
          )
          const theta =
            index === 0 ? 1.69 : index === 1 ? 2.93 : -Math.atan2(-a.x, -a.z)
          p.place(
            a.x + Math.sin(theta) * distance,
            a.z + Math.cos(theta) * distance,
            theta,
            Math.atan(-offset / distance),
          )
          if (index === 1) p.y = 2.26
          a.yaw = theta - Math.PI + angle
          q.dialog = { npc: act === 'talk' ? index : -1 }
          if (index >= 10) {
            a.seen = act === 'ready' || act === 'run'
            a.moving = act === 'walk' || act === 'run'
            a.aware = act === 'run' ? 1 : 0
            a.walk = 1.18
          }
          // Let blends settle without moving the actor out of the inspection area.
          for (let i = 0; i < 36; i++)
            cast.bodies[index].update(a, i / 30, game, 1 / 30)
        }
        engine.draw(0.016)
      },
      { study, width, height, fov },
    )
    await page.screenshot({ path: path + '/' + study[0] + '.jpg', quality: 95 })
    console.log(study[0])
  }
  await page.evaluate(() => {
    const { p, b, q } = game,
      a = b.guards[0]
    const view = engine.action.cast.bodies[a.id]
    p.place(a.x, a.z + 2, 0, 0)
    q.dialog = null
    Object.assign(a, {
      moving: false,
      seen: false,
      aware: 0,
      walk: 0,
      flinch: 0,
    })
    const update = (t) => view.update(a, t, game, 1 / 60)
    for (let i = 0; i < 90; i++) update(i / 60)
    a.seen = true
    update(1.5)
    if (!(view.alert > 0.01 && view.alert < 0.4))
      throw Error('Abrupt pose transition')
    for (let i = 0; i < 60; i++) update(1.5 + i / 60)
    if (view.alert < 0.99) throw Error('Aim did not settle')
    const before = view.joint.spine02.rotation.x
    a.flinch = 0.22
    update(2.5)
    if (view.joint.spine02.rotation.x > before - 0.04)
      throw Error('Missing hit response')
    // A fatal lateral impulse tilts the root towards world +X, irrespective
    // of the guard's facing. Test the transformed up axis, not Euler angles.
    a.impact = { x: 1, z: 0, torque: 0, head: false, lower: false }
    a.hp = 0
    for (let i = 0; i <= 30; i++) {
      a.fall = i / 30
      update(2.5 + i / 60)
    }
    const head = view.joint.head.quaternion.clone()
    update(4)
    const up = view.root.up.clone().applyQuaternion(view.root.quaternion)
    if (up.x < 0.99 || !view.joint.head.quaternion.equals(head))
      throw Error('Unstable fall pose')
    const weapon = view.mount.getWorldPosition(view.root.position.clone())
    const ground = view.shade.position.y - 0.012
    if (
      view.shade.position.x - a.x < 0.65 ||
      weapon.y - ground > 0.19 ||
      weapon.y < ground
    )
      throw Error('Shadow or weapon missed the ground after the lateral hit')
  })
  assert.deepEqual(errors, [])
  console.log('Offline skinning, blends, hit, fall and weapon parts OK')
} finally {
  await browser.close()
}
