import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { finalScore, HALF, newCanyon, ROLL_TIME, step, Y_HIGH, Y_LOW } from '../../lib/canyon'
import { play } from '../../lib/sound'
import { EndScreen, Intro, Stat, useScores, typing, buzz, GameButtons, newPad, takeSpecial, TouchControls, useAutoFire, useTouch } from './Shell'
import { createBursts, ridge, startStage } from './stage'

const L = 200
const smooth = (t: number) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c) }

/** The valley floor is gentle; the walls on both sides climb into mountains. */
function terrainHeight(x: number, z: number) {
  const r = ridge(x, z, L)
  return -1 + (r - 0.5) * 1.4 + smooth((Math.abs(x) - (HALF + 2)) / 20) * (10 + r * 28)
}

function makeTerrain() {
  const g = new THREE.PlaneGeometry(170, L, 96, 120)
  g.rotateX(-Math.PI / 2)
  const p = g.attributes.position, colors = new Float32Array(p.count * 3)
  const grass = new THREE.Color('#4f6b38'), dirt = new THREE.Color('#7b6a4d'), rock = new THREE.Color('#6b665f'), snow = new THREE.Color('#f1f4f8'), c = new THREE.Color()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = terrainHeight(x, z)
    p.setY(i, h)
    const n = ridge(x * 3.1, z * 2.3, L)
    c.copy(grass).lerp(dirt, smooth((n - 0.35) * 2)).lerp(rock, smooth((h - 2) / 7)).lerp(snow, smooth((h - 21) / 6))
    colors.set([c.r, c.g, c.b], i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}

/** A lumpy ball that becomes a rock or a mountain when stretched. Snow sits on the upper part. */
function makeLump(detail: number, bumps: number, snowLine: number) {
  const g = new THREE.IcosahedronGeometry(1, detail)
  const p = g.attributes.position, colors = new Float32Array(p.count * 3), v = new THREE.Vector3(), c = new THREE.Color()
  const base = new THREE.Color('#6e675e'), high = new THREE.Color('#8d867c'), snow = new THREE.Color('#f3f6fa')
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize()
    const n = Math.sin(v.x * 5 + 1) * Math.sin(v.y * 4 + 2) * Math.sin(v.z * 6 + 3) + Math.sin(v.x * 13) * Math.sin(v.z * 11) * 0.4
    v.multiplyScalar(1 + n * bumps); p.setXYZ(i, v.x, v.y, v.z)
    c.copy(base).lerp(high, smooth(v.y + 0.3)).lerp(snow, smooth((v.y - snowLine) / 0.25))
    colors.set([c.r, c.g, c.b], i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}

function makePlane() {
  const g = new THREE.Group()
  const body = new THREE.MeshStandardMaterial({ color: '#e4e8ee', metalness: 0.85, roughness: 0.28 })
  const accent = new THREE.MeshStandardMaterial({ color: '#7c5cff', metalness: 0.6, roughness: 0.35 })
  const glass = new THREE.MeshPhysicalMaterial({ color: '#8fd3ff', metalness: 0.2, roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.8 })
  const part = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m }
  const fus = part(new THREE.CapsuleGeometry(0.34, 2.5, 8, 20), body); fus.rotation.x = Math.PI / 2
  const wl = part(new THREE.BoxGeometry(2.5, 0.07, 1.15), body, -1.35, 0, 0.35); wl.rotation.y = 0.38
  const wr = part(new THREE.BoxGeometry(2.5, 0.07, 1.15), body, 1.35, 0, 0.35); wr.rotation.y = -0.38
  const tl = part(new THREE.BoxGeometry(0.5, 0.075, 0.5), accent, -2.45, 0, 0.9); tl.rotation.y = 0.38
  const tr = part(new THREE.BoxGeometry(0.5, 0.075, 0.5), accent, 2.45, 0, 0.9); tr.rotation.y = -0.38
  part(new THREE.BoxGeometry(1.7, 0.05, 0.55), body, 0, 0.03, 1.45)
  part(new THREE.BoxGeometry(0.06, 0.8, 0.7), accent, 0, 0.42, 1.4)
  const cock = part(new THREE.SphereGeometry(0.3, 20, 14), glass, 0, 0.25, -0.55); cock.scale.set(1, 0.8, 1.9)
  const glow = new THREE.MeshBasicMaterial({ color: '#ff9a3c', fog: false })
  const flame = part(new THREE.ConeGeometry(0.22, 1, 14), glow, 0, 0, 2.2); flame.rotation.x = Math.PI / 2
  return { group: g, flame }
}

function makeDrop() {
  const pts = [[0, -0.62], [0.3, -0.5], [0.48, -0.15], [0.4, 0.22], [0.2, 0.58], [0, 0.98]].map(([x, y]) => new THREE.Vector2(x, y))
  return new THREE.Mesh(new THREE.LatheGeometry(pts, 20), new THREE.MeshPhysicalMaterial({ color: '#59cfff', roughness: 0.04, metalness: 0, clearcoat: 1, emissive: '#1a86b8', emissiveIntensity: 0.5, transparent: true, opacity: 0.85 }))
}

type Hud = { score: number; lives: number; drops: number; gates: number; kmh: number; roll: boolean }

function Round({ onDone }: { onDone: (r: { score: number; gates: number; rocks: number; drops: number }) => void }) {
  const mount = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)
  const [hud, setHud] = useState<Hud>({ score: 0, lives: 3, drops: 0, gates: 0, kmh: 150, roll: true })
  const [paused, setPaused] = useState(false)
  const [hurt, setHurt] = useState(false)
  const pausedRef = useRef(false)
  const g = useRef({ state: newCanyon(), keys: { left: false, right: false, up: false, down: false }, fire: false, roll: false })
  const pad = useRef(newPad())
  const { auto, autoRef, setAuto } = useAutoFire()
  const touch = useTouch()
  useEffect(() => { pausedRef.current = paused }, [paused])

  useEffect(() => {
    const st = startStage(mount.current!, { fov: 64, far: 300, fog: [60, 250], top: '#3d72b4', horizon: '#f0c79c', sun: [-0.5, 0.45, -0.6], shadow: 1024, exposure: 0.95 })
    if (!st) { setFailed(true); return }
    const { scene, camera, renderer } = st
    const terrainGeo = makeTerrain()
    const ground = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 })
    const chunks = [0, 1, 2].map(() => { const m = new THREE.Mesh(terrainGeo, ground); m.receiveShadow = true; scene.add(m); return m })

    const mountain = makeLump(4, 0.06, 0.45), rockGeo = makeLump(2, 0.18, 2)
    const mountainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })
    const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true })
    const walls: THREE.Mesh[] = []
    const rocks: THREE.Mesh[] = []
    const drops: THREE.Mesh[] = []
    const shots: THREE.Mesh[] = []
    const shotGeo = new THREE.BoxGeometry(0.12, 0.12, 1.6), shotMat = new THREE.MeshBasicMaterial({ color: '#ffd27a', fog: false })
    const pool = <T extends THREE.Object3D>(list: T[], n: number, make: () => T) => { while (list.length < n) { const o = make(); scene.add(o); list.push(o) } list.forEach((o, i) => { o.visible = i < n }) }

    const plane = makePlane()
    scene.add(plane.group)
    const fx = createBursts(THREE, scene)
    const wind = new THREE.PointLight('#ffb36b', 0, 14); plane.group.add(wind)
    wind.position.set(0, 0, 2.5)

    let raf = 0, last = performance.now(), since = 0, finished = false, clock = 0
    const frame = (now: number) => {
      st.adapt(now - last)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const k = g.current.keys
      if (!pausedRef.current && !finished) {
        const pd = pad.current, clamp1 = (v: number) => Math.max(-1, Math.min(1, v))
        const input = { dx: clamp1((k.right ? 1 : 0) - (k.left ? 1 : 0) + pd.x), dy: clamp1((k.up ? 1 : 0) - (k.down ? 1 : 0) - pd.y), fire: autoRef.current || g.current.fire || pd.fire, roll: takeSpecial(pd) || g.current.roll }
        g.current.roll = false
        const { state, events } = step(g.current.state, dt, Math.random, input)
        if (events.roll) play('open')
        g.current.state = state
        for (const e of events.fx) fx.burst(e.x, e.y, e.z, e.kind === 'drop' ? '#59cfff' : e.kind === 'hit' ? '#ff5a3c' : '#ffa83c', e.kind === 'hit' ? 70 : 40, e.kind === 'hit' ? 12 : 8)
        if (events.rock) play('hit')
        if (events.drop) play(events.life ? 'success' : 'coin')
        if (events.gate) play('tick')
        if (events.hit) { play('miss'); buzz(80); setHurt(true); setTimeout(() => setHurt(false), 350) }
        since += dt
        if (since > 0.1 || events.hit || events.drop || events.gate) { since = 0; setHud({ score: Math.round(state.score), lives: state.lives, drops: state.drops, gates: state.gates, kmh: Math.round(state.speed * 3.6), roll: state.rollCd === 0 }) }
        if (state.over) { finished = true; play('lose'); buzz([120, 60, 220]); setTimeout(() => onDone({ score: finalScore(state), gates: state.gates, rocks: state.rocksDown, drops: state.drops }), 1000) }
      }
      const s = g.current.state
      clock += dt

      // Place everything from the game state.
      const off = s.dist % L
      chunks.forEach((m, i) => { m.position.set(0, 0, -L / 2 + off - i * L) })
      pool(walls, s.gateList.length * 2, () => { const m = new THREE.Mesh(mountain, mountainMat); m.castShadow = true; m.receiveShadow = true; return m })
      s.gateList.forEach((gt, i) => {
        const l = walls[i * 2], r = walls[i * 2 + 1]
        const lx0 = -HALF - 16, lx1 = gt.gx - gt.gw / 2, rx0 = gt.gx + gt.gw / 2, rx1 = HALF + 16
        l.scale.set((lx1 - lx0) / 2, 17, 16); l.position.set((lx0 + lx1) / 2, 7, gt.z)
        r.scale.set((rx1 - rx0) / 2, 19, 16); r.position.set((rx0 + rx1) / 2, 8, gt.z)
      })
      pool(rocks, s.rocks.length, () => { const m = new THREE.Mesh(rockGeo, rockMat); m.castShadow = true; return m })
      s.rocks.forEach((rk, i) => { rocks[i].position.set(rk.x, rk.y, rk.z); rocks[i].scale.set(rk.r, rk.r * 0.85, rk.r); rocks[i].rotation.set(rk.spin * 0.7, rk.spin, rk.spin * 0.4) })
      pool(drops, s.collect.length, () => { const m = makeDrop(); m.castShadow = true; return m })
      s.collect.forEach((d, i) => { drops[i].position.set(d.x, d.y + Math.sin(clock * 3 + i) * 0.2, d.z); drops[i].rotation.y = clock * 2; drops[i].scale.setScalar(1.35) })
      pool(shots, s.shots.length, () => new THREE.Mesh(shotGeo, shotMat))
      s.shots.forEach((b, i) => shots[i].position.set(b.x, b.y, b.z))

      const roll = Math.max(-0.7, Math.min(0.7, (s.x - s.goalX) * 0.18)), pitch = Math.max(-0.35, Math.min(0.35, (s.goalY - s.y) * 0.08))
      plane.group.position.set(s.x, s.y, 0)
      // A barrel roll spins the jet once around its length.
      const spin = s.roll > 0 ? (1 - s.roll / ROLL_TIME) * Math.PI * 2 : 0
      plane.group.rotation.set(pitch, 0, roll + spin + Math.sin(clock * 1.7) * 0.03)
      plane.group.visible = !(s.hurt > 0 && Math.floor(s.hurt * 12) % 2 === 0) && !s.over
      plane.flame.scale.set(1, 0.7 + Math.random() * 0.8, 1)
      wind.intensity = 6 + Math.random() * 3

      const sh = s.shake * 0.6
      camera.position.set(s.x * 0.65 + (Math.random() - 0.5) * sh, s.y * 0.55 + 3.4 + (Math.random() - 0.5) * sh, 10.5)
      camera.lookAt(s.x * 0.75, s.y * 0.6 + 0.6, -26)
      st.followSun(s.x, 0, -12)
      fx.update(pausedRef.current ? 0 : dt, pausedRef.current ? 0 : s.speed * dt)
      renderer.render(scene, camera)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    const key = (down: boolean) => (e: KeyboardEvent) => {
      if (typing(e)) return
      if (e.key === ' ') { g.current.fire = down; e.preventDefault(); return }
      if (down && !e.repeat && (e.key === 'Shift' || e.key.toLowerCase() === 'r')) { g.current.roll = true; e.preventDefault(); return }
      const kk = e.key.toLowerCase(), keys = g.current.keys
      const map: Record<string, keyof typeof keys> = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down' }
      if (map[kk]) { keys[map[kk]] = down; e.preventDefault() } else if (down && kk === 'p' && !e.repeat) setPaused((p) => !p)
    }
    const kd = key(true), ku = key(false)
    const hide = () => { if (document.hidden) setPaused(true) }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); document.addEventListener('visibilitychange', hide)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); document.removeEventListener('visibilitychange', hide); st.dispose() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // The pointer decides where the plane wants to be: left and right across the canyon, up and down for height.
  const aim = (e: React.PointerEvent) => {
    const b = e.currentTarget.getBoundingClientRect()
    const nx = (e.clientX - b.left) / b.width, ny = (e.clientY - b.top) / b.height
    g.current.state = { ...g.current.state, goalX: (nx - 0.5) * 2 * (HALF - 1), goalY: Y_LOW + (1 - ny) * (Y_HIGH - Y_LOW) }
  }
  return (
    <div className="mx-auto flex h-full w-full max-w-[1000px] flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Stat label="Score" value={hud.score} tone="accent" /><Stat label="Gates" value={hud.gates} /><Stat label="Water" value={hud.drops} /><Stat label="Speed" value={`${hud.kmh}`} />
        <Stat label="Lives" value={<span aria-label={`${hud.lives} lives`}>{'♥'.repeat(Math.max(0, hud.lives)) || '–'}</span>} />
        <Stat label="Roll" value={hud.roll ? 'Ready' : '…'} />
        <GameButtons paused={paused} onPause={() => setPaused((p) => !p)} autoFire={{ on: auto, set: setAuto }} />
      </div>
      <div className="relative min-h-[260px] flex-1 overflow-hidden rounded-2xl border border-line bg-black">
        <div ref={mount} className="absolute inset-0 touch-none" onPointerMove={(e) => { if (e.pointerType === 'mouse' || e.buttons) aim(e) }} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); aim(e); if (e.pointerType === 'mouse') g.current.fire = true }} onPointerUp={(e) => { if (e.pointerType === 'mouse') g.current.fire = false }}
          role="img" aria-label="Canyon Flight 3D view. Move the mouse or drag to steer, or use the arrow keys or WASD. Hold Space or the mouse button to fire, Shift to barrel roll." />
        {touch && !failed && <TouchControls pad={pad} fire special={{ label: 'ROLL', ready: hud.roll }} />}
        {hurt && <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_120px_30px_rgba(255,40,40,0.55)]" aria-hidden />}
        {failed && <div className="absolute inset-0 grid place-items-center p-6 text-center"><p className="max-w-[40ch]"><span className="block text-[1.1rem] font-semibold text-ink">3D could not start</span>Your browser did not allow 3D graphics (WebGL). Try another browser, or turn on hardware acceleration in your browser settings.</p></div>}
        {paused && <div className="absolute inset-0 z-20 grid place-items-center bg-black/60"><button type="button" className="btn btn-fill btn-glow" onClick={() => setPaused(false)} autoFocus>Resume</button></div>}
      </div>
      <p className="text-center text-[0.85rem]">Mouse, drag or arrows / WASD to fly · Space or hold the mouse to fire · Shift barrel roll (dodges damage) · P pause · catch blue drops (5 = extra life)</p>
    </div>
  )
}

