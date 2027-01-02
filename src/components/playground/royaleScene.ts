import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CORNER, HALF, HOUSE_HEIGHT, LAND, WORLD, type Box, type World } from '../../lib/royale/world'
import { PAL, drawGround, ridgeHeights } from './royaleMap'
import { drawHome, windowHole } from './royaleHouses'

/** The island at dusk, built from code. Still things are joined into a few shapes and plants are copies of one shape, so the whole island is a handful of draw calls. */
const tint = (g: THREE.BufferGeometry, hex: string) => {
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(a, 3))
  return g
}
const join = (parts: THREE.BufferGeometry[]) => {
  const plain = parts.map((p) => { const g = p.index ? p.toNonIndexed() : p; if (g.attributes.uv) g.deleteAttribute('uv'); if (!g.attributes.normal) g.computeVertexNormals(); return g })
  return mergeGeometries(plain)!
}
const mulberry = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const at = (g: THREE.BufferGeometry, x: number, y: number, z: number) => g.translate(x, y, z)
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

/** A round lump with a soft, uneven surface: smooth shading, no visible facets. */
function lump(r: number, detail: number, rough: number, seed: number) {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, detail)
  g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g)
  const p = g.attributes.position, v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const n = Math.sin(v.x * 2.1 + seed) * Math.sin(v.y * 2.7 + seed * 1.7) * Math.sin(v.z * 2.3 + seed * 2.3) + 0.45 * Math.sin(v.x * 5.3 + v.z * 4.1 + seed * 0.7)
    v.multiplyScalar(r * (1 + n * rough)); p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}
/** Colours a shape from one colour at the bottom to another at the top, with a little noise, as if lit from above. */
function shade(g: THREE.BufferGeometry, low: string, high: string, y0: number, y1: number, rand: () => number, jitter = 0.05) {
  const p = g.attributes.position, a = new Float32Array(p.count * 3), lo = new THREE.Color(low), hi = new THREE.Color(high), c = new THREE.Color()
  for (let i = 0; i < p.count; i++) { c.copy(lo).lerp(hi, smooth(y0, y1, p.getY(i))); const k = 1 + (rand() - 0.5) * jitter * 2; a.set([c.r * k, c.g * k, c.b * k], i * 3) }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3))
  return g
}

/** Plants bend in a slow breeze. Only the parts above `base` move, more the higher they are. */
function sway(mat: THREE.Material, time: { value: number }, amount: number, base: number) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec2 seat = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
      #else
        vec2 seat = vec2(0.0);
      #endif
      float bend = max(0.0, position.y - ${base.toFixed(1)}) * ${amount.toFixed(4)};
      transformed.x += sin(uTime * 1.7 + seat.x * 0.013 + seat.y * 0.007) * bend;
      transformed.z += cos(uTime * 1.3 + seat.y * 0.011 - seat.x * 0.004) * bend * 0.6;`)
  }
  return mat
}

function canvasTexture(size: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) {
  const c = document.createElement('canvas'); c.width = c.height = size
  draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace
  return t
}
const softDot = (inner: string, outer: string) => canvasTexture(64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, inner); r.addColorStop(1, outer); g.fillStyle = r; g.fillRect(0, 0, 64, 64) })

/** Fine grain for the ground, so it stays crisp up close. It tiles without seams. */
function grainTexture() {
  const rand = mulberry(17)
  const t = canvasTexture(256, (g) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2600; i++) {
      const x = rand() * 256, y = rand() * 256, r = 0.6 + rand() * 2.6, v = Math.floor(70 + rand() * 120)
      g.fillStyle = `rgba(${v},${v},${v},${0.25 + rand() * 0.4})`
      for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { g.beginPath(); g.arc(x + ox, y + oy, r, 0, Math.PI * 2); g.fill() }
    }
  }, false)
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4
  return t
}

/** Ripples for the water: a height field of waves that repeat across the tile, turned into a normal map. */
function rippleTexture() {
  const N = 256, waves = [[1, 2, 0.5], [3, 1, 0.35], [2, 5, 0.22], [5, 3, 0.18], [7, 2, 0.12], [4, 7, 0.1]]
  const t = canvasTexture(N, (g) => {
    const img = g.createImageData(N, N)
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let dx = 0, dy = 0
      for (const [a, b, amp] of waves) { const ph = ((a * x + b * y) / N) * Math.PI * 2, d = Math.cos(ph) * amp; dx += d * a; dy += d * b }
      const nx = -dx * 0.35, ny = -dy * 0.35, nz = 1, l = Math.hypot(nx, ny, nz), i = (y * N + x) * 4
      img.data[i] = ((nx / l) * 0.5 + 0.5) * 255; img.data[i + 1] = ((ny / l) * 0.5 + 0.5) * 255; img.data[i + 2] = ((nz / l) * 0.5 + 0.5) * 255; img.data[i + 3] = 255
    }
    g.putImageData(img, 0, 0)
  }, false)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

/** The dusk sky as a picture all the way round. Water, metal and glass reflect it. */
function skyPicture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256
  const g = c.getContext('2d')!, grad = g.createLinearGradient(0, 0, 0, 256)
  grad.addColorStop(0, '#2c2246'); grad.addColorStop(0.22, PAL.sky[0]); grad.addColorStop(0.4, PAL.sky[1]); grad.addColorStop(0.5, PAL.sky[2]); grad.addColorStop(0.53, '#a78f92'); grad.addColorStop(1, '#4a3d4f')
  g.fillStyle = grad; g.fillRect(0, 0, 512, 256)
  const sun = g.createRadialGradient(80, 118, 2, 80, 118, 90); sun.addColorStop(0, 'rgba(255,226,180,0.9)'); sun.addColorStop(1, 'rgba(255,226,180,0)')
  g.fillStyle = sun; g.fillRect(0, 0, 512, 256)
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace
  return t
}

function roundedSquare(half: number, corner: number) {
  const h = half, c = corner, s = new THREE.Shape()
  s.moveTo(-h + c, -h); s.lineTo(h - c, -h); s.absarc(h - c, -h + c, c, -Math.PI / 2, 0, false)
  s.lineTo(h, h - c); s.absarc(h - c, h - c, c, 0, Math.PI / 2, false)
  s.lineTo(-h + c, h); s.absarc(-h + c, h - c, c, Math.PI / 2, Math.PI, false)
  s.lineTo(-h, -h + c); s.absarc(-h + c, -h + c, c, Math.PI, Math.PI * 1.5, false)
  return s
}
/** A flat shape lying on the ground, with texture coordinates that follow the map. */
function lay(shape: THREE.Shape, y: number) {
  const g = new THREE.ShapeGeometry(shape, 32); g.rotateX(-Math.PI / 2); g.translate(0, y, 0)
  const p = g.attributes.position, uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + HALF) / WORLD; uv[i * 2 + 1] = 1 - (p.getZ(i) + HALF) / WORLD }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return g
}

/**
 * A tiled roof with two slopes along the longer side, sticking out all round: rows of tiles in two shades
 * and a ridge cap. Also returns the two wall triangles under its ends.
 */
function tiledRoof(b: Box, y: number, over: number, color: string) {
  const alongX = b.hw >= b.hd, len = (alongX ? b.hw : b.hd) * 2, span = (alongX ? b.hd : b.hw) * 2
  const rh = 0.42 * span, a = Math.atan2(rh, span / 2), S = span / 2 + over, top = y + rh, rows = 6, slopeLen = S / Math.cos(a)
  const light = new THREE.Color(color), dark = light.clone().multiplyScalar(0.84), parts: THREE.BufferGeometry[] = []
  for (const side of [1, -1]) for (let i = 0; i < rows; i++) {
    const t = (i + 0.5) / rows, d = t * S, depth = (slopeLen / rows) * 1.18
    const g = alongX ? new THREE.BoxGeometry(len + over * 2, 3, depth) : new THREE.BoxGeometry(depth, 3, len + over * 2)
    if (alongX) g.rotateX(side * a); else g.rotateZ(-side * a)
    const yy = top - d * Math.tan(a) + 1.5 + i * 0.35
    at(g, b.x + (alongX ? 0 : side * d), yy, b.z + (alongX ? side * d : 0))
    tint(g, `#${(i % 2 ? dark : light).getHexString()}`)
    parts.push(g)
  }
  parts.push(tint(at(alongX ? new THREE.BoxGeometry(len + over * 2 + 4, 6, 9) : new THREE.BoxGeometry(9, 6, len + over * 2 + 4), b.x, top + 2.5, b.z), `#${dark.clone().multiplyScalar(0.85).getHexString()}`))
  const P = (x: number, yy: number, z: number) => alongX ? [x, yy, z] : [z, yy, x]
  const ends = new THREE.BufferGeometry(), e = len / 2, s = span / 2
  ends.setAttribute('position', new THREE.Float32BufferAttribute([...P(-e, y, s), ...P(-e, top, 0), ...P(-e, y, -s), ...P(e, y, -s), ...P(e, top, 0), ...P(e, y, s)], 3))
  ends.translate(b.x, 0, b.z); ends.computeVertexNormals()
  return { tiles: parts, ends, top, rh, alongX, len }
}

