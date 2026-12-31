import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { mood, type Mood } from '../lib/avatarMood'
import { design } from '../content'
import { usePrefs } from '../lib/preferences'

const MODEL = '/models/avatar.glb'
// lid: -0.6 wide open, 0.3 closed. arm: where the forearm points (x right, y up, z toward the visitor) and how the hand is rolled. null hides it below the frame.
type Arm = { dir: [number, number, number]; roll: number; pos?: [number, number, number] } | null
const REST: [number, number, number] = [1.18, -2.3, 0.35]
type Pose = { tilt: number; pitch: number; turn: number; grin: number; brow: number; browTilt: number; lid: number; arm: Arm }
const base: Pose = { tilt: 0, pitch: 0, turn: 0, grin: 0, brow: 0, browTilt: 0, lid: -0.5, arm: null }
const poses: Record<Mood, Pose> = {
  idle: base,
  focused: { ...base, tilt: 0.17, pitch: 0.08, brow: -0.035, browTilt: 0.16, lid: -0.3 },
  grin: { ...base, tilt: -0.1, pitch: -0.05, grin: 1, brow: 0.05, browTilt: -0.05, lid: -0.44 },
  wave: { ...base, tilt: -0.07, grin: 0.85, brow: 0.06, browTilt: -0.05, arm: { dir: [-0.08, 1, 0], roll: 0 } },
  // Reaches toward the visitor with the palm turned sideways.
  handshake: { ...base, tilt: -0.05, pitch: 0.03, grin: 0.95, brow: 0.06, browTilt: -0.06, lid: -0.46, arm: { dir: [-0.3, 0.35, 0.88], roll: 1.45, pos: [0.9, -1.8, 0.6] } },
  // Looks up and aside, one brow lifted, hand under the chin.
  think: { ...base, tilt: 0.12, pitch: -0.07, turn: -0.32, brow: 0.045, browTilt: 0.2, lid: -0.34, arm: { dir: [-0.5, 0.88, 0.12], roll: 0.5, pos: [0.72, -2.1, 0.85] } },
  talk: { ...base, tilt: -0.03, grin: 0.22, brow: 0.03, lid: -0.5 },
}
const Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0)
const hiddenQ = new THREE.Quaternion().setFromUnitVectors(Y, new THREE.Vector3(0.515, -0.857, 0).normalize())
const armQuat = (arm: Arm, out: THREE.Quaternion) => {
  if (!arm) return out.copy(hiddenQ)
  return out.setFromUnitVectors(Y, new THREE.Vector3(...arm.dir).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(Y, arm.roll))
}