export function CanyonFlight() {
  const { board, best, submit } = useScores('canyon')
  const [playing, setPlaying] = useState(false)
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<{ score: number; gates: number; rocks: number; drops: number; isBest: boolean } | null>(null)

  if (result) return <EndScreen title="Flight over" score={result.score} isBest={result.isBest} board={board} onAgain={() => { setResult(null); setRun(run + 1); setPlaying(true) }} onMenu={() => { setResult(null); setPlaying(false) }}
    details={[['Gates passed', result.gates], ['Rocks shot', result.rocks], ['Water caught', result.drops]]} />
  if (playing) return <Round key={run} onDone={(r) => { setPlaying(false); setResult({ ...r, isBest: submit(r.score) }) }} />
  return (
    <Intro title="Canyon Flight" lines={['Fly a jet low through a mountain canyon in real 3D.', 'Steer through the gap in every mountain wall and shoot the rocks: Space, the mouse, the FIRE button or Auto-fire.', 'Shift (or ROLL) does a barrel roll that dodges one crash. It recharges in three seconds.', 'Catch the blue water drops: every fifth one gives an extra life. The canyon gets faster and narrower.']}>
      <div><button type="button" className="btn btn-fill btn-glow !min-h-12 !px-8" onClick={() => { play('select'); setPlaying(true) }} autoFocus>Take off</button></div>
      <p className="text-[0.95rem]">Personal best: <span className="font-mono text-ink">{best}</span></p>
    </Intro>
  )
}