/** One roof of the pagoda: four sides that hang through a little, rise 42 to the wall above and curl up at the corners. */
function pagodaRoof(cx: number, cz: number, y: number, edge: number, inner: number, curl: number) {
  const N = 8, M = 18, ring: number[][] = [], pos: number[] = [], col: number[] = []
  const roof = new THREE.Color(PAL.roofs[0]), dark = roof.clone().multiplyScalar(0.8), gold = new THREE.Color(PAL.gold), c = new THREE.Color()
  for (let k = 0; k <= N; k++) {
    const v = k / N, h = edge / 2 + (inner / 2 - edge / 2) * v, yy = y + 42 * v ** 1.6
    const pts: number[] = []
    for (let side = 0; side < 4; side++) for (let j = 0; j < M; j++) {
      const u = -1 + (2 * j) / M, lift = curl * (1 - v) ** 2 * Math.abs(u) ** 6
      const [x, z] = side === 0 ? [u * h, h] : side === 1 ? [h, -u * h] : side === 2 ? [-u * h, -h] : [-h, u * h]
      pts.push(cx + x, yy + lift, cz + z, k === 0 || j === 0 ? 2 : j % 2)
    }
    ring.push(pts)
  }
  const n = 4 * M
  for (let k = 0; k < N; k++) for (let i = 0; i < n; i++) {
    const a = ring[k], b = ring[k + 1], i2 = (i + 1) % n
    for (const [r, idx] of [[a, i], [b, i], [b, i2], [a, i], [b, i2], [a, i2]] as [number[], number][]) {
      pos.push(r[idx * 4], r[idx * 4 + 1], r[idx * 4 + 2])
      const kind = r[idx * 4 + 3]
      c.copy(kind === 2 ? gold : kind === 1 ? dark : roof)
      col.push(c.r, c.g, c.b)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals()
  return g
}

const segDist = (x: number, z: number, [ax, az]: [number, number], [bx, bz]: [number, number]) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
  return Math.hypot(x - (ax + dx * t), z - (az + dz * t))
}

export function buildIsland(scene: THREE.Scene, w: World) {
  const rand = mulberry(5), time = { value: 0 }
  const lit = <T extends THREE.Object3D>(o: T, cast = true) => { o.traverse((m) => { m.castShadow = cast; m.receiveShadow = true }); return o }

  // The sky all round, which also lights shiny things and shows in the water.
  const sky = skyPicture()
  scene.environment?.dispose(); scene.environment = sky; scene.environmentIntensity = 0.75
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6300, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#2c2246') }, mid: { value: new THREE.Color(PAL.sky[1]) }, low: { value: new THREE.Color(PAL.sky[2]) }, sun: { value: new THREE.Vector3(0.5, 0.1, 0.45).normalize() } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 low; uniform vec3 sun; varying vec3 vDir;
      void main(){ vec3 d = normalize(vDir); float h = d.y;
        vec3 c = mix(low, mid, smoothstep(0.0, 0.22, h)); c = mix(c, top, smoothstep(0.22, 0.8, h)); if (h < 0.0) c = low * 0.8;
        float s = max(dot(d, sun), 0.0); c += vec3(1.0, 0.8, 0.58) * (pow(s, 6.0) * 0.28 + pow(s, 90.0) * 0.6 + pow(s, 900.0) * 2.0);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }))
  dome.renderOrder = -1; scene.add(dome)
  const cloudTex = softDot('rgba(255,255,255,0.85)', 'rgba(255,255,255,0)')
  const clouds = Array.from({ length: 12 }, () => {
    const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, color: rand() < 0.5 ? '#f3c4b0' : '#c9a6c4', transparent: true, opacity: 0.35 + rand() * 0.25, depthWrite: false, fog: false }))
    const a = rand() * Math.PI * 2, r = 2200 + rand() * 2600
    c.position.set(Math.cos(a) * r, 1200 + rand() * 1100, Math.sin(a) * r); c.scale.set(1400 + rand() * 1400, 260 + rand() * 260, 1)
    scene.add(c); return c
  })

  // Water with moving ripples that reflects the sky, the beach that slopes into it with a line of foam, and the land painted from the map.
  const ripples = rippleTexture()
  const seaRipples = ripples.clone(); seaRipples.repeat.set(90, 90); seaRipples.needsUpdate = true
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(14000, 14000), new THREE.MeshStandardMaterial({ color: PAL.sea, roughness: 0.14, metalness: 0.1, normalMap: seaRipples, normalScale: new THREE.Vector2(0.45, 0.45) }))
  sea.rotation.x = -Math.PI / 2; sea.position.y = -4; scene.add(sea)
  scene.add(new THREE.Mesh(lay(roundedSquare(LAND + 62, CORNER + 60), -2.6), new THREE.MeshLambertMaterial({ color: '#c3a78b' })))
  const foamShape = roundedSquare(LAND + 82, CORNER + 80); foamShape.holes.push(roundedSquare(LAND + 74, CORNER + 72) as unknown as THREE.Path)
  const foam = new THREE.Mesh(lay(foamShape, -3.4), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }))
  scene.add(foam)
  const paint = document.createElement('canvas'); paint.width = paint.height = 2048
  const pg = paint.getContext('2d')!; pg.scale(2048 / WORLD, 2048 / WORLD); drawGround(pg, w, true)
  // Soft darker ground where houses, walls, trees and rocks meet it.
  pg.save(); pg.translate(HALF, HALF)
  const blot = (x: number, z: number, r: number, a: number) => { const gr = pg.createRadialGradient(x, z, r * 0.2, x, z, r); gr.addColorStop(0, `rgba(40,28,36,${a})`); gr.addColorStop(1, 'rgba(40,28,36,0)'); pg.fillStyle = gr; pg.fillRect(x - r, z - r, r * 2, r * 2) }
  for (const b of w.boxes) { pg.fillStyle = 'rgba(40,28,36,0.22)'; pg.beginPath(); pg.roundRect(b.x - b.hw - 12, b.z - b.hd - 12, b.hw * 2 + 24, b.hd * 2 + 24, 14); pg.fill() }
  for (const d of w.discs) if (d.kind !== 'lake') blot(d.x, d.z, d.r * (d.kind === 'rock' ? 1.7 : 2.6), d.kind === 'rock' ? 0.35 : 0.3)
  for (const b of w.bushes) blot(b.x, b.z, b.r * 1.4, 0.28)
  pg.restore()
  const tex = new THREE.CanvasTexture(paint); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
  const grain = grainTexture()
  const groundMat = new THREE.MeshLambertMaterial({ map: tex })
  groundMat.onBeforeCompile = (sh) => {
    sh.uniforms.uGrain = { value: grain }
    sh.fragmentShader = 'uniform sampler2D uGrain;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float g1 = texture2D(uGrain, vMapUv * 60.0).r, g2 = texture2D(uGrain, vMapUv * 11.0 + 0.37).r;
      diffuseColor.rgb *= 0.8 + 0.4 * (g1 * 0.6 + g2 * 0.4);`)
  }
  const ground = new THREE.Mesh(lay(roundedSquare(LAND + 24, CORNER + 22), 0), groundMat)
  ground.receiveShadow = true; scene.add(ground)
  const lakeRipples = ripples.clone(); lakeRipples.repeat.set(3, 3); lakeRipples.needsUpdate = true
  const lakeMat = new THREE.MeshStandardMaterial({ color: PAL.lake, roughness: 0.08, metalness: 0.15, normalMap: lakeRipples, normalScale: new THREE.Vector2(0.3, 0.3) })
  for (const l of w.lakes) { const m = new THREE.Mesh(new THREE.CircleGeometry(l.r, 64), lakeMat); m.rotation.x = -Math.PI / 2; m.position.set(l.x, 0.6, l.z); m.receiveShadow = true; scene.add(m) }

  // Far away: three rings of mountains with snow on the back one, a few stars and a pale moon.
  ;[{ seed: 11, mirror: false, r: 4300, h: 1150 }, { seed: 29, mirror: false, r: 3800, h: 820 }, { seed: 11, mirror: true, r: 3300, h: 520 }].forEach((m, layer) => {
    const hs = ridgeHeights(m.seed, 0.54, m.mirror), pos: number[] = [], col: number[] = [], idx: number[] = []
    const base = new THREE.Color(PAL.ridges[layer]), foot = base.clone().lerp(new THREE.Color(PAL.haze), 0.45), snow = new THREE.Color('#e9dcea')
    hs.forEach((h, i) => {
      const a = (i / (hs.length - 1)) * Math.PI * 2, top = layer === 0 && h > 0.7 ? base.clone().lerp(snow, (h - 0.7) * 1.6) : base
      pos.push(Math.cos(a) * m.r, -200, Math.sin(a) * m.r, Math.cos(a) * m.r, 140 + h * m.h, Math.sin(a) * m.r)
      col.push(foot.r, foot.g, foot.b, top.r, top.g, top.b)
    })
    for (let i = 0; i < hs.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx)
    scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })))
  })
  const stars = new Float32Array(220 * 3)
  for (let i = 0; i < 220; i++) { const a = rand() * Math.PI * 2, e = 0.4 + rand() * 1.1; stars.set([Math.cos(a) * Math.cos(e) * 6000, Math.sin(e) * 6000, Math.sin(a) * Math.cos(e) * 6000], i * 3) }
  const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.BufferAttribute(stars, 3))
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#fff6e8', size: 2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.75 })))
  const moon = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 20), new THREE.MeshBasicMaterial({ color: '#f6ecdc', fog: false }))
  moon.position.set(-3300, 2900, -3800); scene.add(moon)
  const moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('rgba(255,244,226,0.5)', 'rgba(255,244,226,0)'), fog: false, depthWrite: false, transparent: true }))
  moonGlow.position.copy(moon.position); moonGlow.scale.set(900, 900, 1); scene.add(moonGlow)

  // Houses: real rooms inside (see royaleHouses), a stone foot, beams at the corners, a tiled roof with a ridge, a step, a little roof and
  // a lantern at the door, framed windows with shutters and flower boxes, a chimney with smoke, and firewood by some of them.
  const walls: THREE.BufferGeometry[] = [], roofs: THREE.BufferGeometry[] = [], glow: THREE.BufferGeometry[] = [], gold: THREE.BufferGeometry[] = []
  const halos: number[] = [], chimneys: [number, number, number][] = []
  let homeNumber = 0
  const framed = (x: number, y: number, z: number, rot: number, ww: number, hh: number, flowers: boolean) => {
    const nx = Math.sin(rot), nz = Math.cos(rot), rx = Math.cos(rot), rz = -Math.sin(rot)
    const bar = (bw: number, bh: number, along: number, yy: number, out = 1.2, depth = 2.5, color: string = PAL.trunk) => { const g = new THREE.BoxGeometry(bw, bh, depth); g.rotateY(rot); walls.push(tint(at(g, x + rx * along + nx * out, yy, z + rz * along + nz * out), color)) }
    bar(ww + 6, 3, 0, y + hh / 2 + 1.5); bar(ww + 8, 3, 0, y - hh / 2 - 1.5, 2.2, 5); bar(3, hh, -ww / 2 - 1.5, y); bar(3, hh, ww / 2 + 1.5, y)
    for (const sd of [-1, 1]) bar(8, hh + 2, sd * (ww / 2 + 7), y, 1.6, 2, '#7a4a3a')
    if (flowers) {
      bar(ww + 4, 6, 0, y - hh / 2 - 7, 4, 7, '#6e4a36')
      for (let i = 0; i < 4; i++) { const f = new THREE.SphereGeometry(2.4, 6, 4); walls.push(tint(at(f, x + rx * (-ww / 2 + 3 + i * (ww - 6) / 3) + nx * 4.5, y - hh / 2 - 3, z + rz * (-ww / 2 + 3 + i * (ww - 6) / 3) + nz * 4.5), i % 2 ? '#e0607a' : '#f2b13a')) }
    }
  }
  const put = (color: string, x: number, y: number, z: number, bw: number, bh: number, bd: number) => { walls.push(tint(at(new THREE.BoxGeometry(bw, bh, bd), x, y, z), color)) }
  const lamp = (x: number, y: number, z: number) => { put(PAL.trunk, x, y + 5, z, 1.5, 4, 1.5); glow.push(at(new THREE.BoxGeometry(7, 5, 7), x, y, z)); halos.push(x, y - 2, z) }
  for (const b of w.boxes) {
    if (b.kind === 'house') {
      const home = b.home!, door = home.doors[0], south = b.z + b.hd
      drawHome(put, lamp, b, homeNumber++)
      // The stone foot runs round the outside and leaves the doorway free.
      put(PAL.stone, b.x, 4, b.z - b.hd - 1.5, b.hw * 2 + 8, 8, 3)
      for (const s of [-1, 1]) {
        put(PAL.stone, b.x + s * (b.hw + 1.5), 4, b.z, 3, 8, b.hd * 2 + 2)
        const edge = door.x + s * 26, end = b.x + s * (b.hw + 3); put(PAL.stone, (edge + end) / 2, 4, south + 1.5, Math.abs(end - edge), 8, 3)
      }
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(PAL.trunk, b.x + sx * (b.hw - 2), b.h / 2, b.z + sz * (b.hd - 2), 7, b.h, 7)
      for (let y = HOUSE_HEIGHT; y <= b.h; y += HOUSE_HEIGHT) for (const s of [-1, 1]) { put(PAL.trunk, b.x, y - 3, b.z + s * b.hd, b.hw * 2 + 3, 6, 3); put(PAL.trunk, b.x + s * b.hw, y - 3, b.z, 3, 6, b.hd * 2 + 3) }
      const r = tiledRoof(b, b.h, 12, PAL.roofs[b.roof])
      roofs.push(...r.tiles); walls.push(tint(r.ends, PAL.wall))
      const fz = b.z + b.hd
      put(PAL.trunk, door.x, 80, fz + 1, 54, 4, 5)
      for (const sd of [-1, 1]) put(PAL.trunk, door.x + sd * 24, 39, fz + 1, 4, 78, 5)
      put(PAL.stone, door.x, 0.8, fz + 9, 56, 1.6, 16)
      roofs.push(tint(at(new THREE.BoxGeometry(64, 4, 22), door.x, 85, fz + 10), PAL.roofs[b.roof]))
      glow.push(at(new THREE.BoxGeometry(6, 9, 6), door.x + 33, 62, fz + 6)); halos.push(door.x + 33, 62, fz + 10)
      for (const v of home.windows) framed(v.x + v.nx * 5, v.y + windowHole.middle, v.z + v.nz * 5, Math.atan2(v.nx, v.nz), windowHole.wide, windowHole.high, v.nz > 0)
      const cx = r.alongX ? b.x + r.len * 0.25 : b.x - b.hw * 0.4, cz = r.alongX ? b.z - b.hd * 0.4 : b.z + r.len * 0.25, ch = b.h + r.rh * 0.55
      walls.push(tint(at(new THREE.BoxGeometry(14, 46, 14), cx, ch, cz), PAL.stone)); walls.push(tint(at(new THREE.BoxGeometry(18, 4, 18), cx, ch + 23, cz), '#9d8e91'))
      chimneys.push([cx, ch + 26, cz])
      if (rand() < 0.5) {
        // Firewood stacked against the west wall.
        for (let i = 0; i < 9; i++) { const log = new THREE.CylinderGeometry(3, 3, 24, 7); log.rotateX(Math.PI / 2); walls.push(tint(at(log, b.x - b.hw - 5, 3 + Math.floor(i / 3) * 6, b.z - 10 + (i % 3) * 6.5 + (Math.floor(i / 3) % 2) * 3), i % 2 ? '#8a5a3c' : '#a06b47')) }
      }
    } else if (b.kind === 'wall') {
      walls.push(tint(at(new THREE.BoxGeometry(b.hw * 2, b.h, b.hd * 2), b.x, b.h / 2, b.z), '#b8a8a6'))
      walls.push(tint(at(new THREE.BoxGeometry(b.hw * 2 + 6, 6, b.hd * 2 + 6), b.x, b.h + 3, b.z), PAL.stone))
      // Courses of stone along the wall.
      for (let y = 18; y < b.h; y += 18) walls.push(tint(at(new THREE.BoxGeometry(b.hw * 2 + 1.5, 1.6, b.hd * 2 + 1.5), b.x, y, b.z), '#a39392'))
    } else buildPagoda(b.x, b.z, walls, gold, glow, halos)
  }
  // Walls get a little darker toward the ground, as if the corners were shaded.
  const wallGeo = join(walls), wp = wallGeo.attributes.position, wc = wallGeo.attributes.color
  for (let i = 0; i < wp.count; i++) { const k = 0.64 + 0.36 * smooth(0, 60, wp.getY(i)); wc.setXYZ(i, wc.getX(i) * k, wc.getY(i) * k, wc.getZ(i) * k) }
  const vc = new THREE.MeshLambertMaterial({ vertexColors: true })
  scene.add(lit(new THREE.Mesh(wallGeo, vc)))
  scene.add(lit(new THREE.Mesh(join(roofs), new THREE.MeshLambertMaterial({ vertexColors: true }))))
  scene.add(lit(new THREE.Mesh(join(gold), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.55, roughness: 0.32, side: THREE.DoubleSide }))))
  // Lit windows are brighter than white, so they glow.
  scene.add(new THREE.Mesh(join(glow), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd68a').multiplyScalar(1.9), fog: false })))
  const haloGeo = new THREE.BufferGeometry(); haloGeo.setAttribute('position', new THREE.Float32BufferAttribute(halos, 3))
  scene.add(new THREE.Points(haloGeo, new THREE.PointsMaterial({ map: softDot('rgba(255,210,140,0.7)', 'rgba(255,210,140,0)'), size: 46, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })))

  // Prayer flags on four ropes from the top of the pagoda to poles. They flutter.
  const temple = w.boxes.find((b) => b.kind === 'pagoda')!, flags: THREE.BufferGeometry[] = [], poles: THREE.BufferGeometry[] = [], ropes: number[] = []
  for (const [dx, dz] of [[-232, -236], [232, -236], [-232, 236], [232, 236]]) {
    const px = temple.x + dx, pz = temple.z + dz
    poles.push(tint(at(new THREE.CylinderGeometry(2.5, 3.5, 96, 8), px, 48, pz), PAL.trunk))
    const n = 22
    let last = [temple.x, 345, temple.z]
    for (let i = 1; i <= n; i++) {
      const t = i / n, x = temple.x + dx * t, z = temple.z + dz * t, y = 345 + (96 - 345) * t - Math.sin(t * Math.PI) * 30
      ropes.push(...last, x, y, z); last = [x, y, z]
      if (i === n) continue
      const g = new THREE.PlaneGeometry(13, 17, 2, 1); g.translate(0, -8.5, 0); g.rotateY(Math.atan2(-dz, dx)); flags.push(tint(at(g, x, y, z), PAL.flags[i % PAL.flags.length]))
    }
  }
  scene.add(lit(new THREE.Mesh(join(poles), vc)))
  const ropeGeo = new THREE.BufferGeometry(); ropeGeo.setAttribute('position', new THREE.Float32BufferAttribute(ropes, 3))
  scene.add(new THREE.LineSegments(ropeGeo, new THREE.LineBasicMaterial({ color: '#5a4a44' })))
  scene.add(new THREE.Mesh(join(flags), sway(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), time, 0.008, 0)))

  // Trees, rocks, bushes, marigolds and grass are copies of one shape each, and they sway a little.
  const dummy = new THREE.Object3D(), col = new THREE.Color()
  const round = w.discs.filter((d) => d.kind === 'tree'), pines = w.discs.filter((d) => d.kind === 'pine'), rocks = w.discs.filter((d) => d.kind === 'rock')
  const place = (mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, s: number, sy = s, ry = rand() * 6) => { dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.set(s, sy, s); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix) }
  const trunkGeo = join([
    shade(new THREE.CylinderGeometry(4, 7.5, 128, 8).translate(0, 64, 0), '#5e3426', PAL.trunk, 0, 120, rand),
    shade(new THREE.CylinderGeometry(1.8, 3, 34, 6).rotateZ(0.9).translate(13, 104, 0), '#6e3d2c', PAL.trunk, 90, 120, rand),
    shade(new THREE.CylinderGeometry(1.6, 2.8, 30, 6).rotateZ(-0.8).rotateY(2).translate(-8, 112, 8), '#6e3d2c', PAL.trunk, 90, 120, rand),
  ])
  const leafGeo = join([lump(38, 2, 0.13, 1).translate(0, 122, 0), lump(28, 2, 0.15, 2).translate(20, 134, 8), lump(27, 2, 0.15, 3).translate(-17, 138, -10), lump(24, 2, 0.15, 4).translate(5, 157, -3), lump(20, 2, 0.15, 5).translate(-6, 110, 18)])
  shade(leafGeo, '#3f5a45', '#8aa67a', 95, 175, rand, 0.06)
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), round.length)
  const leaves = new THREE.InstancedMesh(leafGeo, sway(new THREE.MeshLambertMaterial({ vertexColors: true }), time, 0.035, 95), round.length)
  round.forEach((t, i) => { const s = t.r / 17, ry = rand() * 6; place(trunks, i, t.x, 0, t.z, s, s, ry); place(leaves, i, t.x, 0, t.z, s, s, ry); leaves.setColorAt(i, col.setRGB(1, 1, 1).offsetHSL((rand() - 0.5) * 0.03, 0, (rand() - 0.5) * 0.08)) })
  const pineParts: THREE.BufferGeometry[] = [shade(new THREE.CylinderGeometry(3.5, 6, 60, 7).translate(0, 30, 0), '#4e2c22', PAL.trunk, 0, 60, rand)]
  for (let k = 0; k < 5; k++) {
    let cone: THREE.BufferGeometry = new THREE.ConeGeometry(52 - k * 9, 74, 11, 3)
    cone.deleteAttribute('uv'); cone.deleteAttribute('normal'); cone = mergeVertices(cone)
    const p = cone.attributes.position
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 30) { const j = 1 + (Math.sin(i * 12.9898 + k) * 0.5) * 0.18; p.setX(i, p.getX(i) * j); p.setZ(i, p.getZ(i) * j); p.setY(i, y - Math.abs(Math.sin(i * 3.1)) * 6) } }
    cone.computeVertexNormals(); cone.translate(0, 64 + k * 40, 0)
    pineParts.push(shade(cone, '#2f4a3a', '#6d8a68', 30 + k * 40, 100 + k * 40, rand, 0.07))
  }
  const pinesMesh = new THREE.InstancedMesh(join(pineParts), sway(new THREE.MeshLambertMaterial({ vertexColors: true }), time, 0.012, 60), pines.length)
  pines.forEach((t, i) => { place(pinesMesh, i, t.x, 0, t.z, 0.85 + rand() * 0.3); pinesMesh.setColorAt(i, col.setRGB(1, 1, 1).offsetHSL(0, 0, (rand() - 0.5) * 0.08)) })
  scene.add(lit(trunks), lit(leaves), lit(pinesMesh))
  const rockGeo = shade(lump(1, 2, 0.22, 7), '#8f8288', '#d3c6c4', -0.6, 0.9, rand, 0.05)
  const rc = rockGeo.attributes.color, rpos = rockGeo.attributes.position, moss = new THREE.Color('#6f8a5c')
  for (let i = 0; i < rpos.count; i++) if (rpos.getY(i) > 0.55) { const k = smooth(0.55, 0.95, rpos.getY(i)) * 0.7; rc.setXYZ(i, rc.getX(i) + (moss.r - rc.getX(i)) * k, rc.getY(i) + (moss.g - rc.getY(i)) * k, rc.getZ(i) + (moss.b - rc.getZ(i)) * k) }
  const stones = new THREE.InstancedMesh(rockGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), rocks.length * 4)
  rocks.forEach((r, i) => {
    dummy.position.set(r.x, 26, r.z); dummy.rotation.set(rand() * 0.4, rand() * 6, rand() * 0.4); dummy.scale.set(r.r * 1.05, 48, r.r * 1.05); dummy.updateMatrix(); stones.setMatrixAt(i * 4, dummy.matrix)
    for (let k = 1; k < 4; k++) { const a = rand() * Math.PI * 2, d = r.r + 8 + rand() * 10, s = 4 + rand() * 5; dummy.position.set(r.x + Math.cos(a) * d, s * 0.4, r.z + Math.sin(a) * d); dummy.rotation.set(rand(), rand() * 6, rand()); dummy.scale.set(s, s * 0.7, s); dummy.updateMatrix(); stones.setMatrixAt(i * 4 + k, dummy.matrix) }
  })
  scene.add(lit(stones))
  const bushGeo = join([lump(1, 2, 0.14, 11).scale(1, 0.75, 1).translate(0, 0.5, 0), lump(0.7, 2, 0.16, 12).translate(0.6, 0.45, 0.25), lump(0.65, 2, 0.16, 13).translate(-0.55, 0.4, -0.3), lump(0.55, 2, 0.16, 14).translate(0.1, 0.95, -0.2)])
  shade(bushGeo, '#3e5a3c', '#86a477', 0, 1.3, rand, 0.06)
  const bushMat = sway(new THREE.MeshLambertMaterial({ vertexColors: true }), time, 0.6, 0.6)
  const bushes = new THREE.InstancedMesh(bushGeo, bushMat, Math.max(1, w.bushes.length))
  const bushMatrix: THREE.Matrix4[] = []
  w.bushes.forEach((b, i) => {
    dummy.position.set(b.x, 0, b.z); dummy.rotation.set(0, rand() * 6, 0); dummy.scale.set(b.r, 27, b.r); dummy.updateMatrix()
    bushMatrix.push(dummy.matrix.clone()); bushes.setMatrixAt(i, dummy.matrix); bushes.setColorAt(i, col.setRGB(1, 1, 1).offsetHSL((rand() - 0.5) * 0.03, 0, (rand() - 0.5) * 0.08))
  })
  scene.add(lit(bushes))
  // The bush you hide in turns see-through.
  const ghost = new THREE.Mesh(bushGeo, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.32, depthWrite: false }))
  ghost.visible = false; ghost.matrixAutoUpdate = false; scene.add(ghost)
  const bloomGeo = join([shade(new THREE.CylinderGeometry(0.12, 0.15, 3.2, 4).translate(0, -1.6, 0), '#3d6a2c', '#4f7a36', -3, 0, rand), ...[0, 1, 2, 3, 4, 5].map((k) => tint(new THREE.SphereGeometry(0.62, 6, 4).scale(1, 0.55, 1).translate(Math.cos(k) * 0.55, 0.1 + (k % 2) * 0.15, Math.sin(k) * 0.55), k % 2 ? '#f2a23a' : '#e5862a'))])
  const blooms = new THREE.InstancedMesh(bloomGeo, sway(new THREE.MeshLambertMaterial({ vertexColors: true }), time, 0.25, -3), w.flowers.length)
  w.flowers.forEach((f, i) => { place(blooms, i, f.x, 10, f.z, f.r * 0.62); blooms.setColorAt(i, col.setRGB(1, 1, 1).offsetHSL((rand() - 0.5) * 0.04, 0, (rand() - 0.5) * 0.12)) })
  scene.add(blooms)
  // Grass: tufts of thin blades, darker at the root, everywhere except on paths, paving, beaches and water.
  const paved = (x: number, z: number) => (x > -250 && x < 250 && z > -270 && z < 240) || (x > 440 && x < 880 && z > 460 && z < 880)
  const tuftAt: [number, number][] = []
  for (let k = 0; k < 14000 && tuftAt.length < 5200; k++) {
    const x = (rand() * 2 - 1) * (LAND - 40), z = (rand() * 2 - 1) * (LAND - 40)
    const ax = Math.max(Math.abs(x) - (LAND - CORNER), 0), az = Math.max(Math.abs(z) - (LAND - CORNER), 0)
    if (ax * ax + az * az > (CORNER - 40) ** 2 || paved(x, z)) continue
    if (w.paths.some((line) => line.some((p, i) => i > 0 && segDist(x, z, line[i - 1], p) < 26))) continue
    if (w.boxes.some((b) => Math.abs(x - b.x) < b.hw + 8 && Math.abs(z - b.z) < b.hd + 8) || w.discs.some((d) => Math.hypot(x - d.x, z - d.z) < d.r + 16)) continue
    tuftAt.push([x, z])
  }
  const blade: number[] = [], bladeCol: number[] = [], root = new THREE.Color('#55633f'), tip = new THREE.Color('#b3b884')
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + k, r = 1.5 + (k % 3), h = 9 + (k % 4) * 2.5, lean = 3 + (k % 2) * 2, cx = Math.cos(a) * r, cz = Math.sin(a) * r, px = -Math.sin(a) * 0.9, pz = Math.cos(a) * 0.9
    blade.push(cx - px, 0, cz - pz, cx + px, 0, cz + pz, cx + Math.cos(a) * lean, h, cz + Math.sin(a) * lean)
    bladeCol.push(root.r, root.g, root.b, root.r, root.g, root.b, tip.r, tip.g, tip.b)
  }
  const bladeGeo = new THREE.BufferGeometry(); bladeGeo.setAttribute('position', new THREE.Float32BufferAttribute(blade, 3)); bladeGeo.setAttribute('color', new THREE.Float32BufferAttribute(bladeCol, 3)); bladeGeo.computeVertexNormals()
  const tufts = new THREE.InstancedMesh(bladeGeo, sway(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), time, 0.22, 0), Math.max(1, tuftAt.length))
  tuftAt.forEach(([x, z], i) => { place(tufts, i, x, 0, z, 0.8 + rand() * 0.8); tufts.setColorAt(i, col.setRGB(1, 1, 1).offsetHSL((rand() - 0.5) * 0.04, 0, (rand() - 0.5) * 0.12)) })
  tufts.receiveShadow = true; scene.add(tufts)

  // Smoke from the chimneys, and warm specks of dust that drift in the evening air around you.
  const PUFFS = 7, smokePos = new Float32Array(chimneys.length * PUFFS * 3), smokeCol = new Float32Array(chimneys.length * PUFFS * 4)
  const smokeGeo = new THREE.BufferGeometry(); smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3)); smokeGeo.setAttribute('color', new THREE.BufferAttribute(smokeCol, 4))
  const smoke = new THREE.Points(smokeGeo, new THREE.PointsMaterial({ map: softDot('rgba(255,255,255,0.9)', 'rgba(255,255,255,0)'), size: 38, vertexColors: true, transparent: true, depthWrite: false }))
  smoke.frustumCulled = false; scene.add(smoke)
  const DUST = 140, dustPos = new Float32Array(DUST * 3), dustCol = new Float32Array(DUST * 4), dustSeed = Array.from({ length: DUST }, () => [rand() * 2 - 1, rand() * 2 - 1, rand(), rand() * 6])
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3)); dustGeo.setAttribute('color', new THREE.BufferAttribute(dustCol, 4))
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ map: softDot('rgba(255,236,190,1)', 'rgba(255,236,190,0)'), size: 5, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  dust.frustumCulled = false; scene.add(dust)

  let hiddenIn = -1
  return {
    update(dt: number, px: number, pz: number) {
      time.value += dt
      const t = time.value
      ;(foam.material as THREE.MeshBasicMaterial).opacity = 0.36 + Math.sin(t * 1.3) * 0.14
      seaRipples.offset.set(t * 0.012, t * 0.007); lakeRipples.offset.set(t * 0.02, -t * 0.013)
      for (const c of clouds) { c.position.x += dt * 12; if (c.position.x > 4800) c.position.x = -4800 }
      chimneys.forEach(([x, y, z], c) => {
        for (let k = 0; k < PUFFS; k++) {
          const ph = (t * 0.18 + k / PUFFS + c * 0.13) % 1, i = c * PUFFS + k
          smokePos.set([x + ph * 28 + Math.sin(t + k) * 4, y + ph * 140, z + ph * 12], i * 3)
          smokeCol.set([0.86, 0.8, 0.82, Math.sin(ph * Math.PI) * 0.32], i * 4)
        }
      })
      smokeGeo.attributes.position.needsUpdate = true; smokeGeo.attributes.color.needsUpdate = true
      dustSeed.forEach(([sx, sz, sy, sp], i) => {
        const x = px + sx * 420 + Math.sin(t * 0.3 + sp) * 30, z = pz + sz * 420 + Math.cos(t * 0.25 + sp) * 30
        dustPos.set([x, 12 + sy * 90 + Math.sin(t * 0.5 + sp) * 10, z], i * 3)
        dustCol.set([1, 0.9, 0.7, 0.25 + 0.6 * Math.max(0, Math.sin(t * 1.5 + sp * 3))], i * 4)
      })
      dustGeo.attributes.position.needsUpdate = true; dustGeo.attributes.color.needsUpdate = true
    },
    /** Makes the bush with this index see-through, or none with -1. */
    hideIn(i: number) {
      if (i === hiddenIn) return
      if (hiddenIn >= 0) bushes.setMatrixAt(hiddenIn, bushMatrix[hiddenIn])
      hiddenIn = i
      if (i >= 0) { bushes.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); ghost.matrix.copy(bushMatrix[i]) }
      ghost.visible = i >= 0; bushes.instanceMatrix.needsUpdate = true
    },
  }
}

/** The pagoda: a stone base, three floors that get smaller, curled roofs with gold edges and bells, doors, lit windows and a gold point on top. */
function buildPagoda(cx: number, cz: number, walls: THREE.BufferGeometry[], gold: THREE.BufferGeometry[], glow: THREE.BufferGeometry[], halos: number[]) {
  walls.push(tint(at(new THREE.BoxGeometry(180, 14, 180), cx, 7, cz), PAL.stone))
  // Stone steps up to each door.
  for (let side = 0; side < 4; side++) for (let s = 0; s < 3; s++) {
    const g = side % 2 ? new THREE.BoxGeometry(12, 4.6, 52) : new THREE.BoxGeometry(52, 4.6, 12), off = 90 + 6 + (2 - s) * 10
    const [x, z] = side === 0 ? [0, off] : side === 1 ? [off, 0] : side === 2 ? [0, -off] : [-off, 0]
    walls.push(tint(at(g, cx + x, 2.3 + s * 4.6, cz + z), s % 2 ? '#b7a7aa' : PAL.stone))
  }
  const floors = [{ y: 14, ww: 164, wh: 88, edge: 372, curl: 15, posts: 4 }, { y: 142, ww: 112, wh: 46, edge: 270, curl: 12, posts: 2 }, { y: 222, ww: 72, wh: 36, edge: 179, curl: 9, posts: 2 }]
  floors.forEach((f, k) => {
    const h = f.ww / 2, top = f.y + f.wh, inner = k < 2 ? floors[k + 1].ww : 18
    walls.push(tint(at(new THREE.BoxGeometry(f.ww, f.wh, f.ww), cx, f.y + f.wh / 2, cz), PAL.wall))
    walls.push(tint(at(new THREE.BoxGeometry(f.ww + 4, 6, f.ww + 4), cx, top - 3, cz), '#a84a33'))
    // Round posts on every side, and small carved blocks under the roof.
    for (let side = 0; side < 4; side++) for (let i = 0; i < f.posts; i++) {
      const u = -h + (i / (f.posts - 1)) * f.ww, [x, z] = side === 0 ? [u, h + 2] : side === 1 ? [h + 2, u] : side === 2 ? [u, -h - 2] : [-h - 2, u]
      walls.push(tint(at(new THREE.CylinderGeometry(4, 4.6, f.wh, 12), cx + x, f.y + f.wh / 2, cz + z), PAL.trunk))
      walls.push(tint(at(new THREE.BoxGeometry(12, 8, 12), cx + x, top - 2, cz + z), '#7a3c2c'))
      walls.push(tint(at(new THREE.CylinderGeometry(6, 6, 4, 12), cx + x, f.y + 2, cz + z), PAL.stone))
    }
    gold.push(pagodaRoof(cx, cz, top, f.edge, inner, f.curl))
    // Rafters stick out under the roof, and a small gold bell hangs from every corner.
    for (let side = 0; side < 4; side++) for (let i = 0; i < 8; i++) {
      const u = (-0.5 + (i + 0.5) / 8) * f.ww, len = (f.edge - f.ww) / 2, g = new THREE.BoxGeometry(4, 4, len)
      if (side % 2) g.rotateY(Math.PI / 2)
      const off = h + len / 2, [x, z] = side === 0 ? [u, off] : side === 1 ? [off, u] : side === 2 ? [u, -off] : [-off, u]
      walls.push(tint(at(g, cx + x, top - 3, cz + z), PAL.trunk))
    }
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const bx = cx + sx * f.edge * 0.47, bz = cz + sz * f.edge * 0.47, by = top + f.curl - 12
      gold.push(tint(at(new THREE.SphereGeometry(4.5, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), bx, by, bz), PAL.gold))
      gold.push(tint(at(new THREE.CylinderGeometry(0.5, 0.5, 8, 4), bx, by + 6, bz), PAL.gold))
    }
    for (let side = 0; side < 4; side++) {
      const rot = [0, Math.PI / 2, Math.PI, -Math.PI / 2][side], ox = Math.sin(rot) * (h + 1.5), oz = Math.cos(rot) * (h + 1.5), rx = Math.cos(rot), rz = -Math.sin(rot)
      const plate = (wd: number, ht: number, along: number, y: number) => { const g = new THREE.PlaneGeometry(wd, ht); g.rotateY(rot); glow.push(at(g, cx + ox + rx * along, y, cz + oz + rz * along)); halos.push(cx + ox * 1.06 + rx * along, y, cz + oz * 1.06 + rz * along) }
      if (k === 0) {
        // A double wooden door with gold studs, and a lit window with a lattice on each side.
        for (const s of [-1, 1]) {
          const d = new THREE.BoxGeometry(17, 56, 3); d.rotateY(rot); walls.push(tint(at(d, cx + ox + rx * s * 9.5, f.y + 28, cz + oz + rz * s * 9.5), '#6a3b2a'))
          for (let r = 0; r < 4; r++) for (const c of [-4, 4]) gold.push(tint(at(new THREE.SphereGeometry(1.3, 8, 6), cx + ox * 1.03 + rx * (s * 9.5 + c), f.y + 10 + r * 13, cz + oz * 1.03 + rz * (s * 9.5 + c)), PAL.gold))
          plate(24, 30, s * 50, f.y + 50)
          for (const lx of [-6, 0, 6]) { const bar = new THREE.BoxGeometry(1.5, 30, 1.5); bar.rotateY(rot); walls.push(tint(at(bar, cx + ox * 1.02 + rx * (s * 50 + lx), f.y + 50, cz + oz * 1.02 + rz * (s * 50 + lx)), PAL.trunk)) }
          for (const ly of [-7, 7]) { const cross = new THREE.BoxGeometry(24, 1.5, 1.5); cross.rotateY(rot); walls.push(tint(at(cross, cx + ox * 1.02 + rx * s * 50, f.y + 50 + ly, cz + oz * 1.02 + rz * s * 50), PAL.trunk)) }
          const frame = new THREE.BoxGeometry(30, 36, 2); frame.rotateY(rot); walls.push(tint(at(frame, cx + ox * 0.995 + rx * s * 50, f.y + 50, cz + oz * 0.995 + rz * s * 50), '#7a3c2c'))
        }
        const lintel = new THREE.BoxGeometry(44, 6, 5); lintel.rotateY(rot); gold.push(tint(at(lintel, cx + ox * 1.03, f.y + 60, cz + oz * 1.03), PAL.gold))
      } else plate(f.ww * 0.28, f.wh * 0.5, 0, f.y + f.wh * 0.55)
    }
  })
  // On top, a gold point with rings that get smaller.
  for (let i = 0; i < 6; i++) { const r = 14 * (1 - i * 0.14); gold.push(tint(at(new THREE.CylinderGeometry(r * 0.85, r, 8, 16), cx, 299 + i * 10 + 4, cz), PAL.gold)); gold.push(tint(at(new THREE.TorusGeometry(r * 0.95, 1.2, 6, 16).rotateX(Math.PI / 2), cx, 299 + i * 10 + 8, cz), PAL.gold)) }
  gold.push(tint(at(new THREE.ConeGeometry(4, 18, 12), cx, 299 + 60 + 9, cz), PAL.gold))
  gold.push(tint(at(new THREE.SphereGeometry(3.5, 12, 8), cx, 299 + 60 + 20, cz), PAL.gold))
}

/** Places a shape and colours it, ready to be joined with others into one. */
function part(g: THREE.BufferGeometry, color: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)))
  return tint(g, color)
}
/** Everyone shares one material; their colours live in the shapes. That keeps a crowd cheap to draw. */
let shared: { body: THREE.MeshStandardMaterial; shadow: THREE.MeshBasicMaterial } | null = null
const people = () => shared ??= {
  body: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.04 }),
  shadow: new THREE.MeshBasicMaterial({ map: softDot('rgba(26,16,32,0.55)', 'rgba(26,16,32,0)'), transparent: true, depthWrite: false }),
}

/**
 * A rounded person: face, hair, jacket with a collar and belt, trousers, boots and a backpack with a rolled blanket.
 * Both hands hold the gun. Each moving part is one shape, so a person is six draw calls.
 */
export function makePerson(jacket: string, look: { skin?: string; hair?: string; hat?: string | null; trousers?: string } = {}) {
  const g = new THREE.Group()
  const skin = look.skin ?? '#d9a47e', hairC = look.hair ?? '#2b2a33', trousers = look.trousers ?? '#3a3346', boots = '#2b2321', dark = `#${new THREE.Color(jacket).multiplyScalar(0.7).getHexString()}`
  const mesh = (parts: THREE.BufferGeometry[]) => { const m = new THREE.Mesh(join(parts), people().body); m.receiveShadow = true; return m }
  const hip = (x: number) => {
    const leg = new THREE.Group(); leg.position.set(x, 30, 0)
    leg.add(mesh([part(new THREE.CapsuleGeometry(5.6, 15, 6, 12), trousers, 0, -12.5), part(new THREE.CylinderGeometry(5.4, 5.4, 3, 12), boots, 0, -23), part(new THREE.CapsuleGeometry(4.6, 7, 4, 10), boots, 0, -26, -2.5, Math.PI / 2)]))
    return leg
  }
  const legL = hip(-6.5), legR = hip(6.5)
  const upper = new THREE.Group(); upper.position.y = 30
  upper.add(mesh([
    part(new THREE.CapsuleGeometry(12, 10, 8, 18), jacket, 0, 14, 0, 0, 0, 0, 1, 1, 0.86),
    part(new THREE.CylinderGeometry(11.6, 11.6, 3.2, 18), '#3a2a24', 0, 5, 0, 0, 0, 0, 1, 1, 0.88),
    part(new THREE.BoxGeometry(4, 3.4, 1), PAL.gold, 0, 5, -10.4),
    part(new THREE.TorusGeometry(6.4, 2.4, 8, 18), dark, 0, 25.5, 0, Math.PI / 2),
    part(new THREE.CylinderGeometry(3.6, 4, 5, 10), skin, 0, 26),
    part(new THREE.CapsuleGeometry(7, 9, 4, 10), '#6b4f3a', 0, 15, 12, 0, 0, 0, 1.25, 1, 0.65),
    part(new THREE.BoxGeometry(14, 2, 8), '#5a4030', 0, 23, 12),
    part(new THREE.CapsuleGeometry(4.4, 16, 4, 12), '#a8584a', 0, 28, 13, 0, 0, Math.PI / 2),
    part(new THREE.TorusGeometry(4.6, 0.6, 4, 12), '#3a2a24', -4, 28, 13, 0, Math.PI / 2),
    part(new THREE.CapsuleGeometry(3.6, 15, 4, 10), jacket, 9, 19, -6, Math.PI / 2.3, 0, 0.35),
    part(new THREE.CapsuleGeometry(3.6, 18, 4, 10), jacket, -4, 18, -12, Math.PI / 2.2, 0, -0.75),
  ]))
  const head = new THREE.Group(); head.position.y = 33
  const headParts = [
    part(new THREE.SphereGeometry(9.5, 24, 18), skin),
    part(new THREE.SphereGeometry(9.95, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), hairC, 0, 0.6, 0, 0.28),
    part(new THREE.SphereGeometry(1.3, 10, 8), '#15151a', -3.4, 1.5, -8.7), part(new THREE.SphereGeometry(1.3, 10, 8), '#15151a', 3.4, 1.5, -8.7),
    part(new THREE.BoxGeometry(3.2, 0.8, 1), hairC, -3.4, 3.8, -8.9), part(new THREE.BoxGeometry(3.2, 0.8, 1), hairC, 3.4, 3.8, -8.9),
    part(new THREE.SphereGeometry(1.7, 10, 8), skin, 0, -0.6, -9.6),
    part(new THREE.SphereGeometry(2, 8, 6), skin, -9.4, 0, 0, 0, 0, 0, 1, 1, 0.6), part(new THREE.SphereGeometry(2, 8, 6), skin, 9.4, 0, 0, 0, 0, 0, 1, 1, 0.6),
  ]
  if (look.hat) headParts.push(
    part(new THREE.SphereGeometry(10.4, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.1), look.hat, 0, 1),
    part(new THREE.TorusGeometry(10.1, 1.4, 6, 20), `#${new THREE.Color(look.hat).multiplyScalar(0.75).getHexString()}`, 0, 1.4, 0, Math.PI / 2),
    part(new THREE.SphereGeometry(3, 10, 8), '#f4efe6', 0, 12),
  )
  head.add(mesh(headParts))
  // The gun, held with both hands. It kicks back when it shoots.
  const gun = new THREE.Group(); gun.position.set(4, 16, -14)
  gun.add(mesh([
    part(new THREE.BoxGeometry(4.5, 6, 18), '#2a2630', 0, 0, -2), part(new THREE.CylinderGeometry(1.4, 1.4, 10, 10), '#2a2630', 0, 1.2, -14, Math.PI / 2),
    part(new THREE.BoxGeometry(4, 5, 8), '#6a4632', 0, -1, 9), part(new THREE.BoxGeometry(3.6, 7, 4), '#6a4632', 0, -5, 3, 0.3),
    part(new THREE.SphereGeometry(3.2, 12, 8), skin, 1, -3, 5), part(new THREE.SphereGeometry(3.2, 12, 8), skin, -2, -2, -8),
  ]))
  const flash = makeFlash(); flash.position.set(0, 1.2, -22); gun.add(flash)
  upper.add(head, gun)
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(22, 24), people().shadow)
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.8; shadow.scale.setScalar(1.25)
  g.add(legL, legR, upper, shadow)
  g.rotation.order = 'YXZ'
  return { group: g, legL, legR, upper, head, gun, flash, shadow }
}

