import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { DROP_TIME, GUNS, HANDLING, LIVES, MEDKIT_HEAL, NOBODY, RIVALS, STANCES, aliveRivals, dropHeight, newRoyale, place, points, rivalHidden, startDrop, step, type Ev, type GunId, type Input, type Pickup, type Royale } from '../../lib/royale/game'
import { HELMET, ITEMS, LEVEL_COLOR, VEST, gearName, type ItemId } from '../../lib/royale/items'
import { CHEST, HALF, PERSON, PLACES, WORLD, buildWorld, clearShot, firstHit, houseAt, inBush, placeAt, type World } from '../../lib/royale/world'
import { play, type SoundName } from '../../lib/sound'
import { EndScreen, GameButtons, Intro, buzz, typing, useGameFonts, useScores, useTouch } from './Shell'
import { ITEM_KEYS, RoyaleBag, quickItems } from './RoyaleBag'
import { makeChests, makeDoors } from './royaleHouses'
import { PAL, getPicture } from './royaleMap'
import { animatePerson, buildIsland, makeBullets, makeLoot, makeParachute, makePerson, makeStorm, makeTag, makeViewModel, posePerson, rivalLook, type LootLook } from './royaleScene'
import { createBursts, startStage } from './stage'

const SUN = new THREE.Vector3(0.5, 0.74, 0.45).normalize()
const MOUSE = 0.0022
const SHOT_SOUND: Record<GunId, SoundName> = { pistol: 'gunPistol', smg: 'gunSmg', rifle: 'gunRifle', shotgun: 'gunShotgun', sniper: 'gunSniper' }
const LOOK_KEY = 'royale-look-speed'
const TEXT_EDGE = '0 0 3px rgba(18,12,32,.9), 0 1px 2px rgba(18,12,32,.9)'
const HEADING = { fontFamily: '"Yeseva One", Georgia, serif' }
const readLook = () => { try { const v = Number(localStorage.getItem(LOOK_KEY)); return v >= 0.4 && v <= 2 ? v : 1 } catch { return 1 } }

