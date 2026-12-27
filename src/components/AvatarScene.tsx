import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { mood, type Mood } from '../lib/avatarMood'
import { design } from '../content'
import { usePrefs } from '../lib/preferences'

const MODEL = '/models/avatar.glb'
// lid: -0.6 wide open, 0.3 closed. arm: -2.6 hidden, 0 raised.
const poses: Record<Mood, { tilt: number; pitch: number; grin: number; brow: number; browTilt: number; lid: number; arm: number }> = {
  idle: { tilt: 0, pitch: 0, grin: 0, brow: 0, browTilt: 0, lid: -0.5, arm: -2.6 },
  focused: { tilt: 0.17, pitch: 0.08, grin: 0, brow: -0.035, browTilt: 0.16, lid: -0.3, arm: -2.6 },
  grin: { tilt: -0.1, pitch: -0.05, grin: 1, brow: 0.05, browTilt: -0.05, lid: -0.44, arm: -2.6 },
  wave: { tilt: -0.07, pitch: 0, grin: 0.85, brow: 0.06, browTilt: -0.05, lid: -0.5, arm: 0.08 },
}

function Avatar({ reduced, tracking, onLoad }: { reduced: boolean; tracking: boolean; onLoad: () => void }) {
  const { scene } = useGLTF(MODEL, false, false)
  const invalidate = useThree((s) => s.invalidate)
  const size = useThree((s) => s.size)
  const current = mood.use()
  const loaded = useRef(onLoad)
  useEffect(() => loaded.current(), [])
  const root = useRef<THREE.Group>(null)
  const pointer = useRef({ x: 0, y: 0 })
  const v = useRef({ ...poses.idle, yaw: 0, look: 0, since: 0, mood: 'idle' as Mood })
  // A replacement model may lack some of these nodes; each is optional.
  const n = useMemo(() => {
    const get = (name: string) => scene.getObjectByName(name)
    const browY = get('BrowL')?.position.y ?? 0
    return { head: get('Head'), body: get('Body'), arm: get('Arm'), lids: [get('LidL'), get('LidR')], brows: [get('BrowL'), get('BrowR')], mouth: [get('Lips'), get('Mouth'), get('Teeth')] as (THREE.Mesh | undefined)[], browY }
  }, [scene])

  useEffect(() => {
    if (!tracking) { pointer.current = { x: 0, y: 0 }; return }
    const move = (e: PointerEvent) => {
      const box = root.current && document.querySelector('.stage')?.getBoundingClientRect()
      if (!box) return
      pointer.current = {
        x: THREE.MathUtils.clamp((e.clientX - box.left - box.width / 2) / (innerWidth * 0.5), -1, 1),
        y: THREE.MathUtils.clamp((e.clientY - box.top - box.height / 2) / (innerHeight * 0.6), -1, 1),
      }
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [tracking])
  useEffect(() => invalidate(), [current, reduced, size, invalidate])

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime
    const s = v.current
    const p = poses[current]
    if (s.mood !== current) { s.mood = current; s.since = t }
    const k = reduced ? 1 : 1 - Math.exp(-7 * Math.min(delta, 0.1))
    const ease = (from: number, to: number) => from + (to - from) * k
    // Reduced motion changes expression only, never position.
    const pose = reduced ? { ...p, tilt: 0, pitch: 0, arm: poses.idle.arm } : p
    s.tilt = ease(s.tilt, pose.tilt); s.pitch = ease(s.pitch, pose.pitch); s.arm = ease(s.arm, pose.arm)
    s.grin = ease(s.grin, pose.grin); s.brow = ease(s.brow, pose.brow); s.browTilt = ease(s.browTilt, pose.browTilt); s.lid = ease(s.lid, pose.lid)
    s.yaw = ease(s.yaw, pointer.current.x * 0.55); s.look = ease(s.look, pointer.current.y * 0.3)

    const nod = current === 'wave' && !reduced ? Math.sin((t - s.since) * 7) * 0.07 * Math.max(0, 1 - (t - s.since) / 1.4) : 0
    const breathe = reduced ? 0 : Math.sin(t * 1.7)
    n.head?.rotation.set(s.look + s.pitch + nod, s.yaw, s.tilt)
    if (n.head) n.head.position.y = breathe * 0.012
    n.body?.scale.set(1 + breathe * 0.004, 1 + breathe * 0.007, 1 + breathe * 0.01)
    if (n.body) n.body.rotation.y = s.yaw * 0.18
    if (n.arm) { n.arm.rotation.z = s.arm + (current === 'wave' && !reduced ? Math.sin(t * 11) * 0.2 : 0); n.arm.visible = s.arm > -2.4 }
    const phase = t % 4.3
    const blink = !reduced && phase < 0.16 ? Math.sin((phase / 0.16) * Math.PI) : 0
    n.lids.forEach((l) => l && (l.rotation.x = THREE.MathUtils.lerp(s.lid, 0.3, blink)))
    n.brows.forEach((b, i) => { if (b) { b.position.y = n.browY + s.brow; b.rotation.z = (i ? 1 : -1) * s.browTilt } })
    n.mouth.forEach((m) => { if (m?.morphTargetInfluences) m.morphTargetInfluences[0] = s.grin })
  })
  return <group ref={root}><primitive object={scene} /></group>
}

function Lights() {
  const { theme } = usePrefs()
  const invalidate = useThree((s) => s.invalidate)
  const rim = useMemo(() => ({ dark: 3.2, light: 1.8, ultra: 5.5 })[theme], [theme])
  useEffect(() => invalidate(), [theme, invalidate])
  return (
    <>
      <hemisphereLight args={['#ffffff', '#3a4036', theme === 'light' ? 1.7 : 1.15]} />
      <directionalLight position={[-2.5, 3, 5]} intensity={2} color="#fff4e6" />
      <directionalLight position={[4, 2.2, -2.5]} intensity={rim} color={design.colors[theme].fill} />
      <directionalLight position={[-4, 1.5, -3]} intensity={rim * 0.7} color={design.colors[theme].fill} />
    </>
  )
}

export default function AvatarScene({ active, reduced, tracking, onLoad }: { onLoad: () => void; active: boolean; reduced: boolean; tracking: boolean }) {
  return (
    <Canvas aria-label="3D cartoon avatar" role="img" frameloop={!active ? 'never' : reduced ? 'demand' : 'always'}
      dpr={tracking ? [1, 2] : [1, 1.5]} camera={{ position: [0, -0.32, 6.9], fov: 32 }} gl={{ alpha: true, antialias: true, preserveDrawingBuffer: false }}>
      <Lights />
      <Avatar reduced={reduced} tracking={tracking} onLoad={onLoad} />
    </Canvas>
  )
}
