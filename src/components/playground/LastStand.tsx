import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { alive, ARENA_R, arenaScore, BOTS, newArena, step, type Arena } from '../../lib/arena'
import { play } from '../../lib/sound'
import { EndScreen, Intro, Stat, useScores, typing, buzz, GameButtons, newPad, takeSpecial, TouchControls, useAutoFire, useTouch } from './Shell'
import { startStage } from './stage'

const rand = (a: number, b: number) => a + Math.random() * (b - a)

function groundTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256
  const x = c.getContext('2d')!
  x.fillStyle = '#5a6b3c'; x.fillRect(0, 0, 256, 256)
  const tones = ['#4d5e33', '#667847', '#6f6a45', '#55663a', '#7a7650']
  for (let i = 0; i < 2600; i++) { x.fillStyle = tones[i % tones.length]; x.globalAlpha = 0.35; x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 5, 0, 7); x.fill() }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(22, 22); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return t
}

type Soldier = { root: THREE.Group; rig: THREE.Group; legL: THREE.Group; legR: THREE.Group; flash: THREE.Mesh; fall: number }

function makeSoldier(vest: string, helmet: string, isPlayer: boolean): Soldier {
  const root = new THREE.Group(), rig = new THREE.Group()
  root.add(rig)
  const mat = (color: string, rough = 0.8, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal })
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = rig) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o }
  const pants = mat('#3b3f36'), skin = mat('#c99a76', 0.7)
  const legL = new THREE.Group(), legR = new THREE.Group()
  legL.position.set(-0.17, 0.78, 0); legR.position.set(0.17, 0.78, 0)
  add(new THREE.BoxGeometry(0.24, 0.78, 0.28), pants, 0, -0.39, 0, legL); add(new THREE.BoxGeometry(0.24, 0.78, 0.28), pants, 0, -0.39, 0, legR)
  rig.add(legL, legR)
  add(new THREE.BoxGeometry(0.74, 0.78, 0.42), mat(vest, 0.75), 0, 1.17, 0)
  add(new THREE.SphereGeometry(0.2, 18, 14), skin, 0, 1.78, 0.02)
  add(new THREE.SphereGeometry(0.235, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(helmet, 0.5, 0.2), 0, 1.82, 0.02)
  add(new THREE.BoxGeometry(0.14, 0.62, 0.16), mat(vest, 0.75), -0.45, 1.15, 0.05)
  add(new THREE.BoxGeometry(0.14, 0.14, 0.6), mat(vest, 0.75), 0.4, 1.2, 0.28)
  add(new THREE.BoxGeometry(0.09, 0.11, 1.05), mat('#1d2024', 0.35, 0.9), 0.4, 1.22, 0.62)
  const flash = add(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffd27a', fog: false }), 0.4, 1.22, 1.22)
  flash.castShadow = false; flash.visible = false
  if (isPlayer) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.85, 32), new THREE.MeshBasicMaterial({ color: '#22d3ee', side: THREE.DoubleSide, fog: false }))
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; root.add(ring)
  }
  return { root, rig, legL, legR, flash, fall: 0 }
}

function makeKit() {
  const g = new THREE.Group()
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.6), new THREE.MeshStandardMaterial({ color: '#f1f3f5', roughness: 0.5 })); box.position.y = 0.5; box.castShadow = true
  const red = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.5, emissive: '#e11d48', emissiveIntensity: 0.4 })
  const a = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.62), red), b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.62), red)
  a.position.y = b.position.y = 0.5
  g.add(box, a, b)
  return g
}

const vests = ['#6b7a45', '#8a7a55', '#5e6670', '#7a4a45', '#4f6a63', '#7d6d3f'], helmets = ['#3d4533', '#4a4f55', '#5a4c3a']

type Hud = { alive: number; kills: number; hp: number; time: number; zone: number; dash: boolean }