/** Asks the browser to hold the mouse. It may refuse, and that is fine: the mouse still turns the player while it is over the game. */
const lockMouse = (el: Element | null | undefined) => {
  try { const r = el?.requestPointerLock?.() as unknown; if (r && typeof (r as Promise<void>).catch === 'function') (r as Promise<void>).catch(() => { /* refused */ }) } catch { /* refused */ }
}
const labelFor = (p: Pickup) => p.kind === 'med' ? `Life, +${MEDKIT_HEAL}%` : p.kind === 'item' ? `${ITEMS[p.item!].name}, ${ITEMS[p.item!].use}` : p.kind === 'gear' ? gearName(p.gear!, p.level ?? 1) : p.kind === 'ammo' ? `${GUNS[p.gun].name} rounds ×${p.ammo}` : `${GUNS[p.gun].name}, ${GUNS[p.gun].use}`
const PROMPTS = { chest: ['F', 'Open the chest'], window: ['Space', 'Climb through the window'], prop: ['F', 'Keep the door open'], unprop: ['F', 'Let the door shut'] } as const
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`

type Hud = { lives: number; hp: number; left: number; points: number; gun: string; ammo: number; storm: string; inStorm: boolean; hidden: boolean; tip: string; countdown: number; hint: string; reserve: number; reloading: boolean; breath: number; stance: Royale['stance']; other: string; prompt: Royale['prompt']; gear: string; quick: string; boost: number; using: string }
/** Keys that do something once. They wait here for the next step of the game. */
type Taps = Pick<Input, 'jump' | 'reload' | 'stance' | 'slot' | 'use' | 'heal' | 'drop'>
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
  const [hud, setHud] = useState<Hud>({ lives: LIVES, hp: 100, left: RIVALS, points: 0, gun: 'Pistol', ammo: -1, storm: '', inStorm: false, hidden: false, tip: '', countdown: DROP_TIME, hint: '', reserve: -1, reloading: false, breath: 100, stance: 'stand', other: '', prompt: null, gear: '', quick: '', boost: 0, using: '' })
  const [bagOpen, setBagOpen] = useState(false), [, redraw] = useState(0)
  const bagRef = useRef(false), useBar = useRef<HTMLDivElement>(null)
  const [touchAim, setTouchAim] = useState(false)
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
  // The game loop starts once and would keep the first answer, so it asks this instead.
  const touchRef = useRef(touch)
  useEffect(() => { touchRef.current = touch }, [touch])
  const pausedRef = useRef(false), lookRef = useRef(lookSpeed), view = useRef<'third' | 'first'>('third'), used = useRef<Used>({ move: false, look: false, shoot: false })
  const keys = useRef(new Set<string>()), pad = useRef({ mx: 0, mz: 0, turn: 0, pitch: 0 }), mouse = useRef({ dx: 0, dy: 0, fire: false, aim: false, over: false, nx: 0.5 }), taps = useRef<Taps>({}), touchAimRef = useRef(false)
  const fingers = useRef<{ stick: { id: number; ox: number; oy: number } | null; look: { id: number; x: number; y: number; t: number } | null }>({ stick: null, look: null })
  const pin = useRef<[number, number]>([0, 0])
  const uid = useRef(0)
  useEffect(() => { pausedRef.current = paused }, [paused])
  useEffect(() => { touchAimRef.current = touchAim }, [touchAim])
  useEffect(() => {
    bagRef.current = bagOpen
    if (!bagOpen) return
    // Show what changes in the bag while it is open.
    const id = setInterval(() => redraw((n) => n + 1), 150)
    return () => clearInterval(id)
  }, [bagOpen])
  const tap = (t: Taps) => { if (s.current.phase === 'play' && !pausedRef.current) taps.current = { ...taps.current, ...t } }
  useEffect(() => { lookRef.current = lookSpeed; try { localStorage.setItem(LOOK_KEY, String(lookSpeed)) } catch { /* private window */ } }, [lookSpeed])

  const say = (text: string) => { const id = ++uid.current; setNews((n) => [...n.slice(-3), { id, text }]); setTimeout(() => setNews((n) => n.filter((x) => x.id !== id)), 4500) }
  const land = (x: number, z: number) => {
    if (s.current.phase !== 'map') return
    startDrop(s.current, w, x, z, Math.random)
    setPhase('drop'); play('open')
    if (!touchRef.current) lockMouse(mount.current)
  }
  const toggleMap = () => setMapOpen((o) => !o)
  /** The bag needs the mouse pointer, and the game keeps going behind it. */
  const showBag = (open: boolean) => {
    if (open && (s.current.phase !== 'play' || pausedRef.current)) return
    bagRef.current = open; setBagOpen(open)
    mouse.current.fire = mouse.current.aim = false
    if (open) document.exitPointerLock?.(); else if (!touchRef.current && s.current.phase === 'play' && !pausedRef.current) lockMouse(mount.current)
  }

  useEffect(() => {
    // Keep the element itself: React clears the ref before this effect's cleanup runs, and a frame can land in between.
    const host = mount.current!
    const st = startStage(host, { fov: 58.4, near: 1, far: 7000, fog: [700, 3000], top: PAL.sky[0], horizon: PAL.sky[2], sun: [SUN.x, SUN.y, SUN.z], shadow: 512, exposure: 1 })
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
    // Aiming magnifies by narrowing the view.
    let wideFov = 58.4, zoom = 1
    const zoomTo = (z: number) => { zoom = z; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(wideFov) / 2) / z)); camera.updateProjectionMatrix() }
    // At most 1500 pixels along the longer side, and a wider view on an upright phone.
    const fit = () => {
      const el = host, long = Math.max(el.clientWidth, el.clientHeight, 1), ratio = Math.min(window.devicePixelRatio || 1, 1500 / long) * scale
      renderer.setPixelRatio(ratio); composer.setPixelRatio(ratio); composer.setSize(Math.max(1, el.clientWidth), Math.max(1, el.clientHeight))
      wideFov = el.clientHeight > el.clientWidth ? 71 : 58.4; zoomTo(zoom)
    }
    fit(); const ro = new ResizeObserver(fit); ro.observe(host)
    // Nothing on the island moves, so the sun draws its shadows once. People have a soft dark spot instead.
    renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.type = THREE.PCFShadowMap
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
    const doors = makeDoors(scene, w), chests = makeChests(scene, w)
    // One lamp that is always in the room you are in, so rooms are bright without lighting 18 houses.
    const lamp = new THREE.PointLight('#ffd9a0', 0, 330, 0.55); scene.add(lamp)
    const lookOf = (p: Pickup): LootLook => p.kind === 'med' ? { shape: 'med', color: '', plain: (p.y ?? 0) > 0 || houseAt(w, p.x, p.z) >= 0 } : p.kind === 'gun' ? { shape: 'gun', color: GUNS[p.gun].color, plain: (p.y ?? 0) > 0 || houseAt(w, p.x, p.z) >= 0 }
      : p.kind === 'ammo' ? { shape: 'ammo', color: GUNS[p.gun].color, plain: true } : p.kind === 'item' ? { shape: p.item!, color: '', plain: true } : { shape: p.gear!, color: LEVEL_COLOR[p.level ?? 1], plain: true }
    const loot = makeLoot(scene), storm = makeStorm(scene), bullets = makeBullets(scene)
    const fx = createBursts(THREE, scene, 400, 12)
    // Prepare everything now, while the map is up, so nothing stutters later: show every kind of thing once and compile it.
    const samples = loot.samples(Object.values(GUNS).map((g) => g.color)); samples.position.y = -600; scene.add(samples)
    bullets.sync([{ x: 0, y: 0, z: 0, vx: 1, vy: 0, vz: 0, from: -2 }, { x: 0, y: 0, z: 0, vx: 1, vy: 0, vz: 0, from: 0 }])
    me.group.visible = chute.visible = viewModel.group.visible = true
    for (const f of foes) f.p.group.visible = f.tag.group.visible = true
    renderer.compile(scene, camera)
    scene.remove(samples); bullets.sync([])

    const camPos = new THREE.Vector3(0, 900, 0), camGoal = new THREE.Vector3()
    let kick = 0, bloom = 0, camDist = 112, arrowTurn = 0, smoothDx = 0, lastPlace = ''
    // All of these glide to where they should be: how far you are aiming, crouching and lying, your eye height, and the climb from recoil.
    let ads = 0, crouch = 0, prone = 0, eyes = STANCES.stand.eyes, climb = 0, stepped = 0, indoors = 0
    const eye = new THREE.Vector3()
    const onEvent = (e: Ev) => {
      const S = s.current
      if (e.kind === 'shot') {
        if (e.by === 'player') { kick = 1; bloom = Math.min(1, bloom + 0.35); used.current.shoot = true; climb = Math.min(0.12, climb + HANDLING[e.gun].kick * (S.aiming ? 1 : 1.8)); play(SHOT_SOUND[e.gun]) }
        else {
          const r = S.rivals.find((v) => Math.abs(v.x - e.x) < 1 && Math.abs(v.z - e.z) < 1)
          if (r) foes[r.id].kick = 1
          if (Math.hypot(e.x - S.x, e.z - S.z) < 420) play(SHOT_SOUND[e.gun])
          // Red arcs around the crosshair point at rivals who shoot nearby.
          if (Math.hypot(e.x - S.x, e.z - S.z) < 640) { const id = ++uid.current, a = Math.atan2(-(e.x - S.x), -(e.z - S.z)) - S.yaw; setArcs((v) => [...v.slice(-5), { id, a }]); setTimeout(() => setArcs((v) => v.filter((x) => x.id !== id)), 900) }
        }
      } else if (e.kind === 'hit') {
        const r = S.rivals[e.id]; fx.burst(r.x, r.y + PERSON * (e.head ? 0.9 : 0.6), r.z, e.head ? '#fff3b0' : '#ffd7c9', e.head ? 16 : 8, 70)
        setHitMark(true); setTimeout(() => setHitMark(false), 160); play('hit')
      } else if (e.kind === 'ko') {
        // No blood: whoever is out vanishes in a puff.
        fx.burst(e.x, S.rivals[e.id].y + PERSON * 0.55, e.z, '#f4efe6', 60, 150)
        say(e.by === 'player' ? `You knocked out ${e.name}` : e.by === 'storm' ? `The storm got ${e.name}` : `${e.killer} knocked out ${e.name}`)
        play(e.by === 'player' ? 'success' : 'coin')
      } else if (e.kind === 'hurt') { setHurt((h) => h + 1); play('miss'); buzz(50) }
      else if (e.kind === 'life') { say(e.lives === 1 ? '1 life left' : `${e.lives} lives left`); play('lose'); buzz([80, 40, 120]) }
      else if (e.kind === 'landed') { say('You landed. Nobody can hurt you for 5 seconds'); play('open') }
      else if (e.kind === 'heal') { say(`Life +${MEDKIT_HEAL}%`); play('coin') }
      else if (e.kind === 'gun') { say(e.name === 'SMG' ? 'Picked up an SMG' : `Picked up a ${e.name.toLowerCase()}`); play('select') }
      else if (e.kind === 'empty') { say('Out of rounds. Back to the pistol'); play('miss') }
      else if (e.kind === 'impact') { if (Math.hypot(e.x - S.x, e.z - S.z) < 500) fx.burst(e.x, e.y, e.z, '#cdbda6', 4, 38) }
      else if (e.kind === 'door') { if (Math.hypot(e.x - S.x, e.z - S.z) < 260) play(e.open ? 'doorOpen' : 'doorShut') }
      else if (e.kind === 'climb') play('rustle')
      else if (e.kind === 'chest') { say('You opened a chest'); play('chest') }
      else if (e.kind === 'got') { say(`Picked up: ${e.name}`); play('select') }
      else if (e.kind === 'full') { say('Your bag is full. Drop something or find a backpack'); play('error') }
      else if (e.kind === 'using') { say(`Using: ${ITEMS[e.item].name}`); play('rustle') }
      else if (e.kind === 'used') { say(ITEMS[e.item].boost ? `${ITEMS[e.item].name}: you heal slowly for ${ITEMS[e.item].boost} seconds` : `${ITEMS[e.item].name}: life at ${Math.round(S.hp)}%`); play('healed') }
      else if (e.kind === 'stopped') say('Stopped healing')
      else if (e.kind === 'cannot') { say(e.why); play('error') }
      else if (e.kind === 'broke') { say(`Your ${e.gear} broke`); play('broke') }
      else if (e.kind === 'fall') { setHurt((h) => h + 1); play('miss'); buzz(60) }
      else if (e.kind === 'reload') play('reload')
      else if (e.kind === 'loaded') play('loaded')
      else if (e.kind === 'switch') play('select')
      else if (e.kind === 'jump') play('jump')
      else if (e.kind === 'thud') play('thud')
      else if (e.kind === 'winded') say('Out of breath')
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
        const locked = document.pointerLockElement === host
        const edge = !locked && !touchRef.current && mouse.current.over && S.phase === 'play' ? (mouse.current.nx < 0.08 ? 1.6 : mouse.current.nx > 0.92 ? -1.6 : 0) : 0
        // Zoomed in, the same hand movement turns you less.
        const turn = (-smoothDx * MOUSE + pad.current.turn) * look / zoom + (arrowTurn + edge) * dt
        const pitch = (-mouse.current.dy * MOUSE * 0.85 + pad.current.pitch) * look / zoom
        mouse.current.dx = 0; mouse.current.dy = 0; pad.current.turn = 0; pad.current.pitch = 0
        const mx = side + pad.current.mx, mz = fwd + pad.current.mz
        if (Math.hypot(mx, mz) > 0.1) used.current.move = true
        if (Math.abs(turn) > 0.002) used.current.look = true
        const evs = step(S, w, dt, { mx, mz, turn, pitch, fire: mouse.current.fire && !bagRef.current, assist: k.has('q') || k.has('enter'), auto: touchRef.current, pick: k.has('e') || k.has('f'), sprint: k.has('shift') || (touchRef.current && pad.current.mz > 0.94), aim: mouse.current.aim || (touchRef.current && touchAimRef.current), ...taps.current }, Math.random)
        taps.current = {}
        // A footstep for every stride, longer when running and silent when lying down.
        const stride = S.sprinting ? 78 : 58
        if (S.air || S.stance === 'prone') stepped = S.walk
        else if (S.walk - stepped > stride) { stepped = S.walk; if (S.stance === 'stand') play('footstep') }
        evs.forEach(onEvent)
        if (S.phase === 'over' && !finished) {
          finished = true; setBagOpen(false); document.exitPointerLock?.()
          const result: Result = { score: points(S), kills: S.kills, place: place(S), total: S.total, won: S.won }
          setBanner(S.won ? 'Last one standing' : 'Knocked out')
          play(S.won ? 'success' : 'lose'); buzz([120, 60, 220])
          setTimeout(() => onDone(result), 1600)
        }
        since += dt
        if (since > 0.1) {
          since = 0
          const u = used.current
          const tip = S.phase !== 'play' ? '' : !u.move ? (touchRef.current ? 'Left thumb to walk' : 'W A S D to walk') : !u.look ? (touchRef.current ? 'Right thumb to look around' : 'Mouse ← → to look around') : !u.shoot ? (touchRef.current ? 'Face a rival and you shoot by yourself' : 'Click to shoot, hold right click to zoom') : ''
          const Z = S.zone
          const storm = S.inStorm ? 'Get into the circle' : Z.mode === 'wait' ? `Storm in ${Math.ceil(Z.t)} s` : Z.mode === 'move' ? 'Storm closing in' : 'Last circle'
          const next: Hud = { lives: S.lives, hp: Math.max(0, Math.round(S.hp)), left: aliveRivals(S).length, points: points(S), gun: GUNS[S.gun].name, ammo: Math.max(0, S.clip), reserve: S.ammo === Infinity ? -1 : Math.max(0, S.ammo - S.clip), reloading: S.reload > 0, breath: Math.round(S.breath * 20) * 5, stance: S.stance, other: S.gun !== 'pistol' ? GUNS.pistol.name : S.stowed ? GUNS[S.stowed.gun].name : '', prompt: S.prompt, quick: quickItems(S), boost: Math.ceil(S.boost), using: S.using ? ITEMS[S.using.item].name : '',
            gear: [S.vest && `${gearName('vest', S.vest.level)} ${Math.ceil((S.vest.hp / VEST[S.vest.level].hp) * 100)}%`, S.helmet && `${gearName('helmet', S.helmet.level)} ${Math.ceil((S.helmet.hp / HELMET[S.helmet.level].hp) * 100)}%`].filter(Boolean).join(' · '), storm, inStorm: S.phase === 'play' && S.inStorm, hidden: S.phase === 'play' && S.hidden, tip, countdown: Math.max(0, Math.ceil(DROP_TIME - S.dropT)), hint: S.hint ? GUNS[S.hint].name : '' }
          setHud((h) => (Object.keys(next) as (keyof Hud)[]).every((key) => h[key] === next[key]) ? h : next)
          setPhase((p) => (p === S.phase ? p : S.phase))
          // The name of a place shows for about 2 seconds when you walk into it.
          const here = S.phase === 'play' ? placeAt(S.x, S.z)?.name ?? '' : ''
          if (here && here !== lastPlace) { setPlaceName(here); setTimeout(() => setPlaceName((n) => (n === here ? '' : n)), 2000) }
          if (S.phase === 'play') lastPlace = here
          // Names show over rivals in sight, up to 760 away, unless they hide in a bush.
          for (const r of S.rivals) foes[r.id].seen = r.alive && Math.hypot(r.x - S.x, r.z - S.z) < 760 && !rivalHidden(w, r) && clearShot(S.x, S.z, r.x, r.z, w, S.y + STANCES[S.stance].eyes, r.y + CHEST, S.doors)
        }
      }

      // Put everything where the rules say it is.
      const S2 = s.current, py = S2.phase === 'drop' ? dropHeight(S2.dropT) : S2.y, playing = S2.phase !== 'map'
      kick = Math.max(0, kick - dt * 9); bloom = Math.max(0, bloom - dt * 2.5)
      const ease = (rate: number) => 1 - Math.exp(-dt * rate), still = pausedRef.current
      if (!still) {
        ads += ((S2.aiming && S2.phase === 'play' ? 1 : 0) - ads) * ease(14)
        crouch += ((S2.stance === 'crouch' || S2.climb ? 1 : 0) - crouch) * ease(12); prone += ((S2.stance === 'prone' ? 1 : 0) - prone) * ease(9)
        indoors += ((S2.phase === 'play' && (S2.climb || houseAt(w, S2.x, S2.z) >= 0) ? 1 : 0) - indoors) * ease(9); if (indoors < 0.001) indoors = 0
        eyes += ((S2.climb ? 20 : STANCES[S2.stance].eyes) - eyes) * ease(S2.climb ? 18 : 11); climb *= Math.exp(-dt * 7)
        const wantZoom = S2.aiming && S2.phase === 'play' ? HANDLING[S2.gun].zoom : 1
        if (Math.abs(wantZoom - zoom) > 0.001) zoomTo(Math.abs(wantZoom - zoom) < 0.01 ? wantZoom : zoom + (wantZoom - zoom) * ease(14))
      }
      // The sniper looks through your own eyes while you aim.
      // Inside a house the camera moves in to your eyes, because there is no room behind you. The same when you stand with your back to a wall.
      const scoped = S2.gun === 'sniper' && ads > 0.55, tight = Math.max(indoors, S2.phase === 'play' ? THREE.MathUtils.clamp((46 - camDist) / 18, 0, 1) : 0), close = view.current === 'first' || scoped ? 1 : tight * tight * (3 - 2 * tight), first = S2.phase === 'play' && close > 0.6
      const reloading = S2.reload > 0 ? 1 - S2.reload / HANDLING[S2.gun].reload : 0
      me.group.position.set(S2.x, py, S2.z); me.group.rotation.y = S2.yaw
      animatePerson(me, S2.walk, Math.hypot(S2.vx, S2.vz), 208, kick, now / 1000, 0)
      posePerson(me, crouch, prone, py, S2.phase === 'drop' ? 0 : S2.floor, S2.using ? Math.sin(now / 160) * 0.2 + 0.5 : reloading)
      me.group.visible = playing && S2.phase !== 'over' && !first && !(S2.grace > 0 && Math.floor(S2.grace * 12) % 2 === 0)
      viewModel.group.visible = first && !scoped && !S2.climb
      viewModel.gun.position.z = -20 + kick * 3; viewModel.gun.rotation.x = kick * 0.08 - Math.sin(reloading * Math.PI) * 0.6; viewModel.flash.visible = kick > 0.65
      viewModel.group.position.set(-5 * ads, 3 * ads - (S2.using ? 5 : 0), 0)
      chute.visible = S2.phase === 'drop'; chute.position.set(S2.x, py + 150, S2.z); chute.rotation.y = S2.yaw
      S2.rivals.forEach((r, i) => {
        const f = foes[i], on = r.alive && playing
        f.p.group.visible = on; f.tag.group.visible = on && f.seen
        if (!on) return
        f.kick = Math.max(0, f.kick - dt * 9)
        f.p.group.position.set(r.x, r.y, r.z); f.p.group.rotation.y = r.yaw
        animatePerson(f.p, r.walk, Math.hypot(r.vx, r.vz), 120, f.kick, now / 1000, r.id)
        f.tag.group.position.set(r.x, r.y + PERSON + 26, r.z); f.tag.group.quaternion.copy(camera.quaternion); f.tag.set(r.hp)
      })
      loot.sync(playing ? S2.pickups : [], lookOf, now / 1000, S2.x, S2.z)
      doors.update(S2.doors, S2.x, S2.z); chests.update(S2.chests, still ? 0 : dt, S2.x, S2.z)
      lamp.position.set(S2.x, S2.floor + 78, S2.z); lamp.intensity = indoors * 9
      bullets.sync(S2.bullets)
      storm.update(S2.zone.x, S2.zone.z, S2.zone.r, playing, dt)
      island.hideIn(S2.phase === 'play' && inBush(w, S2.x, S2.z) ? w.bushes.findIndex((b) => Math.hypot(b.x - S2.x, b.z - S2.z) < b.r + 4) : -1)
      // Haze starts at 700 and hides everything from 3000, or from 1300 in the storm.
      fog.far += ((S2.inStorm && S2.phase === 'play' ? 1300 : 3000) - fog.far) * Math.min(1, dt * 3)

      // Camera: 112 behind, 25 to the right and 15 above the eyes; closer when something is in the way, and back slowly. V looks through your own eyes.
      const fx2 = -Math.sin(S2.yaw), fz2 = -Math.cos(S2.yaw), rx = Math.cos(S2.yaw), rz = -Math.sin(S2.yaw)
      const near = Math.min(1, py / 160), p = S2.phase === 'drop' ? -0.42 * near : S2.pitch + climb
      const lookAt = (cx: number, cy: number, cz: number) => camera.lookAt(cx + fx2 * Math.cos(p) * 500, cy + Math.sin(p) * 500, cz + fz2 * Math.cos(p) * 500)
      if (S2.phase === 'map') {
        const a = now * 0.00005
        camera.position.set(Math.cos(a) * 1500, 760, Math.sin(a) * 1500); camera.lookAt(0, 0, 0)
      } else {
        const want = S2.phase === 'drop' ? 260 : 112 - 44 * ads, ox = S2.x + rx * 12, oz = S2.z + rz * 12
        const tx = S2.x - fx2 * want + rx * 25, tz = S2.z - fz2 * want + rz * 25
        let dist = want
        if (S2.phase !== 'drop') { const hit = firstHit(ox, oz, tx, tz, w, py + 75, py + 75, S2.doors); if (hit < want) dist = Math.max(20, hit - 18) }
        camDist = dist < camDist ? dist : camDist + (dist - camDist) * Math.min(1, dt * 2.5)
        const k2 = camDist / want, cx = ox + (tx - ox) * k2, cz = oz + (tz - oz) * k2
        // The camera glides after its spot instead of jumping, which smooths out every step and turn.
        const cy = py + eyes + 15 + (S2.phase === 'drop' ? 80 : 0)
        camGoal.set(cx, cy, cz)
        if (camPos.distanceTo(camGoal) > 400) camPos.copy(camGoal)
        else camPos.lerp(camGoal, 1 - Math.exp(-dt * 18))
        eye.set(S2.x + fx2 * 6, py + eyes, S2.z + fz2 * 6)
        camera.position.copy(camPos); if (S2.phase === 'play') camera.position.lerp(eye, close)
        lookAt(camera.position.x, camera.position.y - (S2.phase === 'drop' ? 120 : 0), camera.position.z)
      }
      st.followSun(S2.x, 0, S2.z)
      sun.target.position.set(0, 0, 0); sun.position.copy(SUN).multiplyScalar(2500)
      island.update(pausedRef.current ? 0 : dt, S2.x, S2.z)
      fx.update(pausedRef.current ? 0 : dt, 0)
      if (glowOn) composer.render(dt); else renderer.render(scene, camera)

      // The crosshair opens a little with every shot and turns coral on a rival. The label floats over the nearest thing to pick up.
      if (cross.current) { cross.current.style.setProperty('--gap', `${(5 + bloom * 9) * (1 - ads * 0.5) + (S2.air ? 8 : 0) + (S2.sprinting ? 6 : 0)}px`); cross.current.style.color = S2.aim !== NOBODY ? '#ff8d7f' : '#ffffff' }
      if (useBar.current && S2.using) useBar.current.style.width = `${(1 - S2.using.left / ITEMS[S2.using.item].time) * 100}%`
      if (label.current) {
        const it = S2.phase === 'play' ? S2.label : null
        if (!it) label.current.style.opacity = '0'
        else {
          const v = new THREE.Vector3(it.x, (it.y ?? 0) + (lookOf(it).plain ? 30 : 62), it.z).project(camera), el = host
          const swap = S2.hint && it.kind === 'gun' && it.gun === S2.hint ? (touchRef.current ? ' · tap Swap' : ' · E to swap') : ''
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
      if (['w', 'a', 's', 'd', ' ', 'enter', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'e', 'f', 'q', 'shift'].includes(kk)) { if (down) keys.current.add(kk); else keys.current.delete(kk); if (down && !e.repeat && kk === ' ') tap({ jump: true }); if (down && !e.repeat && (kk === 'f' || kk === 'e')) tap({ use: true }); e.preventDefault(); return }
      if (kk === 'tab' && down && !pausedRef.current && s.current.phase === 'play') { if (!e.repeat) showBag(!bagRef.current); e.preventDefault(); return }
      // Leave browser shortcuts such as Ctrl R and Ctrl C alone.
      if (!down || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      if (kk === 'r') tap({ reload: true })
      else if (kk === 'c') tap({ stance: 'crouch' })
      else if (kk === 'z') tap({ stance: 'prone' })
      else if (e.code === 'Digit1') tap({ slot: 1 })
      else if (e.code === 'Digit2') tap({ slot: 2 })
      else if (ITEM_KEYS[e.code]) tap({ heal: ITEM_KEYS[e.code] })
      else if (kk === 'escape' && bagRef.current) showBag(false)
      else if (kk === 'm') toggleMap()
      else if (kk === 'v') view.current = view.current === 'third' ? 'first' : 'third'
      else if (kk === 'p' || kk === 'escape') setPaused((v) => (kk === 'escape' ? true : !v))
    }
    const kd = key(true), ku = key(false)
    const hide = () => { if (document.hidden) { setPaused(true); keys.current.clear() } }
    const blur = () => { if (['play', 'drop'].includes(s.current.phase) && !finished) { setPaused(true); keys.current.clear() } }
    const lock = () => { if (!document.pointerLockElement && !bagRef.current && ['play', 'drop'].includes(s.current.phase) && !finished && !touchRef.current) setPaused(true) }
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

  // While one mouse button is held, the browser reports the other one as a move, so read both every time.
  const buttons = (e: React.PointerEvent) => { mouse.current.fire = (e.buttons & 1) > 0; mouse.current.aim = (e.buttons & 2) > 0 }
  const resume = () => { setPaused(false); if (!touch && s.current.phase !== 'map') lockMouse(mount.current) }
  const pct = Math.max(0, Math.min(100, hud.hp))
  return (
    <div className="mx-auto flex h-full w-full max-w-[75rem] flex-col gap-3">
      <div className="relative h-[min(34rem,72svh)] w-full shrink-0 overflow-hidden rounded-2xl border border-line bg-[#120c20]" style={{ fontFamily: 'Figtree, system-ui, sans-serif' }}>
        <div ref={mount} className="absolute inset-0 touch-none select-none"
          onPointerDown={(e) => {
            if (s.current.phase === 'map') return
            if (e.pointerType !== 'mouse') { if (phase === 'play' && !paused) onTouchDown(e); return }
            if (e.button !== 0 && e.button !== 2) return
            if (document.pointerLockElement !== e.currentTarget) lockMouse(e.currentTarget)
            buttons(e)
          }}
          onPointerUp={(e) => { if (e.pointerType === 'mouse') buttons(e); else onTouchUp(e) }}
          onPointerCancel={(e) => { if (e.pointerType !== 'mouse') onTouchUp(e) }}
          onPointerMove={(e) => {
            if (e.pointerType !== 'mouse') { onTouchMove(e); return }
            const b = e.currentTarget.getBoundingClientRect()
            mouse.current.over = true; mouse.current.nx = (e.clientX - b.left) / b.width
            if (s.current.phase !== 'play' && s.current.phase !== 'drop') return
            buttons(e)
            mouse.current.dx += e.movementX; mouse.current.dy += e.movementY
          }}
          onPointerLeave={() => { mouse.current.over = false }}
          onContextMenu={(e) => e.preventDefault()}
          role="img" aria-label="Last One Standing 3D view. W A S D to walk, Shift to run, Space to jump, the mouse to look, click to shoot, Q to aim and shoot." />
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
            {hud.prompt && !hud.using && <p className="absolute top-[60%] left-1/2 -translate-x-1/2 rounded-full bg-[#120c20]/60 px-3.5 py-1 text-[0.85rem] whitespace-nowrap">{touch ? '' : <b className="mr-1.5 text-[#f3d27a]">{PROMPTS[hud.prompt][0]}</b>}{PROMPTS[hud.prompt][1]}</p>}
            {hud.using && <div className="absolute top-[60%] left-1/2 w-44 -translate-x-1/2 text-center text-[0.85rem]" role="status">{hud.using}<div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#120c20]/60"><div ref={useBar} className="h-full bg-[#9fffb5]" style={{ width: 0 }} /></div></div>}
            <div className="absolute bottom-4 left-3 hidden max-w-[30%] gap-0.5 text-[0.78rem] md:grid">{hud.gear && <p>{hud.gear}</p>}{hud.boost > 0 && <p className="text-[#9fffb5]">Energy {hud.boost} s</p>}{hud.quick && <p className="whitespace-pre-wrap">{hud.quick}</p>}</div>
            {hud.tip && !hud.prompt && !hud.using && <p className="absolute bottom-24 left-1/2 -translate-x-1/2 rounded-full bg-[#120c20]/60 px-4 py-1.5 text-center text-[0.9rem]" role="status">{hud.tip}</p>}
            {phase === 'drop' && <p className="absolute bottom-24 left-1/2 -translate-x-1/2 rounded-full bg-[#120c20]/60 px-4 py-1.5 text-[1rem]" role="status">Parachuting in… {hud.countdown}</p>}
            {/* Bottom middle: the gun and rounds, the storm, and the life bar. */}
            <div className="absolute bottom-4 left-1/2 w-[min(300px,70%)] -translate-x-1/2">
              <div className="mb-1 flex justify-between gap-3 text-[0.85rem]"><span>{hud.gun} {hud.reloading ? 'reloading…' : `${hud.ammo} / ${hud.reserve < 0 ? '∞' : hud.reserve}`}</span><span className={hud.inStorm ? 'text-[#d9c8ff]' : ''}>{hud.storm}</span></div>
              <div className="h-2.5 overflow-hidden rounded-full bg-[#120c20]/55"><div className="h-full rounded-full transition-[width]" style={{ width: `${pct}%`, background: pct < 35 ? '#d9605a' : '#6fa56b' }} /></div>
              {/* Breath for running, shown while it is not full. */}
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-[#120c20]/55 transition-opacity" style={{ opacity: hud.breath < 100 ? 1 : 0 }} role="img" aria-label={`Breath ${hud.breath}%`}><div className="h-full rounded-full bg-[#f3d27a] transition-[width]" style={{ width: `${hud.breath}%` }} /></div>
              <div className="mt-1 flex justify-between gap-3 text-[0.78rem] opacity-90"><span>{hud.other && `${touch ? '' : hud.gun === GUNS.pistol.name ? '1 · ' : '2 · '}${hud.other}`}</span><span>{hud.stance === 'crouch' ? 'Crouching' : hud.stance === 'prone' ? 'Lying down' : ''}</span></div>
            </div>
            {banner && <div className="absolute inset-0 grid place-items-center bg-[#120c20]/35"><p className="text-[2.4rem]" style={HEADING}>{banner}</p></div>}
          </div>
        )}

        {touch && stick && <div className="pointer-events-none absolute size-[88px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/50 bg-white/10" style={{ left: stick.x, top: stick.y }} aria-hidden><span className="absolute top-1/2 left-1/2 size-9 rounded-full bg-white/70" style={{ transform: `translate(calc(-50% + ${stick.kx}px), calc(-50% + ${stick.ky}px))` }} /></div>}
        {touch && phase === 'play' && !paused && !bagOpen && (
          <div className="absolute right-3 bottom-24 z-10 grid grid-cols-2 gap-2 [direction:rtl] landscape:bottom-3 landscape:grid-cols-4 landscape:[direction:ltr]">
            {([
              ...(hud.hint ? [['Swap', () => { keys.current.add('e'); setTimeout(() => keys.current.delete('e'), 160) }]] : hud.prompt && hud.prompt !== 'window' ? [['Use', () => tap({ use: true })]] : []),
              ...(hud.other ? [['Gun', () => tap({ slot: hud.gun === GUNS.pistol.name ? 1 : 2 })]] : []),
              ['Bag', () => showBag(true)], ['Load', () => tap({ reload: true })], ['Low', () => tap({ stance: 'crouch' }), hud.stance === 'crouch'], ['Zoom', () => setTouchAim((v) => !v), touchAim], [hud.prompt === 'window' ? 'Climb' : 'Jump', () => tap({ jump: true })],
            ] as [string, () => void, boolean?][]).map(([name, act, on]) => (
              // The bag opens when the finger lifts, so the same tap does not press something inside it.
              <button key={name} type="button" aria-pressed={on} className={`size-12 touch-manipulation rounded-full border border-white/50 text-[0.78rem] text-white ${on ? 'bg-white/40' : 'bg-[#120c20]/50'}`} onPointerDown={(e) => { e.stopPropagation(); if (name !== 'Bag') act() }} onClick={name === 'Bag' ? act : undefined}>{name}</button>
            ))}
          </div>
        )}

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
        {bagOpen && phase === 'play' && <RoyaleBag s={s.current} touch={touch} onUse={(heal: ItemId) => tap({ heal })} onDrop={(drop: ItemId) => tap({ drop })} onSlot={(slot) => tap({ slot })} onClose={() => showBag(false)} />}
        {failed && <div className="absolute inset-0 grid place-items-center p-6 text-center text-white"><p className="max-w-[40ch]"><span className="block text-[1.1rem] font-semibold">3D could not start</span>Your browser did not allow 3D graphics (WebGL). Try another browser, or turn on hardware acceleration in your browser settings.</p></div>}
        {paused && <div className="absolute inset-0 z-30 grid place-items-center bg-[#120c20]/55"><div className="grid gap-3 rounded-2xl bg-[#fdf7f0] px-8 py-6 text-center text-[#2e2038]"><p className="text-[1.4rem]" style={HEADING}>Paused</p><button type="button" className="btn btn-fill btn-glow" onClick={resume} autoFocus>Back to the island</button></div></div>}
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 text-[0.85rem]">
        <p>{touch ? 'Left thumb walks · right thumb looks · face a rival to shoot · tap the map to open it' : 'W A S D walk · Shift run · Space jump · C crouch · Z lie down · click shoots · right click zooms · Q aims and shoots · R reload · 1 2 guns · F use or swap · Tab bag · 4 to 8 heal · M map · V view · Esc pause'}</p>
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
