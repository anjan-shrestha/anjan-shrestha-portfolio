import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { DROP_TIME, GUNS, LIVES, MEDKIT_HEAL, NOBODY, RIVALS, aliveRivals, dropHeight, newRoyale, place, points, rivalHidden, startDrop, step, type Ev, type Pickup, type Royale } from '../../lib/royale/game'
import { HALF, PERSON, PLACES, WORLD, buildWorld, clearShot, firstHit, inBush, placeAt, type World } from '../../lib/royale/world'
import { play } from '../../lib/sound'
import { EndScreen, GameButtons, Intro, buzz, typing, useGameFonts, useScores, useTouch } from './Shell'
import { PAL, getPicture } from './royaleMap'
import { animatePerson, buildIsland, makeBullets, makeLoot, makeParachute, makePerson, makeStorm, makeTag, makeViewModel, rivalLook } from './royaleScene'
import { createBursts, startStage } from './stage'

const SUN = new THREE.Vector3(0.5, 0.74, 0.45).normalize()
const MOUSE = 0.0022
const LOOK_KEY = 'royale-look-speed'
const TEXT_EDGE = '0 0 3px rgba(18,12,32,.9), 0 1px 2px rgba(18,12,32,.9)'
const HEADING = { fontFamily: '"Yeseva One", Georgia, serif' }
const readLook = () => { try { const v = Number(localStorage.getItem(LOOK_KEY)); return v >= 0.4 && v <= 2 ? v : 1 } catch { return 1 } }

/** Asks the browser to hold the mouse. It may refuse, and that is fine: the mouse still turns the player while it is over the game. */
const lockMouse = (el: Element | null | undefined) => {
  try { const r = el?.requestPointerLock?.() as unknown; if (r && typeof (r as Promise<void>).catch === 'function') (r as Promise<void>).catch(() => { /* refused */ }) } catch { /* refused */ }
}
const labelFor = (p: Pickup) => p.kind === 'med' ? `Life, +${MEDKIT_HEAL}%` : `${GUNS[p.gun].name}, ${GUNS[p.gun].use}`
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`

type Hud = { lives: number; hp: number; left: number; points: number; gun: string; ammo: number; storm: string; inStorm: boolean; hidden: boolean; tip: string; countdown: number; hint: string }
type Used = { move: boolean; look: boolean; shoot: boolean }
type Result = { score: number; kills: number; place: number; total: number; won: boolean }

/** The island from above: small under the hearts, large with M, and the place to choose where to land. */
function MapView({ s, w, px, big, pin, onPick }: { s: MutableRefObject<Royale>; w: World; px: number; big?: boolean; pin?: MutableRefObject<[number, number]>; onPick?: (x: number, z: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!, g = c.getContext('2d')!
    const sc = px / WORLD, X = (x: number) => (x + HALF) * sc
    const draw = () => {
      const S = s.current
      g.clearRect(0, 0, px, px); g.drawImage(getPicture(w, px), 0, 0, px, px)
      if (S.phase !== 'map') {
        // The storm: everything outside the circle darker, a white circle, and the next one dashed in yellow.
        const Z = S.zone
        g.save(); g.beginPath(); g.rect(0, 0, px, px); g.arc(X(Z.x), X(Z.z), Z.r * sc, 0, Math.PI * 2); g.fillStyle = 'rgba(18,12,32,0.45)'; g.fill('evenodd')
        g.strokeStyle = '#fff'; g.lineWidth = big ? 2.5 : 1.5; g.beginPath(); g.arc(X(Z.x), X(Z.z), Z.r * sc, 0, Math.PI * 2); g.stroke()
        if (Z.mode !== 'done') { g.setLineDash([5, 4]); g.strokeStyle = PAL.gold; g.beginPath(); g.arc(X(Z.tx), X(Z.tz), Z.tr * sc, 0, Math.PI * 2); g.stroke() }
        g.restore()
      }
      if (big) {
        g.font = `600 ${Math.round(px / 36)}px Figtree, system-ui, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'
        for (const p of PLACES) { g.lineWidth = 4; g.strokeStyle = 'rgba(18,12,32,0.85)'; g.strokeText(p.name, X(p.x), X(p.z)); g.fillStyle = '#fff'; g.fillText(p.name, X(p.x), X(p.z)) }
      }
      // A rival who shot in the last second is a red dot.
      for (const r of S.rivals) if (r.alive && r.flash > 0) { g.fillStyle = '#ee6a5f'; g.beginPath(); g.arc(X(r.x), X(r.z), px / 80 + 2, 0, Math.PI * 2); g.fill() }
      if (S.phase !== 'map') {
        g.save(); g.translate(X(S.x), X(S.z)); g.rotate(-S.yaw)
        g.fillStyle = '#fff'; g.strokeStyle = '#120c20'; g.lineWidth = 1.5
        const k = px / 60 + 3; g.beginPath(); g.moveTo(0, -k * 1.3); g.lineTo(k, k); g.lineTo(0, k * 0.45); g.lineTo(-k, k); g.closePath(); g.fill(); g.stroke(); g.restore()
      } else if (pin) {
        const [x, z] = pin.current, k = px / 60
        g.fillStyle = '#d9605a'; g.strokeStyle = '#fff'; g.lineWidth = 2
        g.beginPath(); g.arc(X(x), X(z) - k * 2, k, 0, Math.PI * 2); g.fill(); g.stroke()
        g.beginPath(); g.moveTo(X(x), X(z)); g.lineTo(X(x) - k * 0.6, X(z) - k * 1.4); g.lineTo(X(x) + k * 0.6, X(z) - k * 1.4); g.closePath(); g.fill()
      }
    }
    draw()
    const id = setInterval(draw, big ? 50 : 100)
    return () => clearInterval(id)
  }, [s, w, px, big, pin])
  const at = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const b = e.currentTarget.getBoundingClientRect()
    return [((e.clientX - b.left) / b.width) * WORLD - HALF, ((e.clientY - b.top) / b.height) * WORLD - HALF]
  }
  return <canvas ref={ref} width={px} height={px} className={`block aspect-square w-full rounded-xl border border-white/40 shadow-lg ${onPick ? 'cursor-crosshair touch-manipulation' : ''}`}
    aria-label={onPick ? 'Island map. Choose where to land.' : 'Island map'} role={onPick ? 'button' : 'img'}
    onPointerMove={onPick && pin ? (e) => { pin.current = at(e) } : undefined}
    onClick={onPick ? (e) => { const [x, z] = at(e as unknown as React.PointerEvent<HTMLCanvasElement>); if (pin) pin.current = [x, z]; onPick(x, z) } : undefined} />
}