/**
 * Bends the player after animatePerson: `crouch` and `prone` go from 0 to 1, `y` is the height of the feet, `floor` the height of what is under them, and `reload` runs from 0 to 1 while a reload lasts.
 * Lying down turns the whole body forward, and the head and gun back up to face ahead.
 */
export function posePerson(p: ReturnType<typeof makePerson>, crouch: number, prone: number, y: number, floor: number, reload: number) {
  const low = crouch * (1 - prone), air = Math.min(1, Math.max(0, y - floor) / 20), flat = prone * Math.PI / 2
  p.group.rotation.x = -flat; p.group.position.y = y + prone * 13
  p.group.position.x += Math.sin(p.group.rotation.y) * prone * 32; p.group.position.z += Math.cos(p.group.rotation.y) * prone * 32
  for (const leg of [p.legL, p.legR]) { leg.position.y = 30 - low * 12; leg.scale.y = 1 - low * 0.4 }
  p.legL.rotation.x += air * 0.5; p.legR.rotation.x -= air * 0.35
  p.upper.position.y -= low * 12; p.upper.rotation.x -= low * 0.18
  p.head.rotation.x = flat * 0.8 + low * 0.18
  p.gun.position.y = 16 + prone * 14; p.gun.rotation.x += flat - Math.sin(reload * Math.PI) * 0.7
  p.shadow.visible = prone < 0.5; p.shadow.position.y = 0.8 - (y - floor)
}

