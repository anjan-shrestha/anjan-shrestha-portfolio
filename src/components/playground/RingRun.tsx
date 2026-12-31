import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { finalScore, newRun, step, TRACK_HALF, type Item } from '../../lib/run'
import { play } from '../../lib/sound'
import { EndScreen, Intro, Stat, useScores, typing, buzz, GameButtons, newPad, takeSpecial, TouchControls, useTouch } from './Shell'
import { createBursts, startStage } from './stage'

const SEG = 2.5, SEGS = 64, TOWER = 6, TOWERS = 22
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }

type Hud = { score: number; lives: number; rings: number; kmh: number }

function Round({ onDone }: { onDone: (r: { score: number; rings: number; dist: number }) => void }) {
  const mount = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)
  const [hud, setHud] = useState<Hud>({ score: 0, lives: 3, rings: 0, kmh: 58 })
  const [paused, setPaused] = useState(false)
  const [hurt, setHurt] = useState(false)
  const pausedRef = useRef(false)
  const g = useRef({ state: newRun(), keys: { left: false, right: false }, jump: false })
  const pad = useRef(newPad())
  const touch = useTouch()
  useEffect(() => { pausedRef.current = paused }, [paused])

  useEffect(() => {
    const st = startStage(mount.current!, { fov: 68, far: 220, fog: [40, 150], top: '#0b1a4a', horizon: '#3b6fd8', sun: [0.4, 0.5, -0.7], shadow: 1024, exposure: 1.05 })
    if (!st) { setFailed(true); return }
    const { scene, camera, renderer } = st
    const tileA = new THREE.MeshStandardMaterial({ color: '#2b4aa8', roughness: 0.55, metalness: 0.25 })
    const tileB = new THREE.MeshStandardMaterial({ color: '#223c8c', roughness: 0.55, metalness: 0.25 })
    const tileGeo = new THREE.BoxGeometry(TRACK_HALF * 2, 0.4, SEG)
    const tiles = Array.from({ length: SEGS }, () => { const m = new THREE.Mesh(tileGeo, tileA); m.receiveShadow = true; scene.add(m); return m })

    // Rails along both edges, with a glowing line on top.
    const rail = new THREE.MeshStandardMaterial({ color: '#c9d4ea', metalness: 0.9, roughness: 0.25 })
    const glowLine = new THREE.MeshBasicMaterial({ color: '#6fd8ff', fog: false })
    for (const sx of [-1, 1]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, SEG * SEGS), rail); r.position.set(sx * (TRACK_HALF + 0.12), 0.1, -SEG * SEGS / 2 + 12); scene.add(r)
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, SEG * SEGS), glowLine); l.position.set(sx * (TRACK_HALF + 0.12), 0.3, -SEG * SEGS / 2 + 12); scene.add(l)
    }

    // Blue towers on both sides sweep past to give a feeling of speed.
    const towerGeo = new THREE.BoxGeometry(1, 1, 1)
    const towerMat = new THREE.MeshStandardMaterial({ color: '#1b3a9c', roughness: 0.7, metalness: 0.2, emissive: '#0a1d66', emissiveIntensity: 0.6 })
    const towers = Array.from({ length: TOWERS * 2 }, () => { const m = new THREE.Mesh(towerGeo, towerMat); scene.add(m); return m })

    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 20), new THREE.MeshStandardMaterial({ color: '#e8eefc', metalness: 0.95, roughness: 0.14 }))
    ball.castShadow = true
    scene.add(ball)
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.553, 0.05, 8, 40), new THREE.MeshBasicMaterial({ color: '#6fd8ff' }))
    ball.add(stripe)

    const ringGeo = new THREE.TorusGeometry(1.15, 0.11, 14, 40)
    const ringMat = new THREE.MeshStandardMaterial({ color: '#bfeaff', emissive: '#4cc9ff', emissiveIntensity: 1.6, roughness: 0.3 })
    const blockGeo = new THREE.BoxGeometry(1, 1.5, 1.4)
    const blockMat = new THREE.MeshStandardMaterial({ color: '#ff4fa3', emissive: '#c01870', emissiveIntensity: 0.9, roughness: 0.4 })
    const gapGlow = new THREE.MeshBasicMaterial({ color: '#05102e' })
    const rings: THREE.Mesh[] = [], blocks: THREE.Mesh[] = [], voids: THREE.Mesh[] = []
    const pool = (list: THREE.Mesh[], n: number, make: () => THREE.Mesh) => { while (list.length < n) { const o = make(); scene.add(o); list.push(o) } list.forEach((o, i) => { o.visible = i < n }) }
    const fx = createBursts(THREE, scene, 300, 0.14)

    let raf = 0, last = performance.now(), since = 0, finished = false, clock = 0
    const frame = (now: number) => {
      st.adapt(now - last)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const k = g.current.keys
      if (!pausedRef.current && !finished) {
        const pd = pad.current
        const dx = Math.max(-1, Math.min(1, (k.right ? 1 : 0) - (k.left ? 1 : 0) + pd.x))
        const { state, events } = step(g.current.state, dt, Math.random, { dx, jump: g.current.jump || takeSpecial(pd) })
        g.current.jump = false
        g.current.state = state
        for (const e of events.fx) fx.burst(e.x, e.y, e.z, e.kind === 'ring' ? '#6fd8ff' : '#ff4fa3', e.kind === 'ring' ? 36 : 60, e.kind === 'ring' ? 7 : 10)
        if (events.jump) play('tap')
        if (events.ring) play('coin')
        if (events.hit) { play('miss'); buzz(80); setHurt(true); setTimeout(() => setHurt(false), 350) }
        since += dt
        if (since > 0.1 || events.hit || events.ring) { since = 0; setHud({ score: finalScore(state), lives: state.lives, rings: state.rings, kmh: Math.round(state.speed * 3.6) }) }
        if (state.over) { finished = true; play('lose'); buzz([120, 60, 220]); setTimeout(() => onDone({ score: finalScore(state), rings: state.rings, dist: Math.round(state.dist) }), 900) }
      }
      const s = g.current.state
      clock += dt

      // Track tiles are laid out from the distance travelled, and the ones over a gap are taken away.
      const gaps = s.items.filter((i): i is Extract<Item, { kind: 'gap' }> => i.kind === 'gap')
      const shift = s.dist % SEG, base = Math.floor(s.dist / SEG)
      tiles.forEach((m, i) => {
        const z = 12 - i * SEG + shift
        m.position.set(0, -0.2, z)
        m.material = (i + base) % 2 ? tileA : tileB
        m.visible = !gaps.some((gp) => Math.abs(z - gp.z) < gp.len / 2 + 0.1)
      })
      const tShift = s.dist % TOWER, tBase = Math.floor(s.dist / TOWER)
      towers.forEach((m, n) => {
        const side = n % 2 ? 1 : -1, i = Math.floor(n / 2), id = tBase + i
        const h = 5 + hash(id * 2 + (side > 0 ? 1 : 0)) * 22, w = 3 + hash(id + 9) * 3
        m.scale.set(w, h, w); m.position.set(side * (TRACK_HALF + 5 + hash(id + 4) * 6), h / 2 - 3, 10 - i * TOWER + tShift)
      })

      pool(rings, s.items.filter((i) => i.kind === 'ring').length, () => new THREE.Mesh(ringGeo, ringMat))
      pool(blocks, s.items.filter((i) => i.kind === 'block').length, () => { const m = new THREE.Mesh(blockGeo, blockMat); m.castShadow = true; return m })
      pool(voids, gaps.length, () => new THREE.Mesh(new THREE.PlaneGeometry(1, 1), gapGlow))
      let r = 0, b = 0, v = 0
      for (const it of s.items) {
        if (it.kind === 'ring') { const m = rings[r++]; m.position.set(it.x, 1.3 + Math.sin(clock * 3 + it.z) * 0.1, it.z); m.rotation.z = clock * 1.5 }
        else if (it.kind === 'block') { const m = blocks[b++]; m.scale.set(it.w, 1, 1); m.position.set(it.x, 0.75, it.z) }
        else { const m = voids[v++]; m.rotation.x = -Math.PI / 2; m.scale.set(TRACK_HALF * 2, it.len, 1); m.position.set(0, -2.6, it.z) }
      }

      ball.position.set(s.x, 0.55 + s.y, 0)
      ball.rotation.x -= s.speed * dt / 0.55
      ball.visible = !(s.hurt > 0 && Math.floor(s.hurt * 12) % 2 === 0) && !s.over

      const sh = s.shake * 0.4
      camera.position.set(s.x * 0.6 + (Math.random() - 0.5) * sh, 3.3 + s.y * 0.35 + (Math.random() - 0.5) * sh, 8.2)
      camera.lookAt(s.x * 0.8, 1.1, -14)
      st.followSun(s.x, 0, -8)
      fx.update(pausedRef.current ? 0 : dt, pausedRef.current ? 0 : s.speed * dt)
      renderer.render(scene, camera)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    const key = (down: boolean) => (e: KeyboardEvent) => {
      if (typing(e)) return
      const kk = e.key === ' ' ? ' ' : e.key.toLowerCase()
      if (kk === ' ' || kk === 'arrowup' || kk === 'w') { if (down && !e.repeat) g.current.jump = true; e.preventDefault(); return }
      if (kk === 'arrowleft' || kk === 'a') { g.current.keys.left = down; e.preventDefault() }
      else if (kk === 'arrowright' || kk === 'd') { g.current.keys.right = down; e.preventDefault() }
      else if (down && kk === 'p' && !e.repeat) setPaused((p) => !p)
    }
    const kd = key(true), ku = key(false)
    const hide = () => { if (document.hidden) setPaused(true) }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); document.addEventListener('visibilitychange', hide)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); document.removeEventListener('visibilitychange', hide); st.dispose() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="mx-auto flex h-full w-full max-w-[1000px] flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Stat label="Score" value={hud.score} tone="accent" /><Stat label="Rings" value={hud.rings} /><Stat label="Speed" value={hud.kmh} />
        <Stat label="Lives" value={<span aria-label={`${hud.lives} lives`}>{'♥'.repeat(Math.max(0, hud.lives)) || '–'}</span>} />
        <GameButtons paused={paused} onPause={() => setPaused((p) => !p)} />
      </div>
      <div className="relative min-h-[260px] flex-1 overflow-hidden rounded-2xl border border-line bg-black">
        <div ref={mount} className="absolute inset-0 touch-none" onPointerDown={(e) => { if (e.pointerType === 'mouse') g.current.jump = true }}
          role="img" aria-label="Ring Run 3D view. Use the left and right arrow keys or A and D to steer, and Space to jump." />
        {touch && !failed && <TouchControls pad={pad} axes="x" special={{ label: 'JUMP', ready: true }} />}
        {hurt && <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_120px_30px_rgba(255,40,100,0.5)]" aria-hidden />}
        {failed && <div className="absolute inset-0 grid place-items-center p-6 text-center"><p className="max-w-[40ch]"><span className="block text-[1.1rem] font-semibold text-ink">3D could not start</span>Your browser did not allow 3D graphics (WebGL). Try another browser, or turn on hardware acceleration in your browser settings.</p></div>}
        {paused && <div className="absolute inset-0 z-20 grid place-items-center bg-black/60"><button type="button" className="btn btn-fill btn-glow" onClick={() => setPaused(false)} autoFocus>Resume</button></div>}
      </div>
      <p className="text-center text-[0.85rem]">{touch ? 'Drag the stick to steer · tap JUMP to leap the gaps · steer round pink blocks and roll through the rings' : '← → or A D to steer · Space, ↑ or click to jump · P pause · steer round pink blocks, jump the gaps, roll through the rings'}</p>
    </div>
  )
}