function Round({ onDone }: { onDone: (r: Result) => void }) {
  const mount = useRef<HTMLDivElement>(null), cross = useRef<HTMLDivElement>(null), label = useRef<HTMLDivElement>(null)
  const w = useMemo(() => buildWorld(), [])
  const s = useRef<Royale>(newRoyale(RIVALS))
  const [failed, setFailed] = useState(false)
  const [phase, setPhase] = useState<Royale['phase']>('map')
  const [hud, setHud] = useState<Hud>({ lives: LIVES, hp: 100, left: RIVALS, points: 0, gun: 'Pistol', ammo: -1, storm: '', inStorm: false, hidden: false, tip: '', countdown: DROP_TIME, hint: '' })
  const [paused, setPaused] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const [news, setNews] = useState<{ id: number; text: string }[]>([])
  const [arcs, setArcs] = useState<{ id: number; a: number }[]>([])
  const [hurt, setHurt] = useState(0)
  const [hitMark, setHitMark] = useState(false)
  const [placeName, setPlaceName] = useState('')
  const [banner, setBanner] = useState('')
  const [lookSpeed, setLookSpeed] = useState(readLook)
  const [stick, setStick] = useState<{ x: number; y: number; kx: number; ky: number } | null>(null)
  const touch = useTouch()
  const pausedRef = useRef(false), lookRef = useRef(lookSpeed), view = useRef<'third' | 'first'>('third'), used = useRef<Used>({ move: false, look: false, shoot: false })
  const keys = useRef(new Set<string>()), pad = useRef({ mx: 0, mz: 0, turn: 0, pitch: 0 }), mouse = useRef({ dx: 0, dy: 0, fire: false, over: false, nx: 0.5 })
  const fingers = useRef<{ stick: { id: number; ox: number; oy: number } | null; look: { id: number; x: number; y: number; t: number } | null }>({ stick: null, look: null })
  const pin = useRef<[number, number]>([0, 0])
  const uid = useRef(0)
  useEffect(() => { pausedRef.current = paused }, [paused])
  useEffect(() => { lookRef.current = lookSpeed; try { localStorage.setItem(LOOK_KEY, String(lookSpeed)) } catch { /* private window */ } }, [lookSpeed])

  const say = (text: string) => { const id = ++uid.current; setNews((n) => [...n.slice(-3), { id, text }]); setTimeout(() => setNews((n) => n.filter((x) => x.id !== id)), 4500) }
  const land = (x: number, z: number) => {
    if (s.current.phase !== 'map') return
    startDrop(s.current, w, x, z, Math.random)
    setPhase('drop'); play('open')
    if (!touch) lockMouse(mount.current)
  }
  const toggleMap = () => setMapOpen((o) => !o)

  useEffect(() => {
    const st = startStage(mount.current!, { fov: 58.4, near: 1, far: 7000, fog: [700, 3000], top: PAL.sky[0], horizon: PAL.sky[2], sun: [SUN.x, SUN.y, SUN.z], shadow: 512, exposure: 1 })
    if (!st) { setFailed(true); return }
    const { scene, camera, renderer } = st
    const fog = scene.fog as THREE.Fog
    fog.color.set(PAL.haze)
    scene.add(camera)
    const island = buildIsland(scene, w)
    // A soft glow around lit windows, lanterns and shots. It switches itself off if the computer cannot keep up.
    const composer = new EffectComposer(renderer)
    const glowPass = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.4, 1.05)
    composer.addPass(new RenderPass(scene, camera)); composer.addPass(glowPass); composer.addPass(new OutputPass())
    // If frames come slowly, first the glow goes, then the picture gets a little less sharp. Nothing is rebuilt, so there is no hitch.
    let glowOn = true, frameMs = 16, scale = 1, nextCheck = 0
    // At most 1500 pixels along the longer side, and a wider view on an upright phone.
    const fit = () => {
      const el = mount.current!, long = Math.max(el.clientWidth, el.clientHeight, 1), ratio = Math.min(window.devicePixelRatio || 1, 1500 / long) * scale
      renderer.setPixelRatio(ratio); composer.setPixelRatio(ratio); composer.setSize(Math.max(1, el.clientWidth), Math.max(1, el.clientHeight))
      camera.fov = el.clientHeight > el.clientWidth ? 71 : 58.4; camera.updateProjectionMatrix()
    }
    fit(); const ro = new ResizeObserver(fit); ro.observe(mount.current!)
    // Nothing on the island moves, so the sun draws its shadows once. People have a soft dark spot instead.
    renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.type = THREE.PCFSoftShadowMap
    const sun = st.sun, box = sun.shadow.camera as THREE.OrthographicCamera
    sun.color.set('#ffdcb0'); sun.intensity = 2
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 2
    scene.add(new THREE.HemisphereLight('#fff1e2', '#d9bfae', 1.0))
    box.left = -1350; box.right = 1350; box.top = 1350; box.bottom = -1350; box.near = 100; box.far = 6000; box.updateProjectionMatrix()
    sun.target.position.set(0, 0, 0); sun.position.copy(SUN).multiplyScalar(2500)
    renderer.shadowMap.needsUpdate = true

    const me = makePerson(PAL.you, { hair: '#3a2a2a' })
    scene.add(me.group)
    const chute = makeParachute(); chute.visible = false; scene.add(chute)
    const viewModel = makeViewModel(camera, PAL.you)
    const foes = s.current.rivals.map((r) => {
      const look = rivalLook(r.id), p = makePerson(look.jacket, look.look), tag = makeTag(r.name)
      p.group.visible = false; tag.group.visible = false
      scene.add(p.group, tag.group)
      return { p, tag, kick: 0, seen: false }
    })
    const loot = makeLoot(scene), storm = makeStorm(scene), bullets = makeBullets(scene)
    const fx = createBursts(THREE, scene, 400, 12)
    // Prepare everything now, while the map is up, so nothing stutters later: show every kind of thing once and compile it.
    const samples = loot.samples(Object.values(GUNS).map((g) => g.color)); samples.position.y = -600; scene.add(samples)
    bullets.sync([{ x: 0, z: 0, vx: 1, vz: 0, from: -2 }, { x: 0, z: 0, vx: 1, vz: 0, from: 0 }])
    me.group.visible = chute.visible = viewModel.group.visible = true
    for (const f of foes) f.p.group.visible = f.tag.group.visible = true
    renderer.compile(scene, camera)
    scene.remove(samples); bullets.sync([])

    const camPos = new THREE.Vector3(0, 900, 0), camGoal = new THREE.Vector3()
    let kick = 0, bloom = 0, camDist = 112, pitch = 0, arrowTurn = 0, smoothDx = 0, lastPlace = ''
    const onEvent = (e: Ev) => {
      const S = s.current
      if (e.kind === 'shot') {
        if (e.by === 'player') { kick = 1; bloom = Math.min(1, bloom + 0.35); used.current.shoot = true; play('tick') }
        else {
          const r = S.rivals.find((v) => Math.abs(v.x - e.x) < 1 && Math.abs(v.z - e.z) < 1)
          if (r) foes[r.id].kick = 1
          // Red arcs around the crosshair point at rivals who shoot nearby.
          if (Math.hypot(e.x - S.x, e.z - S.z) < 640) { const id = ++uid.current, a = Math.atan2(-(e.x - S.x), -(e.z - S.z)) - S.yaw; setArcs((v) => [...v.slice(-5), { id, a }]); setTimeout(() => setArcs((v) => v.filter((x) => x.id !== id)), 900) }
        }
      } else if (e.kind === 'hit') {
        const r = S.rivals[e.id]; fx.burst(r.x, PERSON * 0.6, r.z, '#ffd7c9', 8, 70)
        setHitMark(true); setTimeout(() => setHitMark(false), 160); play('hit')
      } else if (e.kind === 'ko') {
        // No blood: whoever is out vanishes in a puff.
        fx.burst(e.x, PERSON * 0.55, e.z, '#f4efe6', 60, 150)
        say(e.by === 'player' ? `You knocked out ${e.name}` : e.by === 'storm' ? `The storm got ${e.name}` : `${e.killer} knocked out ${e.name}`)
        play(e.by === 'player' ? 'success' : 'coin')
      } else if (e.kind === 'hurt') { setHurt((h) => h + 1); play('miss'); buzz(50) }
      else if (e.kind === 'life') { say(e.lives === 1 ? '1 life left' : `${e.lives} lives left`); play('lose'); buzz([80, 40, 120]) }
      else if (e.kind === 'landed') { say('You landed. Nobody can hurt you for 5 seconds'); play('open') }
      else if (e.kind === 'heal') { say(`Life +${MEDKIT_HEAL}%`); play('coin') }
      else if (e.kind === 'gun') { say(`Picked up a ${e.name.toLowerCase()}`); play('select') }
      else if (e.kind === 'empty') { say('Out of rounds. Back to the pistol'); play('miss') }
      else if (e.kind === 'storm') { say(e.mode === 'move' ? 'The storm is closing in' : e.mode === 'done' ? 'Last circle' : 'The next circle is on the map'); play('hint') }
    }

    let raf = 0, last = performance.now(), since = 0, finished = false
    const frame = (now: number) => {
      // Frames longer than 120 ms are a hidden or busy window, not a slow computer, so they do not count.
      if (now - last < 120 && document.hasFocus()) frameMs += (now - last - frameMs) * 0.03
      if (now > nextCheck) {
        nextCheck = now + 2500
        if (frameMs > 26) { if (glowOn) glowOn = false; else if (scale > 0.6) { scale *= 0.85; fit() } frameMs = 18 }
      }
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const S = s.current, k = keys.current, look = lookRef.current
      if (!pausedRef.current && !finished) {
        if (S.phase === 'map') {
          // The pin moves with the keys at 900 a second.
          const px = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0), pz = (k.has('s') || k.has('arrowdown') ? 1 : 0) - (k.has('w') || k.has('arrowup') ? 1 : 0)
          pin.current = [Math.max(-HALF, Math.min(HALF, pin.current[0] + px * 900 * dt)), Math.max(-HALF, Math.min(HALF, pin.current[1] + pz * 900 * dt))]
        }
        const onMap = S.phase === 'map'
        const fwd = onMap ? 0 : (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0)
        const side = onMap ? 0 : (k.has('d') ? 1 : 0) - (k.has('a') ? 1 : 0)
        // Arrow keys turn 2.7 a second, with a soft start and a quick stop.
        const arrows = onMap ? 0 : (k.has('arrowleft') ? 1 : 0) - (k.has('arrowright') ? 1 : 0)
        arrowTurn = arrows === 0 ? 0 : arrowTurn + (arrows * 2.7 - arrowTurn) * Math.min(1, dt * 8)
        smoothDx += (mouse.current.dx - smoothDx) * 0.6
        // Without the mouse held, it keeps turning near the left and right sides.
        const locked = document.pointerLockElement === mount.current
        const edge = !locked && !touch && mouse.current.over && S.phase === 'play' ? (mouse.current.nx < 0.08 ? 1.6 : mouse.current.nx > 0.92 ? -1.6 : 0) : 0
        const turn = (-smoothDx * MOUSE + pad.current.turn) * look + (arrowTurn + edge) * dt
        pitch = Math.max(-0.62, Math.min(0.5, pitch - mouse.current.dy * MOUSE * 0.85 * look + pad.current.pitch * look))
        mouse.current.dx = 0; mouse.current.dy = 0; pad.current.turn = 0; pad.current.pitch = 0
        const mx = side + pad.current.mx, mz = fwd + pad.current.mz
        if (Math.hypot(mx, mz) > 0.1) used.current.move = true
        if (Math.abs(turn) > 0.002) used.current.look = true
        const evs = step(S, w, dt, { mx, mz, turn, fire: mouse.current.fire, assist: k.has(' ') || k.has('enter'), auto: touch, pick: k.has('e') }, Math.random)
        evs.forEach(onEvent)
        if (S.phase === 'over' && !finished) {
          finished = true; document.exitPointerLock?.()
          const result: Result = { score: points(S), kills: S.kills, place: place(S), total: S.total, won: S.won }
          setBanner(S.won ? 'Last one standing' : 'Knocked out')
          play(S.won ? 'success' : 'lose'); buzz([120, 60, 220])
          setTimeout(() => onDone(result), 1600)
        }
        since += dt
        if (since > 0.1) {
          since = 0
          const u = used.current
          const tip = S.phase !== 'play' ? '' : !u.move ? (touch ? 'Left thumb to walk' : 'W A S D to walk') : !u.look ? (touch ? 'Right thumb to look around' : 'Mouse ← → to look around') : !u.shoot ? (touch ? 'Face a rival and you shoot by yourself' : 'Space to aim and shoot, or click') : ''
          const Z = S.zone
          const storm = S.inStorm ? 'Get into the circle' : Z.mode === 'wait' ? `Storm in ${Math.ceil(Z.t)} s` : Z.mode === 'move' ? 'Storm closing in' : 'Last circle'
          const next: Hud = { lives: S.lives, hp: Math.max(0, Math.round(S.hp)), left: aliveRivals(S).length, points: points(S), gun: GUNS[S.gun].name, ammo: S.ammo === Infinity ? -1 : S.ammo, storm, inStorm: S.phase === 'play' && S.inStorm, hidden: S.phase === 'play' && S.hidden, tip, countdown: Math.max(0, Math.ceil(DROP_TIME - S.dropT)), hint: S.hint ? GUNS[S.hint].name : '' }
          setHud((h) => (Object.keys(next) as (keyof Hud)[]).every((key) => h[key] === next[key]) ? h : next)
          setPhase((p) => (p === S.phase ? p : S.phase))
          // The name of a place shows for about 2 seconds when you walk into it.
          const here = S.phase === 'play' ? placeAt(S.x, S.z)?.name ?? '' : ''
          if (here && here !== lastPlace) { setPlaceName(here); setTimeout(() => setPlaceName((n) => (n === here ? '' : n)), 2000) }
          if (S.phase === 'play') lastPlace = here
          // Names show over rivals in sight, up to 760 away, unless they hide in a bush.
          for (const r of S.rivals) foes[r.id].seen = r.alive && Math.hypot(r.x - S.x, r.z - S.z) < 760 && !rivalHidden(w, r) && clearShot(S.x, S.z, r.x, r.z, w)
        }
      }

      // Put everything where the rules say it is.
      const S2 = s.current, py = S2.phase === 'drop' ? dropHeight(S2.dropT) : 0, playing = S2.phase !== 'map'
      kick = Math.max(0, kick - dt * 9); bloom = Math.max(0, bloom - dt * 2.5)
      me.group.position.set(S2.x, py, S2.z); me.group.rotation.y = S2.yaw
      animatePerson(me, S2.walk, Math.hypot(S2.vx, S2.vz), 208, kick, now / 1000, 0)
      me.group.visible = playing && S2.phase !== 'over' && view.current === 'third' && !(S2.grace > 0 && Math.floor(S2.grace * 12) % 2 === 0)
      viewModel.group.visible = view.current === 'first' && S2.phase === 'play'
      viewModel.gun.position.z = -20 + kick * 3
      chute.visible = S2.phase === 'drop'; chute.position.set(S2.x, py + 150, S2.z); chute.rotation.y = S2.yaw
      S2.rivals.forEach((r, i) => {
        const f = foes[i], on = r.alive && playing
        f.p.group.visible = on; f.tag.group.visible = on && f.seen
        if (!on) return
        f.kick = Math.max(0, f.kick - dt * 9)
        f.p.group.position.set(r.x, 0, r.z); f.p.group.rotation.y = r.yaw
        animatePerson(f.p, r.walk, Math.hypot(r.vx, r.vz), 120, f.kick, now / 1000, r.id)
        f.tag.group.position.set(r.x, PERSON + 26, r.z); f.tag.group.quaternion.copy(camera.quaternion); f.tag.set(r.hp)
      })
      loot.sync(playing ? S2.pickups : [], (g) => GUNS[g as keyof typeof GUNS].color, now / 1000, S2.x, S2.z)
      bullets.sync(S2.bullets)
      storm.update(S2.zone.x, S2.zone.z, S2.zone.r, playing, dt)
      island.hideIn(S2.phase === 'play' && inBush(w, S2.x, S2.z) ? w.bushes.findIndex((b) => Math.hypot(b.x - S2.x, b.z - S2.z) < b.r + 4) : -1)
      // Haze starts at 700 and hides everything from 3000, or from 1300 in the storm.
      fog.far += ((S2.inStorm && S2.phase === 'play' ? 1300 : 3000) - fog.far) * Math.min(1, dt * 3)

      // Camera: 112 behind, 25 to the right and 15 above the eyes; closer when something is in the way, and back slowly. V looks through your own eyes.
      const fx2 = -Math.sin(S2.yaw), fz2 = -Math.cos(S2.yaw), rx = Math.cos(S2.yaw), rz = -Math.sin(S2.yaw), eyes = 60
      const near = Math.min(1, py / 160), p = S2.phase === 'drop' ? -0.42 * near + pitch * (1 - near) : pitch
      const lookAt = (cx: number, cy: number, cz: number) => camera.lookAt(cx + fx2 * Math.cos(p) * 500, cy + Math.sin(p) * 500, cz + fz2 * Math.cos(p) * 500)
      if (S2.phase === 'map') {
        const a = now * 0.00005
        camera.position.set(Math.cos(a) * 1500, 760, Math.sin(a) * 1500); camera.lookAt(0, 0, 0)
      } else if (view.current === 'first' && S2.phase === 'play') {
        camera.position.set(S2.x + fx2 * 6, eyes, S2.z + fz2 * 6); lookAt(camera.position.x, eyes, camera.position.z)
      } else {
        const want = S2.phase === 'drop' ? 260 : 112, ox = S2.x + rx * 12, oz = S2.z + rz * 12
        const tx = S2.x - fx2 * want + rx * 25, tz = S2.z - fz2 * want + rz * 25
        let dist = want
        if (S2.phase !== 'drop') { const hit = firstHit(ox, oz, tx, tz, w); if (hit < want) dist = Math.max(20, hit - 18) }
        camDist = dist < camDist ? dist : camDist + (dist - camDist) * Math.min(1, dt * 2.5)
        const k2 = camDist / want, cx = ox + (tx - ox) * k2, cz = oz + (tz - oz) * k2
        // The camera glides after its spot instead of jumping, which smooths out every step and turn.
        const cy = py + eyes + 15 + (S2.phase === 'drop' ? 80 : 0)
        camGoal.set(cx, cy, cz)
        if (camPos.distanceTo(camGoal) > 400) camPos.copy(camGoal)
        else camPos.lerp(camGoal, 1 - Math.exp(-dt * 18))
        camera.position.copy(camPos); lookAt(camPos.x, camPos.y - (S2.phase === 'drop' ? 120 : 0), camPos.z)
      }
      st.followSun(S2.x, 0, S2.z)
      sun.target.position.set(0, 0, 0); sun.position.copy(SUN).multiplyScalar(2500)
      island.update(pausedRef.current ? 0 : dt, S2.x, S2.z)
      fx.update(pausedRef.current ? 0 : dt, 0)
      if (glowOn) composer.render(dt); else renderer.render(scene, camera)

      // The crosshair opens a little with every shot and turns coral on a rival. The label floats over the nearest thing to pick up.
      if (cross.current) { cross.current.style.setProperty('--gap', `${5 + bloom * 9}px`); cross.current.style.color = S2.aim !== NOBODY ? '#ff8d7f' : '#ffffff' }
      if (label.current) {
        const it = S2.phase === 'play' ? S2.label : null
        if (!it) label.current.style.opacity = '0'
        else {
          const v = new THREE.Vector3(it.x, 62, it.z).project(camera), el = mount.current!
          const swap = S2.hint && it.kind === 'gun' && it.gun === S2.hint ? (touch ? ' · tap Swap' : ' · E to swap') : ''
          label.current.textContent = labelFor(it) + swap
          label.current.style.opacity = v.z < 1 ? '1' : '0'
          label.current.style.transform = `translate(${((v.x + 1) / 2) * el.clientWidth}px, ${((1 - v.y) / 2) * el.clientHeight}px) translate(-50%, -100%)`
        }
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    const key = (down: boolean) => (e: KeyboardEvent) => {
      if (typing(e)) return
      const kk = e.key === ' ' ? ' ' : e.key.toLowerCase()
      if (down && !e.repeat && s.current.phase === 'map' && (kk === ' ' || kk === 'enter')) { land(pin.current[0], pin.current[1]); e.preventDefault(); return }
      if (['w', 'a', 's', 'd', ' ', 'enter', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'e'].includes(kk)) { if (down) keys.current.add(kk); else keys.current.delete(kk); e.preventDefault(); return }
      if (!down || e.repeat) return
      if (kk === 'm') toggleMap()
      else if (kk === 'v') view.current = view.current === 'third' ? 'first' : 'third'
      else if (kk === 'p' || kk === 'escape') setPaused((v) => (kk === 'escape' ? true : !v))
    }
    const kd = key(true), ku = key(false)
    const hide = () => { if (document.hidden) { setPaused(true); keys.current.clear() } }
    const blur = () => { if (['play', 'drop'].includes(s.current.phase) && !finished) { setPaused(true); keys.current.clear() } }
    const lock = () => { if (!document.pointerLockElement && ['play', 'drop'].includes(s.current.phase) && !finished && !touch) setPaused(true) }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('blur', blur); document.addEventListener('visibilitychange', hide); document.addEventListener('pointerlockchange', lock)
    return () => {
      cancelAnimationFrame(raf); document.exitPointerLock?.(); ro.disconnect()
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', blur); document.removeEventListener('visibilitychange', hide); document.removeEventListener('pointerlockchange', lock)
      composer.dispose(); st.dispose()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Touch: the left 45% is a stick that appears where the thumb goes down; the rest looks around, faster for quick swipes.
  const units = () => 680 / Math.max(1, mount.current?.clientHeight ?? 680)
  const onTouchDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top
    e.currentTarget.setPointerCapture(e.pointerId)
    if (x < b.width * 0.45 && !fingers.current.stick) { fingers.current.stick = { id: e.pointerId, ox: x, oy: y }; setStick({ x, y, kx: 0, ky: 0 }) }
    else if (!fingers.current.look) fingers.current.look = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }
  }
  const onTouchMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const f = fingers.current, b = e.currentTarget.getBoundingClientRect()
    if (f.stick?.id === e.pointerId) {
      const r = 44 / units()
      let dx = e.clientX - b.left - f.stick.ox, dy = e.clientY - b.top - f.stick.oy
      const len = Math.hypot(dx, dy)
      if (len > r) { dx = (dx / len) * r; dy = (dy / len) * r }
      const live = len / r > 0.12
      pad.current.mx = live ? dx / r : 0; pad.current.mz = live ? -dy / r : 0
      setStick({ x: f.stick.ox, y: f.stick.oy, kx: dx, ky: dy })
    } else if (f.look?.id === e.pointerId) {
      const now = performance.now(), dx = (e.clientX - f.look.x) * units(), dy = (e.clientY - f.look.y) * units(), fast = Math.min(0.7, Math.hypot(dx, dy) / Math.max(1, now - f.look.t) / 3)
      pad.current.turn -= dx * 0.0046 * (1 + fast); pad.current.pitch -= dy * 0.0046 * 0.85
      f.look = { id: e.pointerId, x: e.clientX, y: e.clientY, t: now }
    }
  }
  const onTouchUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const f = fingers.current
    if (f.stick?.id === e.pointerId) { f.stick = null; pad.current.mx = 0; pad.current.mz = 0; setStick(null) }
    if (f.look?.id === e.pointerId) f.look = null
  }

  const resume = () => { setPaused(false); if (!touch && s.current.phase !== 'map') lockMouse(mount.current) }
  const pct = Math.max(0, Math.min(100, hud.hp))
  return (
    <div className="mx-auto flex h-full w-full max-w-[75rem] flex-col gap-3">
      <div className="relative h-[min(34rem,72svh)] w-full shrink-0 overflow-hidden rounded-2xl border border-line bg-[#120c20]" style={{ fontFamily: 'Figtree, system-ui, sans-serif' }}>
        <div ref={mount} className="absolute inset-0 touch-none select-none"
          onPointerDown={(e) => {
            if (s.current.phase === 'map') return
            if (e.pointerType !== 'mouse') { if (phase === 'play' && !paused) onTouchDown(e); return }
            if (e.button !== 0) return
            if (document.pointerLockElement !== e.currentTarget) lockMouse(e.currentTarget)
            mouse.current.fire = true
          }}
          onPointerUp={(e) => { if (e.pointerType === 'mouse') mouse.current.fire = false; else onTouchUp(e) }}
          onPointerCancel={(e) => { if (e.pointerType !== 'mouse') onTouchUp(e) }}
          onPointerMove={(e) => {
            if (e.pointerType !== 'mouse') { onTouchMove(e); return }
            const b = e.currentTarget.getBoundingClientRect()
            mouse.current.over = true; mouse.current.nx = (e.clientX - b.left) / b.width
            if (s.current.phase !== 'play' && s.current.phase !== 'drop') return
            mouse.current.dx += e.movementX; mouse.current.dy += e.movementY
          }}
          onPointerLeave={() => { mouse.current.over = false }}
          onContextMenu={(e) => e.preventDefault()}
          role="img" aria-label="Last One Standing 3D view. W A S D to walk, the mouse to look, click to shoot, Space to aim and shoot." />
        <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(ellipse at center, transparent 60%, rgba(18,12,32,0.38) 100%)' }} aria-hidden />

        {phase !== 'map' && !failed && (
          <div className="pointer-events-none absolute inset-0 text-white" style={{ textShadow: TEXT_EDGE }}>
            {hud.inStorm && <div className="absolute inset-0" style={{ background: 'rgba(99,76,138,0.28)', boxShadow: 'inset 0 0 140px 40px rgba(99,76,138,0.6)' }} aria-hidden />}
            {hurt > 0 && <div key={hurt} className="royale-hurt absolute inset-0" style={{ boxShadow: 'inset 0 0 90px 24px rgba(238,106,95,0.7)' }} aria-hidden />}
            {/* Top left: the points and how many are left. */}
            <div className="absolute top-3 left-3"><p className="text-[1.7rem] leading-none" style={HEADING}>{hud.points}</p><p className="text-[0.8rem] opacity-90">{hud.left} rivals left</p></div>
            {/* Top right: hearts, life, and the small map under them. */}
            <div className="absolute top-3 right-3 flex w-[104px] flex-col items-end gap-1.5 sm:w-[124px]">
              <p className="flex items-center gap-1 text-[1.05rem]" aria-label={`${hud.lives} lives, ${hud.hp}% life`}>{Array.from({ length: LIVES }, (_, i) => <span key={i} style={{ color: '#ee6a5f', opacity: i < hud.lives ? 1 : 0.25 }}>♥</span>)}<span className="ml-1 text-[0.85rem]">{hud.hp}%</span></p>
              <button type="button" aria-label="Open the map" className="pointer-events-auto w-full" onClick={toggleMap}><MapView s={s} w={w} px={124} /></button>
            </div>
            {/* Left: the last four messages. */}
            <div className="absolute top-20 left-3 grid max-w-[55%] gap-1 text-[0.85rem]" aria-live="polite">{news.map((n) => <p key={n.id}>{n.text}</p>)}</div>
            {placeName && <p className="absolute top-[22%] left-1/2 -translate-x-1/2 text-[1.5rem]" style={HEADING}>{placeName}</p>}
            {hud.hidden && <p className="absolute top-[30%] left-1/2 -translate-x-1/2 text-[0.85rem] text-[#bfe8b8]">Hidden in a bush</p>}
            {/* The crosshair: four short lines, a cross on a hit, and red arcs toward whoever shoots at you. */}
            <div ref={cross} className="absolute top-1/2 left-1/2 size-0" style={{ ['--gap' as string]: '5px' }} aria-hidden>
              {[0, 90, 180, 270].map((r) => <span key={r} className="absolute block h-[2px] w-[9px] bg-current" style={{ transform: `rotate(${r}deg) translateX(var(--gap))`, transformOrigin: '0 50%', top: -1, left: 0, boxShadow: '0 0 2px rgba(18,12,32,.9)' }} />)}
              {hitMark && <span className="absolute -top-[9px] -left-[6px] text-[0.9rem] font-bold text-[#ff8d7f]">✕</span>}
              {arcs.map((a) => <span key={a.id} className="absolute block size-0" style={{ transform: `rotate(${-a.a}rad)` }}><span className="absolute block h-[5px] w-12 -translate-x-1/2 -translate-y-[58px] rounded-full bg-[#ee6a5f]/90" /></span>)}
            </div>
            <div ref={label} className="absolute top-0 left-0 rounded-full bg-[#120c20]/55 px-2.5 py-0.5 text-[0.8rem] whitespace-nowrap opacity-0" />
            {hud.tip && <p className="absolute bottom-24 left-1/2 -translate-x-1/2 rounded-full bg-[#120c20]/60 px-4 py-1.5 text-center text-[0.9rem]" role="status">{hud.tip}</p>}
            {phase === 'drop' && <p className="absolute bottom-24 left-1/2 -translate-x-1/2 rounded-full bg-[#120c20]/60 px-4 py-1.5 text-[1rem]" role="status">Parachuting in… {hud.countdown}</p>}
            {/* Bottom middle: the gun and rounds, the storm, and the life bar. */}
            <div className="absolute bottom-4 left-1/2 w-[min(300px,70%)] -translate-x-1/2">
              <div className="mb-1 flex justify-between gap-3 text-[0.85rem]"><span>{hud.gun} {hud.ammo < 0 ? '∞' : hud.ammo}</span><span className={hud.inStorm ? 'text-[#d9c8ff]' : ''}>{hud.storm}</span></div>
              <div className="h-2.5 overflow-hidden rounded-full bg-[#120c20]/55"><div className="h-full rounded-full transition-[width]" style={{ width: `${pct}%`, background: pct < 35 ? '#d9605a' : '#6fa56b' }} /></div>
            </div>
            {banner && <div className="absolute inset-0 grid place-items-center bg-[#120c20]/35"><p className="text-[2.4rem]" style={HEADING}>{banner}</p></div>}
          </div>
        )}

        {touch && stick && <div className="pointer-events-none absolute size-[88px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/50 bg-white/10" style={{ left: stick.x, top: stick.y }} aria-hidden><span className="absolute top-1/2 left-1/2 size-9 rounded-full bg-white/70" style={{ transform: `translate(calc(-50% + ${stick.kx}px), calc(-50% + ${stick.ky}px))` }} /></div>}
        {touch && hud.hint && phase === 'play' && !paused && <button type="button" className="btn btn-fill absolute right-3 bottom-16 z-10 !min-h-10 !px-4 text-[0.9rem]" onPointerDown={(e) => e.stopPropagation()} onClick={() => { keys.current.add('e'); setTimeout(() => keys.current.delete('e'), 160) }}>Swap to {hud.hint}</button>}

        {phase === 'map' && !failed && (
          <div className="absolute inset-0 z-20 grid place-items-center overflow-y-auto bg-[#120c20]/55 p-4">
            <div className="flex w-full flex-col items-center gap-3">
              <p className="text-[1.3rem] text-white" style={{ ...HEADING, textShadow: TEXT_EDGE }}>Pick a place to land</p>
              <div style={{ width: 'min(calc(100% - 32px), calc(min(34rem, 72svh) - 150px))' }}><MapView s={s} w={w} px={520} big pin={pin} onPick={land} /></div>
              <p className="text-[0.85rem] text-white/85">Click the map, or move the pin with the arrow keys and press Space</p>
            </div>
          </div>
        )}
        {mapOpen && phase !== 'map' && (
          <div className="absolute inset-0 z-20 grid place-items-center bg-[#120c20]/65 p-3" onClick={toggleMap}>
            <div style={{ width: 'min(calc(100% - 32px), calc(min(34rem, 72svh) - 90px))' }}><MapView s={s} w={w} px={560} big /><p className="mt-2 text-center text-[0.85rem] text-white/80">Press M or tap to close</p></div>
          </div>
        )}
        {failed && <div className="absolute inset-0 grid place-items-center p-6 text-center text-white"><p className="max-w-[40ch]"><span className="block text-[1.1rem] font-semibold">3D could not start</span>Your browser did not allow 3D graphics (WebGL). Try another browser, or turn on hardware acceleration in your browser settings.</p></div>}
        {paused && <div className="absolute inset-0 z-30 grid place-items-center bg-[#120c20]/55"><div className="grid gap-3 rounded-2xl bg-[#fdf7f0] px-8 py-6 text-center text-[#2e2038]"><p className="text-[1.4rem]" style={HEADING}>Paused</p><button type="button" className="btn btn-fill btn-glow" onClick={resume} autoFocus>Back to the island</button></div></div>}
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 text-[0.85rem]">
        <p>{touch ? 'Left thumb walks · right thumb looks · face a rival to shoot · tap the map to open it' : 'W A S D walk · mouse looks · click shoots · Space aims and shoots · E swaps gun · M map · V view · Esc pause'}</p>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2">Look speed <input type="range" min={0.4} max={2} step={0.1} value={lookSpeed} onChange={(e) => setLookSpeed(Number(e.target.value))} className="w-24" /></label>
          <GameButtons paused={paused} onPause={() => setPaused((v) => !v)} />
        </div>
      </div>
    </div>
  )
}

