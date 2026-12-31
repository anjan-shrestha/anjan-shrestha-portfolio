import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

export type StageOptions = { fov: number; near?: number; far: number; fog: [number, number]; top: string; horizon: string; sun: [number, number, number]; shadow: number; exposure?: number }

/** A lit outdoor scene: sky, haze, a warm sun with soft shadows and reflections, so metal and water look real. */
export function createStage(box: HTMLElement, o: StageOptions) {
  // A fresh canvas for every start. React starts components twice in development, and a canvas whose
  // graphics context was shut down cannot be used again.
  const canvas = document.createElement('canvas')
  canvas.className = 'block h-full w-full'
  box.appendChild(canvas)
  let renderer: THREE.WebGLRenderer
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }) } catch (e) { canvas.remove(); throw e }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = o.exposure ?? 1
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  const horizon = new THREE.Color(o.horizon)
  scene.fog = new THREE.Fog(horizon, o.fog[0], o.fog[1])
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.5
  pmrem.dispose()

  const sky = new THREE.Mesh(new THREE.SphereGeometry(o.far * 0.95, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(o.top) }, horizon: { value: horizon }, sun: { value: new THREE.Vector3(...o.sun).normalize() } },
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 horizon; uniform vec3 sun; varying vec3 v; void main(){ float h = clamp(v.y, 0.0, 1.0); vec3 c = mix(horizon, top, pow(h, 0.55)); float s = max(dot(normalize(v), sun), 0.0); c += vec3(1.0, 0.75, 0.45) * (pow(s, 24.0) * 0.5 + pow(s, 600.0) * 2.0); gl_FragColor = vec4(c, 1.0); }',
  }))
  sky.renderOrder = -1
  scene.add(sky)

  scene.add(new THREE.HemisphereLight(new THREE.Color(o.top).lerp(new THREE.Color('#ffffff'), 0.4), 0x3a3326, 0.7))
  const sun = new THREE.DirectionalLight(0xffe2b8, 3.2)
  sun.castShadow = true
  sun.shadow.mapSize.set(o.shadow, o.shadow)
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05
  const sc = sun.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 220
  scene.add(sun, sun.target)
  const sunDir = new THREE.Vector3(...o.sun).normalize()

  const camera = new THREE.PerspectiveCamera(o.fov, 1, o.near ?? 0.1, o.far)
  const resize = () => {
    const w = Math.max(1, box.clientWidth), h = Math.max(1, box.clientHeight)
    renderer.setSize(w, h, false)
    camera.aspect = w / h; camera.updateProjectionMatrix()
  }
  const ro = new ResizeObserver(resize)
  ro.observe(box); resize()

  // Slow machines (or software rendering with no graphics card) get a lighter picture: no shadows, then fewer pixels.
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  let level = 0, acc = 0, count = 0
  const apply = (l: number) => {
    level = l
    if (l >= 1) { renderer.shadowMap.enabled = false; sun.castShadow = false }
    renderer.setPixelRatio(l >= 2 ? 0.6 : l === 1 ? Math.min(1, dpr) : dpr); resize()
  }
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info')
  if (info && /swiftshader|llvmpipe|software|basic render/i.test(String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))) apply(2)
  /** Call every frame with the real frame time in milliseconds. */
  const adapt = (ms: number) => { if (level >= 2 || ms > 1000) return; acc += ms; if (++count >= 40) { const avg = acc / count; acc = 0; count = 0; if (avg > 38) apply(level + 1) } }

  /** Keeps the sun and its shadow box centred on the action. */
  const followSun = (x: number, y: number, z: number) => { sun.target.position.set(x, y, z); sun.position.copy(sunDir).multiplyScalar(90).add(sun.target.position); sky.position.copy(camera.position) }

  const dispose = () => {
    ro.disconnect()
    scene.traverse((obj) => {
      const m = obj as THREE.Mesh
      m.geometry?.dispose?.()
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []
      for (const mat of mats) { for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose(); mat.dispose() }
    })
    scene.environment?.dispose()
    renderer.dispose(); renderer.forceContextLoss()
    canvas.remove()
  }
  return { THREE, renderer, scene, camera, sun, followSun, adapt, dispose, horizon }
}
export type Stage = ReturnType<typeof createStage>

/** Starts the stage, or returns null when this browser cannot draw 3D (WebGL is off or missing). */
export function startStage(box: HTMLElement, o: StageOptions): Stage | null {
  try { return createStage(box, o) } catch { return null }
}

/** Soft value noise made from a few sine waves. It repeats every `period` along z, so chunks of ground join with no seam. */
export function ridge(x: number, z: number, period: number) {
  const k = (n: number) => (Math.PI * 2 * n) / period
  return 0.5 + 0.5 * (Math.sin(x * 0.11 + Math.sin(z * k(3)) * 1.7) * 0.5 + Math.sin(z * k(2) + x * 0.07) * 0.3 + Math.sin(z * k(7) - x * 0.19) * 0.2)
}

/** A short-lived burst of glowing sparks. */
export function createBursts(THREE_: typeof THREE, scene: THREE.Scene, max = 400, size = 0.5) {
  const pos = new Float32Array(max * 3), col = new Float32Array(max * 3)
  const vel = new Float32Array(max * 3), life = new Float32Array(max)
  const geo = new THREE_.BufferGeometry()
  geo.setAttribute('position', new THREE_.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE_.BufferAttribute(col, 3))
  const pts = new THREE_.Points(geo, new THREE_.PointsMaterial({ size, vertexColors: true, transparent: true, depthWrite: false, blending: THREE_.AdditiveBlending, fog: false }))
  pts.frustumCulled = false
  scene.add(pts)
  let next = 0
  return {
    burst(x: number, y: number, z: number, color: string, count = 40, speed = 9) {
      const c = new THREE_.Color(color)
      for (let i = 0; i < count; i++) {
        const k = next++ % max, a = Math.random() * Math.PI * 2, b = Math.acos(2 * Math.random() - 1), s = speed * (0.3 + Math.random())
        pos.set([x, y, z], k * 3); vel.set([Math.sin(b) * Math.cos(a) * s, Math.cos(b) * s, Math.sin(b) * Math.sin(a) * s], k * 3); col.set([c.r, c.g, c.b], k * 3); life[k] = 0.5 + Math.random() * 0.6
      }
    },
    update(dt: number, shiftZ = 0) {
      for (let k = 0; k < max; k++) {
        if (life[k] <= 0) { pos[k * 3 + 1] = -999; continue }
        life[k] -= dt
        pos[k * 3] += vel[k * 3] * dt; pos[k * 3 + 1] += vel[k * 3 + 1] * dt; pos[k * 3 + 2] += vel[k * 3 + 2] * dt + shiftZ
        vel[k * 3 + 1] -= 6 * dt
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true
    },
  }
}