function Round({ onDone }: { onDone: (s: Arena) => void }) {
  const mount = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)
  const [hud, setHud] = useState<Hud>({ alive: BOTS + 1, kills: 0, hp: 100, time: 0, zone: 56, dash: true })
  const [map, setMap] = useState<Arena | null>(null)
  const [paused, setPaused] = useState(false)
  const [hurt, setHurt] = useState(false)
  const [outside, setOutside] = useState(false)
  const pausedRef = useRef(false)
  const g = useRef({ state: newArena(), keys: { left: false, right: false, up: false, down: false }, joy: { x: 0, y: 0 }, origin: null as null | { x: number; y: number }, fire: false, dash: false })
  const pad = useRef(newPad())
  const { auto, autoRef, setAuto } = useAutoFire()
  const touch = useTouch()
  useEffect(() => { pausedRef.current = paused }, [paused])

  useEffect(() => {
    const st = startStage(mount.current!, { fov: 48, far: 320, fog: [70, 230], top: '#4a78b8', horizon: '#e9c9a4', sun: [-0.45, 0.55, -0.5], shadow: 2048, exposure: 0.95 })
    if (!st) { setFailed(true); return }
    const { scene, camera, renderer } = st

    const ground = new THREE.Mesh(new THREE.CircleGeometry(ARENA_R + 40, 72), new THREE.MeshStandardMaterial({ map: groundTexture(), roughness: 1 }))
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground)
    const wall = new THREE.Mesh(new THREE.TorusGeometry(ARENA_R, 0.25, 8, 120), new THREE.MeshStandardMaterial({ color: '#8a8f98', roughness: 0.6, metalness: 0.4 }))
    wall.rotation.x = Math.PI / 2; wall.position.y = 0.25; scene.add(wall)

    // Trees and boulders ring the arena. They are scenery only; nothing blocks movement or bullets.
    const N = 70
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.35, 2.2, 8), new THREE.MeshStandardMaterial({ color: '#5b4330', roughness: 1 }), N)
    const low = new THREE.InstancedMesh(new THREE.ConeGeometry(1.8, 3.4, 9), new THREE.MeshStandardMaterial({ color: '#2f5a37', roughness: 0.9 }), N)
    const top = new THREE.InstancedMesh(new THREE.ConeGeometry(1.3, 2.8, 9), new THREE.MeshStandardMaterial({ color: '#3a6b41', roughness: 0.9 }), N)
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3()
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2, d = ARENA_R + 4 + Math.random() * 26, s = rand(0.8, 1.7)
      sc.setScalar(s)
      const set = (mesh: THREE.InstancedMesh, y: number) => { p.set(Math.cos(a) * d, y * s, Math.sin(a) * d); m.compose(p, q, sc); mesh.setMatrixAt(i, m) }
      set(trunk, 1.1); set(low, 3.4); set(top, 5.2)
    }
    for (const t of [trunk, low, top]) { t.castShadow = true; t.receiveShadow = true; scene.add(t) }
    const stones = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#7d7a72', roughness: 1, flatShading: true }), 90)
    for (let i = 0; i < 90; i++) {
      const a = Math.random() * Math.PI * 2, inside = i < 45, d = inside ? Math.random() * (ARENA_R - 3) : ARENA_R + 2 + Math.random() * 30, s = inside ? rand(0.12, 0.35) : rand(0.8, 2.4)
      p.set(Math.cos(a) * d, s * 0.3, Math.sin(a) * d); q.setFromEuler(new THREE.Euler(Math.random(), Math.random() * 6, Math.random())); sc.set(s * 1.3, s * 0.8, s)
      m.compose(p, q, sc); stones.setMatrixAt(i, m)
    }
    stones.castShadow = stones.receiveShadow = true; scene.add(stones)

    // The safe circle: a faint wall and a glowing line on the ground.
    const zoneWall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 36, 96, 1, true), new THREE.MeshBasicMaterial({ color: '#3aa0ff', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, fog: false }))
    zoneWall.position.y = 14; scene.add(zoneWall)
    const zoneLine = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 128), new THREE.MeshBasicMaterial({ color: '#7cc4ff', side: THREE.DoubleSide, fog: false }))
    zoneLine.rotation.x = -Math.PI / 2; zoneLine.position.y = 0.06; scene.add(zoneLine)

    const player = makeSoldier('#2563a8', '#1e293b', true)
    scene.add(player.root)
    const bots = Array.from({ length: BOTS }, (_, i) => { const s = makeSoldier(vests[i % vests.length], helmets[i % helmets.length], false); scene.add(s.root); return s })
    const kitMeshes: THREE.Group[] = []
    const bulletMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.09, 1.3), new THREE.MeshBasicMaterial({ color: '#ffd27a', fog: false }), 200)
    bulletMesh.frustumCulled = false; scene.add(bulletMesh)

    const pose = (s: Soldier, u: Arena['player'], clock: number) => {
      s.root.position.set(u.x, 0, u.y)
      s.rig.rotation.y = Math.PI / 2 - u.a
      const speed = Math.hypot(u.vx, u.vy), swing = Math.sin(clock * 11 + u.id) * Math.min(1, speed / 4) * 0.7
      s.legL.rotation.x = swing; s.legR.rotation.x = -swing
      s.rig.position.y = Math.abs(Math.sin(clock * 11 + u.id)) * Math.min(1, speed / 4) * 0.06
      s.flash.visible = u.flash > 0
      s.fall += ((u.alive ? 0 : 1) - s.fall) * 0.12
      s.root.rotation.x = -s.fall * Math.PI / 2; s.root.position.y = s.fall * 0.25
    }

    let raf = 0, last = performance.now(), since = 0, finished = false, clock = 0
    const frame = (now: number) => {
      st.adapt(now - last)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const k = g.current.keys, j = g.current.joy
      if (!pausedRef.current && !finished) {
        const pd = pad.current
        const dx = (k.right ? 1 : 0) - (k.left ? 1 : 0) + j.x + pd.x, dy = (k.down ? 1 : 0) - (k.up ? 1 : 0) + j.y + pd.y
        const { state, events } = step(g.current.state, dt, Math.random, { dx, dy, fire: autoRef.current || g.current.fire || pd.fire, dash: takeSpecial(pd) || g.current.dash })
        g.current.dash = false
        if (events.dash) play('open')
        g.current.state = state
        if (events.kill) play('hit')
        if (events.hit) { play('miss'); buzz(50); setHurt(true); setTimeout(() => setHurt(false), 250) }
        if (events.heal) play('coin')
        setOutside(events.zone)
        since += dt
        if (since > 0.12 || events.kill || events.hit) {
          since = 0
          setHud({ alive: alive(state), kills: state.kills, hp: Math.max(0, Math.round(state.player.hp)), time: Math.round(state.time), zone: Math.round(state.zone), dash: state.dashCd === 0 })
          setMap(state)
        }
        if (state.over) { finished = true; play(state.won ? 'success' : 'lose'); buzz(state.won ? [60, 40, 60] : [120, 60, 220]); setTimeout(() => onDone(state), 1400) }
      }
      const s = g.current.state
      clock += dt
      pose(player, s.player, clock)
      s.bots.forEach((b, i) => pose(bots[i], b, clock))
      zoneWall.scale.set(s.zone, 1, s.zone); zoneLine.scale.set(s.zone, s.zone, 1)
      zoneLine.visible = zoneWall.visible = true
      while (kitMeshes.length < s.kits.length) { const km = makeKit(); scene.add(km); kitMeshes.push(km) }
      kitMeshes.forEach((km, i) => { const kit = s.kits[i]; km.visible = !!kit; if (kit) { km.position.set(kit.x, Math.sin(clock * 2 + i) * 0.1, kit.y); km.rotation.y = clock } })
      bulletMesh.count = Math.min(200, s.bullets.length)
      for (let i = 0; i < bulletMesh.count; i++) {
        const b = s.bullets[i]
        q.setFromEuler(new THREE.Euler(0, Math.atan2(b.vx, b.vy), 0)); p.set(b.x, 1.25, b.y); sc.set(1, 1, 1); m.compose(p, q, sc); bulletMesh.setMatrixAt(i, m)
      }
      bulletMesh.instanceMatrix.needsUpdate = true

      camera.position.set(s.player.x * 0.9, 25, s.player.y * 0.9 + 18)
      camera.lookAt(s.player.x, 0.5, s.player.y)
      st.followSun(s.player.x, 0, s.player.y)
      renderer.render(scene, camera)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    const key = (down: boolean) => (e: KeyboardEvent) => {
      if (typing(e)) return
      if (e.key === ' ') { g.current.fire = down; e.preventDefault(); return }
      if (down && !e.repeat && e.key === 'Shift') { g.current.dash = true; e.preventDefault(); return }
      const kk = e.key.toLowerCase(), keys = g.current.keys
      const map: Record<string, keyof typeof keys> = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down' }
      if (map[kk]) { keys[map[kk]] = down; e.preventDefault() } else if (down && kk === 'p' && !e.repeat) setPaused((v) => !v)
    }
    const kd = key(true), ku = key(false)
    const hide = () => { if (document.hidden) setPaused(true) }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); document.addEventListener('visibilitychange', hide)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); document.removeEventListener('visibilitychange', hide); st.dispose() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Dragging anywhere is a joystick: the farther you drag from where you touched, the faster you walk.
  const drag = (e: React.PointerEvent) => {
    const o = g.current.origin
    if (!o) return
    const dx = e.clientX - o.x, dy = e.clientY - o.y, len = Math.hypot(dx, dy), cap = 60
    g.current.joy = len < 6 ? { x: 0, y: 0 } : { x: (dx / len) * Math.min(1, len / cap), y: (dy / len) * Math.min(1, len / cap) }
  }
  const stop = () => { g.current.origin = null; g.current.joy = { x: 0, y: 0 }; g.current.fire = false }
  const hpTone = hud.hp > 50 ? 'var(--accent)' : hud.hp > 25 ? '#facc15' : '#ff3d5a'
  return (
    <div className="mx-auto flex h-full w-full max-w-[1000px] flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Stat label="Alive" value={hud.alive} tone="accent" /><Stat label="Kills" value={hud.kills} /><Stat label="Time" value={`${hud.time}s`} /><Stat label="Dash" value={hud.dash ? 'Ready' : '…'} />
        <div className="min-w-[8rem] flex-1 rounded-xl border border-line bg-card/70 px-3 py-2"><div className="text-[0.7rem] tracking-widest uppercase">Health {hud.hp}</div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-raise" role="progressbar" aria-label="Health" aria-valuemin={0} aria-valuemax={100} aria-valuenow={hud.hp}><div className="h-full rounded-full transition-[width] duration-150" style={{ width: `${hud.hp}%`, background: hpTone }} /></div></div>
        <GameButtons paused={paused} onPause={() => setPaused((p) => !p)} autoFire={{ on: auto, set: setAuto }} />
      </div>
      <div className="relative min-h-[260px] flex-1 overflow-hidden rounded-2xl border border-line bg-black">
        <div ref={mount} className="absolute inset-0 touch-none"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); if (e.pointerType === 'mouse') g.current.fire = true; else g.current.origin = { x: e.clientX, y: e.clientY } }} onPointerMove={drag} onPointerUp={stop} onPointerCancel={stop}
          role="img" aria-label="Last Stand 3D arena. Move with the arrow keys, WASD or by dragging. Hold Space or the mouse button to fire at the nearest enemy, Shift to sprint." />
        {touch && !failed && <TouchControls pad={pad} fire special={{ label: 'DASH', ready: hud.dash }} />}
        {hurt && <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_110px_26px_rgba(255,40,60,0.5)]" aria-hidden />}
        {outside && <p className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#ff3d5a]/85 px-4 py-1 text-[0.85rem] font-semibold text-white" role="status">Outside the safe circle. Move in!</p>}
        {map && (
          <svg viewBox="-62 -62 124 124" className="pointer-events-none absolute top-3 right-3 size-24 rounded-full border border-line bg-black/55 sm:size-32" aria-hidden>
            <circle r={ARENA_R} fill="none" stroke="#475569" strokeWidth="0.8" /><circle r={map.zone} fill="rgba(58,160,255,0.12)" stroke="#7cc4ff" strokeWidth="1.2" />
            {map.kits.map((kit, i) => <circle key={i} cx={kit.x} cy={kit.y} r="1.8" fill="#34d399" />)}
            {map.bots.filter((b) => b.alive).map((b) => <circle key={b.id} cx={b.x} cy={b.y} r="2" fill="#ff5a6e" />)}
            <circle cx={map.player.x} cy={map.player.y} r="3.2" fill="#22d3ee" stroke="#fff" strokeWidth="0.8" />
          </svg>
        )}
        {failed && <div className="absolute inset-0 grid place-items-center p-6 text-center"><p className="max-w-[40ch]"><span className="block text-[1.1rem] font-semibold text-ink">3D could not start</span>Your browser did not allow 3D graphics (WebGL). Try another browser, or turn on hardware acceleration in your browser settings.</p></div>}
        {paused && <div className="absolute inset-0 z-20 grid place-items-center bg-black/60"><button type="button" className="btn btn-fill btn-glow" onClick={() => setPaused(false)} autoFocus>Resume</button></div>}
      </div>
      <p className="text-center text-[0.85rem]">Arrows / WASD or drag to move · Space or hold the mouse to fire (aims at the nearest enemy) · Shift sprint · P pause · stay inside the blue circle · green dots are medkits</p>
    </div>
  )
}