function Avatar({ reduced, tracking, onLoad }: { reduced: boolean; tracking: boolean; onLoad: () => void }) {
  const { scene } = useGLTF(MODEL, false, true)
  const invalidate = useThree((s) => s.invalidate)
  const size = useThree((s) => s.size)
  const current = mood.use()
  const loaded = useRef(onLoad)
  useEffect(() => loaded.current(), [])
  const root = useRef<THREE.Group>(null)
  const pointer = useRef({ x: 0, y: 0 })
  const v = useRef({ ...base, yaw: 0, look: 0, open: 0, since: 0, mood: 'idle' as Mood, q: hiddenQ.clone(), pos: new THREE.Vector3(...REST) })
  const tmp = useRef({ target: new THREE.Quaternion(), shake: new THREE.Quaternion(), goal: new THREE.Vector3(), final: new THREE.Quaternion() })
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
    const since = t - s.since
    const k = reduced ? 1 : 1 - Math.exp(-7 * Math.min(delta, 0.1))
    const ease = (from: number, to: number) => from + (to - from) * k
    // Reduced motion changes expression only, never position. The arm stays hidden.
    const pose = reduced ? { ...p, tilt: 0, pitch: 0, turn: 0, arm: null } : p
    s.tilt = ease(s.tilt, pose.tilt); s.pitch = ease(s.pitch, pose.pitch)
    s.grin = ease(s.grin, pose.grin); s.brow = ease(s.brow, pose.brow); s.browTilt = ease(s.browTilt, pose.browTilt); s.lid = ease(s.lid, pose.lid)
    s.turn = ease(s.turn, pose.turn)
    s.yaw = ease(s.yaw, pointer.current.x * (current === 'think' ? 0.2 : 0.55)); s.look = ease(s.look, pointer.current.y * 0.3)

    const talk = current === 'talk' && !reduced
    // Syllables come about six times a second, grouped into short words with a breath between them.
    const word = Math.max(0, Math.sin(t * 1.9) + 0.4)
    const syllable = Math.abs(Math.sin(t * 6.4 + Math.sin(t * 1.3) * 1.2)) ** 0.8
    const mouth = talk ? Math.min(1, word * syllable * 1.05) : 0
    const nod = current === 'wave' && !reduced ? Math.sin(since * 7) * 0.07 * Math.max(0, 1 - since / 1.4)
      : talk ? Math.sin(t * 3.1) * 0.035 : current === 'handshake' && !reduced ? Math.sin(since * 6) * 0.04 * Math.min(1, since) : 0
    const breathe = reduced ? 0 : Math.sin(t * 1.7)
    // A slow drift keeps the head alive even when nothing is happening.
    const drift = reduced ? 0 : Math.sin(t * 0.55) * 0.025
    n.head?.rotation.set(s.look + s.pitch + nod + drift * 0.6, s.yaw + s.turn + drift, s.tilt + drift * 0.5)
    if (n.head) n.head.position.y = breathe * 0.012
    n.body?.scale.set(1 + breathe * 0.004, 1 + breathe * 0.007, 1 + breathe * 0.01)
    if (n.body) n.body.rotation.y = (s.yaw + s.turn * 0.4) * 0.18

    if (n.arm) {
      const m = tmp.current
      s.q.slerp(armQuat(pose.arm, m.target), k)
      s.pos.lerp(tmp.current.goal.set(...(pose.arm?.pos ?? REST)), k)
      n.arm.position.copy(s.pos)
      m.final.copy(s.q)
      // The wave sways the hand about the elbow; the handshake pumps up and down.
      if (!reduced && current === 'wave') m.final.premultiply(m.shake.setFromAxisAngle(Z, Math.sin(t * 11) * 0.2))
      if (!reduced && current === 'handshake' && since > 0.6) m.final.premultiply(m.shake.setFromAxisAngle(X, Math.sin((since - 0.6) * 9) * 0.1))
      n.arm.quaternion.copy(m.final)
      n.arm.visible = s.q.angleTo(hiddenQ) > 0.14
    }
    const phase = t % 4.3
    const blink = !reduced && phase < 0.16 ? Math.sin((phase / 0.16) * Math.PI) : 0
    n.lids.forEach((l) => l && (l.rotation.x = THREE.MathUtils.lerp(s.lid, 0.3, blink)))
    n.brows.forEach((b, i) => { if (b) { b.position.y = n.browY + s.brow; b.rotation.z = (i ? 1 : -1) * s.browTilt } })
    // The mouth follows its target smoothly instead of snapping. The teeth only show once the lips are properly apart,
    // and grow in with them, so they never flash on and off.
    const want = Math.min(1, s.grin + mouth * 0.6)
    s.open += (want - s.open) * (reduced ? 1 : 1 - Math.exp(-(talk ? 26 : 10) * Math.min(delta, 0.1)))
    const teeth = THREE.MathUtils.smoothstep(s.open, 0.18, 0.8)
    n.mouth.forEach((m, i) => { if (m?.morphTargetInfluences) m.morphTargetInfluences[0] = i === 2 ? teeth : s.open })
  })
  return <group ref={root}><primitive object={scene} /></group>
}

function Lights() {
  const { theme } = usePrefs()
  const invalidate = useThree((s) => s.invalidate)
  const rim = useMemo(() => ({ dark: 5.5, light: 1.8 })[theme], [theme])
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