export function RingRun() {
  const { board, best, submit } = useScores('run')
  const [playing, setPlaying] = useState(false)
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<{ score: number; rings: number; dist: number; isBest: boolean } | null>(null)

  if (result) return <EndScreen title="Run over" score={result.score} isBest={result.isBest} board={board} onAgain={() => { setResult(null); setRun(run + 1); setPlaying(true) }} onMenu={() => { setResult(null); setPlaying(false) }}
    details={[['Distance', `${result.dist} m`], ['Rings', result.rings]]} />
  if (playing) return <Round key={run} onDone={(r) => { setPlaying(false); setResult({ ...r, isBest: submit(r.score) }) }} />
  return (
    <Intro title="Ring Run" lines={['Roll a chrome ball down an endless blue rail track in 3D.', 'Steer with the arrow keys or A and D, or the thumb stick on a phone.', 'Jump with Space (or the JUMP button) to clear gaps, and steer round the pink blocks.', 'Roll through glowing rings for 50 points each. You have three lives and the track keeps getting faster.']}>
      <div><button type="button" className="btn btn-fill btn-glow !min-h-12 !px-8" onClick={() => { play('select'); setPlaying(true) }} autoFocus>Start rolling</button></div>
      <p className="text-[0.95rem]">Personal best: <span className="font-mono text-ink">{best}</span></p>
    </Intro>
  )
}