export function LastOneStanding() {
  useGameFonts()
  const { board, best, submit } = useScores('royale')
  const [playing, setPlaying] = useState(false)
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<(Result & { isBest: boolean }) | null>(null)

  if (result) return <EndScreen title={result.won ? 'Last one standing!' : `You came ${ordinal(result.place)}`} score={result.score} isBest={result.isBest} board={board} onAgain={() => { setResult(null); setRun(run + 1); setPlaying(true) }} onMenu={() => { setResult(null); setPlaying(false) }}
    details={[['Place', `${result.place} of ${result.total}`], ['Knocked out', `${result.kills} of ${result.total - 1}`], ['Result', result.won ? 'Won' : 'Out of lives']]} />
  if (playing) return <Round key={run} onDone={(r) => { setPlaying(false); setResult({ ...r, isBest: submit(r.score) }) }} />
  return (
    <Intro title="Last One Standing" lines={[`Land on an island with ${RIVALS} rivals and be the last one left.`]}>
      <div><button type="button" className="btn btn-fill btn-glow !min-h-12 !px-8" onClick={() => { play('select'); setPlaying(true) }} autoFocus>Jump</button></div>
      <p className="text-[0.95rem]">How to play is just below the game.</p>
      <p className="text-[0.95rem]">Best score: <span className="font-mono text-ink">{best}</span></p>
    </Intro>
  )
}