let flashLook: { geo: THREE.BufferGeometry; mat: THREE.Material } | undefined
/** The flash at the end of a gun. Hidden until a shot. */
function makeFlash() {
  flashLook ??= { geo: new THREE.OctahedronGeometry(3.4, 0).scale(1, 1, 2.2), mat: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd28a').multiplyScalar(2), transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }) }
  const m = new THREE.Mesh(flashLook.geo, flashLook.mat); m.visible = false
  return m
}

/** Walk, lean, breathe and kick, the same way for the player and the rivals. */
export function animatePerson(p: ReturnType<typeof makePerson>, walk: number, speed: number, max: number, kick: number, t: number, seed: number) {
  const go = Math.min(1, speed / max), ph = walk * 0.07, swing = Math.sin(ph) * 0.75 * go
  p.legL.rotation.x = swing; p.legR.rotation.x = -swing
  p.upper.position.y = 30 + Math.abs(Math.cos(ph)) * 1.6 * go + Math.sin(t * 2.2 + seed) * 0.35 * (1 - go)
  p.upper.rotation.x = -go * 0.12; p.upper.rotation.z = Math.sin(ph) * 0.04 * go
  p.head.rotation.y = Math.sin(t * 0.7 + seed) * 0.12 * (1 - go)
  p.gun.position.z = -14 + kick * 4; p.gun.rotation.x = kick * 0.18
  p.flash.visible = kick > 0.65; p.flash.rotation.z = t * 40
}

/** Different jackets, hair, skin and hats for the rivals, the same each game. */
export function rivalLook(id: number) {
  const skins = ['#d9a47e', '#c68a62', '#a86f4c', '#e3b896', '#8f5c3e'], hairs = ['#2b2a33', '#4a3226', '#1d1b22', '#6b4a33'], hats = ['#c4603f', '#3f5f7d', '#d9a441', '#5f9e6b']
  return { jacket: PAL.jackets[id % PAL.jackets.length], look: { skin: skins[(id * 3) % skins.length], hair: hairs[(id * 7) % hairs.length], hat: id % 3 === 1 ? hats[id % hats.length] : null, trousers: id % 2 ? '#3a3346' : '#4a4038' } }
}

/** A name, the life in percent and a small bar, always facing the camera. */
export function makeTag(name: string) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 72
  const x = c.getContext('2d')!
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace
  let shown = -1
  const draw = (pct: number) => {
    if (pct === shown) return
    shown = pct
    x.clearRect(0, 0, 256, 72); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'
    x.font = '600 30px Figtree, system-ui, sans-serif'; x.lineWidth = 6; x.strokeStyle = 'rgba(18,12,32,0.8)'; x.strokeText(name, 128, 22); x.fillStyle = '#fff'; x.fillText(name, 128, 22)
    x.font = '600 22px Figtree, system-ui, sans-serif'; const t = `${pct}%`; x.strokeText(t, 128, 52); x.fillStyle = pct < 35 ? '#ff8d7f' : '#e8ffe6'; x.fillText(t, 128, 52)
    tex.needsUpdate = true
  }
  draw(100)
  const g = new THREE.Group()
  const label = new THREE.Mesh(new THREE.PlaneGeometry(64, 18), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }))
  const back = new THREE.Mesh(new THREE.PlaneGeometry(40, 4), new THREE.MeshBasicMaterial({ color: '#120c20', transparent: true, opacity: 0.6, depthWrite: false, depthTest: false, fog: false }))
  const fill = new THREE.Mesh(new THREE.PlaneGeometry(38, 2.6), new THREE.MeshBasicMaterial({ color: '#6fa56b', depthWrite: false, depthTest: false, fog: false, toneMapped: false }))
  label.position.y = 10; back.position.y = -2; fill.position.set(0, -2, 0.1)
  fill.geometry.translate(19, 0, 0); fill.position.x = -19
  g.add(label, back, fill)
  g.children.forEach((o) => { (o as THREE.Mesh).renderOrder = 10 })
  return {
    group: g,
    set(hp: number) { const pct = Math.max(0, Math.round(hp)); draw(pct); fill.scale.x = Math.max(0.001, pct / 100); (fill.material as THREE.MeshBasicMaterial).color.set(pct < 35 ? '#d9605a' : '#6fa56b') },
  }
}