export function LastStand() {
  const { board, best, submit } = useScores('arena')
  const [playing, setPlaying] = useState(false)
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<{ score: number; kills: number; place: number; time: number; won: boolean; isBest: boolean } | null>(null)

  if (result) return <EndScreen title={result.won ? 'Last one standing!' : `Eliminated: place ${result.place} of ${BOTS + 1}`} score={result.score} isBest={result.isBest} board={board} onAgain={() => { setResult(null); setRun(run + 1); setPlaying(true) }} onMenu={() => { setResult(null); setPlaying(false) }}
    details={[['Place', `${result.place}/${BOTS + 1}`], ['Kills', result.kills], ['Survived', `${result.time}s`]]} />
  if (playing) return <Round key={run} onDone={(s) => { setPlaying(false); const score = arenaScore(s); setResult({ score, kills: s.kills, place: s.placement, time: Math.round(s.time), won: s.won, isBest: submit(score) }) }} />
  return (
    <Intro title="Last Stand" lines={[`You against ${BOTS} bots in a 3D arena. The last one alive wins.`, 'Your gun aims at the nearest enemy. Fire with Space, the mouse, the FIRE button or Auto-fire.', 'Shift (or DASH) sprints out of trouble. Grab medkits to heal.', 'The blue safe circle keeps shrinking. Stay inside it, or the storm drains your health.']}>
      <div><button type="button" className="btn btn-fill btn-glow !min-h-12 !px-8" onClick={() => { play('select'); setPlaying(true) }} autoFocus>Drop in</button></div>
      <p className="text-[0.95rem]">Personal best: <span className="font-mono text-ink">{best}</span></p>
    </Intro>
  )
}