/** What `makeLoot` draws: its shape, its colour, and `plain` for things that lie on a floor without a crate and a beam of light. */
export type LootLook = { shape: 'med' | 'gun' | 'ammo' | 'bandage' | 'aid' | 'kit' | 'drink' | 'pills' | 'vest' | 'helmet' | 'pack'; color: string; plain: boolean }

/** The small things found inside houses. */
function smallThing(shape: LootLook['shape'], c: string) {
  const cross = (y: number, k: number, color: string) => [part(new THREE.BoxGeometry(9 * k, 0.8, 3 * k), color, 0, y), part(new THREE.BoxGeometry(3 * k, 0.8, 9 * k), color, 0, y)]
  if (shape === 'ammo') return join([part(new THREE.BoxGeometry(14, 8, 10), '#5d6a48'), part(new THREE.BoxGeometry(14.6, 2, 10.6), c, 0, 1.5), ...[-4, 0, 4].map((x) => part(new THREE.CylinderGeometry(1.1, 1.1, 6, 8), PAL.gold, x, 6.5))])
  if (shape === 'bandage') return join([part(new THREE.CylinderGeometry(5, 5, 7, 18), '#f4efe6'), part(new THREE.CylinderGeometry(1.8, 1.8, 7.4, 12), '#c9b9a4'), part(new THREE.BoxGeometry(6, 6.6, 1), '#e7dccb', 4, 0, 4.4)])
  if (shape === 'aid') return join([part(new THREE.BoxGeometry(16, 9, 11), '#f4efe6'), ...cross(4.8, 0.9, '#d9605a')])
  if (shape === 'kit') return join([part(new THREE.BoxGeometry(21, 12, 15), '#c94b45'), part(new THREE.BoxGeometry(21.6, 1.5, 15.6), '#8f2f2b', 0, 1), ...cross(6.3, 1.1, '#ffffff'), part(new THREE.TorusGeometry(4, 1, 6, 12, Math.PI), '#5a2320', 0, 6)])
  if (shape === 'drink') return join([part(new THREE.CylinderGeometry(3.4, 3.4, 12, 16), '#3f8f5a'), part(new THREE.CylinderGeometry(3.5, 3.5, 3.5, 16), '#f2c15f', 0, 1), part(new THREE.CylinderGeometry(2.9, 3.2, 1, 16), '#c9ced6', 0, 6.3)])
  if (shape === 'pills') return join([part(new THREE.CylinderGeometry(3.6, 3.6, 9, 16), '#d98a3d'), part(new THREE.CylinderGeometry(3.8, 3.8, 3, 16), '#ffffff', 0, 5.5), part(new THREE.CylinderGeometry(3.7, 3.7, 4, 16), '#f4efe6', 0, -0.5)])
  if (shape === 'vest') return join([part(new THREE.CapsuleGeometry(8, 8, 4, 14), '#4a5140', 0, 0, 0, 0, 0, 0, 1.15, 0.9, 0.6), part(new THREE.BoxGeometry(12, 9, 2), c, 0, -1, 5), ...[-5, 5].map((x) => part(new THREE.BoxGeometry(4, 7, 8), '#373d30', x, 9))])
  if (shape === 'helmet') return join([part(new THREE.SphereGeometry(9, 20, 12, 0, Math.PI * 2, 0, Math.PI / 1.9), '#565e49'), part(new THREE.TorusGeometry(8.9, 1, 6, 24), c, 0, 0.3, 0, Math.PI / 2)])
  return join([part(new THREE.CapsuleGeometry(8, 9, 4, 14), '#6b4f3a', 0, 0, 0, 0, 0, 0, 1.1, 1, 0.75), part(new THREE.BoxGeometry(12, 8, 4), c, 0, -3, 6), part(new THREE.CapsuleGeometry(3, 12, 4, 10), '#8a6a4e', 0, 11, 0, 0, 0, Math.PI / 2)])
}

/**
 * Things to pick up float and turn slowly over a wooden crate, in a thin beam of light. The white box has a red cross.
 * Each is three draw calls: the crate, the thing, and the beam.
 */
export function makeLoot(scene: THREE.Scene) {
  const beamGeo = new THREE.CylinderGeometry(2.5, 4, 140, 12, 1, true).translate(0, 70, 0)
  const crateGeo = join([tint(new THREE.BoxGeometry(26, 12, 26).translate(0, 6, 0), '#a0673f'), ...[-1, 1].map((s) => tint(new THREE.BoxGeometry(27, 2.4, 2.4).translate(0, 6, s * 12.6), '#7a4a2e')), ...[-1, 1].map((s) => tint(new THREE.BoxGeometry(2.4, 2.4, 27).translate(s * 12.6, 11, 0), '#7a4a2e'))])
  const medGeo = join([part(new THREE.BoxGeometry(22, 14, 16), '#f4efe6'), part(new THREE.BoxGeometry(13, 1.2, 4), '#d9605a', 0, 7.6), part(new THREE.BoxGeometry(4, 1.2, 13), '#d9605a', 0, 7.6), part(new THREE.TorusGeometry(4, 1, 6, 12, Math.PI), '#d9605a', 0, 7)])
  const guns = new Map<string, THREE.BufferGeometry>()
  const gunGeo = (c: string) => {
    let v = guns.get(c)
    if (!v) { v = join([part(new THREE.BoxGeometry(5, 6, 26), c), part(new THREE.CylinderGeometry(1.2, 1.2, 12, 8), '#2a2630', 0, 1, -18, Math.PI / 2), part(new THREE.BoxGeometry(4, 10, 6), '#6a4632', 0, -6, 4, 0.3), part(new THREE.BoxGeometry(4.4, 7, 10), '#6a4632', 0, -1, 16)]); guns.set(c, v) }
    return v
  }
  const crateMat = new THREE.MeshLambertMaterial({ vertexColors: true }), itemMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.3 })
  const beams = new Map<string, THREE.MeshBasicMaterial>()
  const beam = (c: string) => { let v = beams.get(c); if (!v) { v = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(0.9), transparent: true, opacity: 0.12, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }); beams.set(c, v) } return v }
  const live = new Map<number, { g: THREE.Group; item: THREE.Mesh; plain: boolean; seen: number }>()
  const smalls = new Map<string, THREE.BufferGeometry>()
  const shapeOf = ({ shape, color }: LootLook) => {
    if (shape === 'med') return medGeo
    if (shape === 'gun') return gunGeo(color)
    let v = smalls.get(shape + color)
    if (!v) { v = smallThing(shape, color); smalls.set(shape + color, v) }
    return v
  }
  const make = (look: LootLook) => {
    const g = new THREE.Group(), item = new THREE.Mesh(shapeOf(look), itemMat)
    g.add(item)
    if (!look.plain) g.add(new THREE.Mesh(crateGeo, crateMat), new THREE.Mesh(beamGeo, beam(look.shape === 'med' ? '#9fffb5' : look.color)))
    return { g, item, plain: look.plain, seen: 0 }
  }
  let frame = 0
  return {
    /** Adds new loot, removes what was picked up, and makes everything bob and turn. Far-away loot is not drawn. */
    sync<T extends { id: number; x: number; z: number; y?: number }>(list: T[], lookOf: (p: T) => LootLook, t: number, px: number, pz: number) {
      frame++
      for (const p of list) {
        let v = live.get(p.id)
        if (!v) { v = make(lookOf(p)); v.g.position.set(p.x, p.y ?? 0, p.z); scene.add(v.g); live.set(p.id, v) }
        v.seen = frame
        // Things on a floor are too small to see from far away.
        const far = v.plain ? 480 : 1100
        v.g.visible = Math.abs(p.x - px) < far && Math.abs(p.z - pz) < far
        if (!v.g.visible) continue
        v.item.rotation.y = t * 0.9 + p.id; v.item.position.y = (v.plain ? 13 : 26) + Math.sin(t * 2 + p.id) * (v.plain ? 1.5 : 3)
      }
      for (const [id, v] of live) if (v.seen !== frame) { scene.remove(v.g); live.delete(id) }
    },
    /** One of every kind, so their look can be prepared before the game starts. */
    samples(colors: string[]) { const g = new THREE.Group(); g.add(make({ shape: 'med', color: '', plain: false }).g, ...colors.map((c) => make({ shape: 'gun', color: c, plain: false }).g)); return g },
  }
}

/** The storm: a round purple wall 620 high that fades out towards the top, with slow bands moving up it. */
export function makeStorm(scene: THREE.Scene) {
  const time = { value: 0 }
  const mat = new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false,
    uniforms: { uTime: time, uColor: { value: new THREE.Color(PAL.stormWall) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; uniform vec3 uColor; varying vec2 vUv;
      void main(){ float fade = 1.0 - smoothstep(0.15, 1.0, vUv.y);
        float bands = 0.5 + 0.5 * sin(vUv.x * 160.0 + vUv.y * 9.0 - uTime * 1.4) * sin(vUv.x * 61.0 - uTime * 0.7);
        float a = fade * (0.32 + 0.22 * bands) + smoothstep(0.03, 0.0, vUv.y) * 0.5;
        gl_FragColor = vec4(uColor * (1.0 + bands * 0.35), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 620, 160, 1, true).translate(0, 310, 0), mat)
  wall.renderOrder = 5; scene.add(wall)
  return { update(x: number, z: number, r: number, visible: boolean, dt: number) { time.value += dt; wall.visible = visible; wall.position.set(x, 0, z); wall.scale.set(r, 1, r) } }
}

/** The parachute: twelve panels in turn cream and pink, with ropes. */
export function makeParachute() {
  const g = new THREE.Group()
  for (let i = 0; i < 12; i++) {
    const panel = new THREE.Mesh(new THREE.SphereGeometry(70, 4, 12, (i / 12) * Math.PI * 2, Math.PI / 6, 0, Math.PI / 2.4), new THREE.MeshLambertMaterial({ color: i % 2 ? PAL.you : '#f4ead8', side: THREE.DoubleSide }))
    panel.scale.y = 0.55; g.add(panel)
  }
  const pts: number[] = []
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; pts.push(Math.cos(a) * 62, 18, Math.sin(a) * 62, 0, -120, 0) }
  const ropes = new THREE.BufferGeometry(); ropes.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
  g.add(new THREE.LineSegments(ropes, new THREE.LineBasicMaterial({ color: '#f4ead8' })))
  return g
}

/** Bullets are real things that fly. They glow: warm for the player, coral for rivals. */
export function makeBullets(scene: THREE.Scene, max = 120) {
  const geo = new THREE.BoxGeometry(2.2, 2.2, 1)
  const mine = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff3c8').multiplyScalar(3), fog: false }), theirs = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff9d8c').multiplyScalar(3), fog: false })
  const pool = Array.from({ length: max }, () => { const m = new THREE.Mesh(geo, mine); m.visible = false; scene.add(m); return m })
  return {
    sync(list: { x: number; y: number; z: number; vx: number; vy: number; vz: number; from: number }[]) {
      pool.forEach((m, i) => {
        const b = list[i]
        m.visible = !!b
        if (!b) return
        const sp = Math.hypot(b.vx, b.vz), len = Math.min(60, sp * 0.02)
        m.material = b.from === -2 ? mine : theirs
        m.position.set(b.x - (b.vx / sp) * len * 0.5, b.y - (b.vy / sp) * len * 0.5, b.z - (b.vz / sp) * len * 0.5); m.rotation.set(-Math.atan2(b.vy, sp), Math.atan2(b.vx, b.vz), 0, 'YXZ'); m.scale.set(1, 1, len)
      })
    },
  }
}

/** Arms and gun in the picture when looking through the player's own eyes. */
export function makeViewModel(camera: THREE.Camera, jacket: string) {
  const g = new THREE.Group()
  const cloth = new THREE.MeshStandardMaterial({ color: jacket, roughness: 0.85 }), skin = new THREE.MeshStandardMaterial({ color: '#d9a47e', roughness: 0.6 })
  const metal = new THREE.MeshStandardMaterial({ color: '#2a2630', metalness: 0.75, roughness: 0.3 })
  const gun = new THREE.Group(); gun.position.set(5, -7, -20)
  const body = new THREE.Mesh(new THREE.BoxGeometry(3, 4, 18), metal), muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 8, 10), metal)
  muzzle.rotation.x = Math.PI / 2; muzzle.position.set(0, 0.8, -12); const flash = makeFlash(); flash.position.set(0, 0.8, -18); flash.scale.setScalar(0.7); gun.add(body, muzzle, flash)
  const armR = new THREE.Mesh(new THREE.CapsuleGeometry(2.6, 14, 4, 10), cloth); armR.position.set(9, -11, -10); armR.rotation.set(Math.PI / 2.4, 0, 0.3)
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(2.6, 16, 4, 10), cloth); armL.position.set(-2, -11, -16); armL.rotation.set(Math.PI / 2.3, 0, -0.7)
  const hand = new THREE.Mesh(new THREE.SphereGeometry(2.4, 12, 8), skin); hand.position.set(4, -9, -27)
  g.add(gun, armR, armL, hand)
  // Half as big and half as far away looks the same, but does not reach into walls you stand against.
  g.scale.setScalar(0.5)
  g.visible = false
  camera.add(g)
  return { group: g, gun, flash }
}
