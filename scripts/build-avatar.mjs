// Builds the cartoon avatar from smooth shapes and writes public/models/avatar.glb.
// Node names used by the site: Head, Body, Arm, LidL, LidR, BrowL, BrowR, Mouth, Teeth.
import { writeFile } from 'node:fs/promises'
import * as THREE from 'three'
import { NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions'
import { quantize, reorder, weld } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import c from './avatar.config.mjs'

globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then((r) => { this.result = r; this.onloadend?.() }) }
}

const mat = (color, roughness = 0.62) => new THREE.MeshStandardMaterial({ color, roughness })
const M = {
  skin: mat(c.skin), ear: mat(c.skinShade), hair: mat(c.hair, 0.72), brow: mat(c.brow, 0.8), iris: mat(c.iris, 0.25),
  white: mat('#F7F5F0', 0.3), black: mat('#0B0908', 0.2), hoodie: mat(c.hoodie, 0.85),
  inner: mat('#1C201D', 0.9), trim: mat(c.trim, 0.5), lips: mat(c.lips, 0.55),
}
const mesh = (geo, material, name, pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0]) => {
  const m = new THREE.Mesh(geo, material)
  m.name = name; m.position.set(...pos); m.scale.set(...scale); m.rotation.set(...rot)
  return m
}
const smooth = THREE.MathUtils.smoothstep

// The head is a sphere pushed into a face: narrower jaw, flatter front, defined chin.
function headPoint(d) {
  const down = smooth(-d.y, 0, 1)
  const width = THREE.MathUtils.lerp(0.93, c.jaw * 0.92, down)
  const p = new THREE.Vector3(d.x * width, d.y * c.faceHeight, d.z * 0.95)
  const cheek = Math.exp(-((d.y + 0.22) ** 2) / 0.05) * Math.max(0, d.z) * 0.035
  p.x *= 1 + cheek
  if (d.z > 0) p.z -= 0.1 * d.z ** 4
  p.z += 0.09 * smooth(-d.y, 0.45, 0.95) * Math.max(0, d.z + 0.35)
  return p
}
function shape(fn, w = 64, h = 48) {
  const g = new THREE.SphereGeometry(1, w, h)
  const a = g.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).normalize(); const p = fn(v.clone()); a.setXYZ(i, p.x, p.y, p.z) }
  g.deleteAttribute('uv'); g.computeVertexNormals()
  return g
}

const head = new THREE.Group(); head.name = 'Head'
const skull = mesh(shape(headPoint), M.skin, 'Skull')
head.add(skull)
skull.updateMatrixWorld()
const ray = new THREE.Raycaster()
const faceZ = (x, y) => { ray.set(new THREE.Vector3(x, y, 3), new THREE.Vector3(0, 0, -1)); return ray.intersectObject(skull)[0].point.z }

// Hair: a second shell that sits above the skull only where hair grows.
const hairline = (d) => {
  const side = Math.abs(d.x)
  // A high forehead with slightly receding temples.
  const temple = c.hairStyle === 'swept' ? 0.05 * Math.exp(-((side - 0.42) ** 2) / 0.02) * Math.max(0, d.z) : 0
  return THREE.MathUtils.lerp(-0.5, c.hairStyle === 'swept' ? 0.63 : 0.56, smooth(d.z, -0.4, 0.5)) - 0.24 * smooth(side, 0.55, 0.85) * Math.max(0, d.z) + temple
}
head.add(mesh(shape((d) => {
  const on = smooth(d.y - hairline(d), -0.05, 0.08)
  const top = smooth(d.y, 0.25, 0.95)
  const sweep = c.hairStyle === 'swept' ? 0.012 * Math.sin(d.z * 26 + d.x * 9) * top : 0.075 * Math.sin(d.x * 7 + d.z * 3 + 1.2) * top
  const quiff = (c.hairStyle === 'swept' ? 0.05 : 0.07) * Math.exp(-((d.x - 0.18) ** 2) / 0.16) * smooth(d.z, 0.1, 0.65) * smooth(d.y, 0.35, 0.7)
  const lift = 0.045 + c.hairVolume * top + sweep + quiff
  return headPoint(d).multiplyScalar(THREE.MathUtils.lerp(0.93, 1 + lift, on))
}, 104, 72), M.hair, 'Hair'))

// Loose locks over the top and fringe, so the hair reads as strands rather than a cap.
const lock = new THREE.SphereGeometry(1, 18, 12)
if (c.hairStyle === 'curly') for (let i = 0; i < 64; i++) {
  const y = 0.3 + 0.69 * ((i + 0.5) / 64), a = i * 2.39996
  const r = Math.sqrt(1 - y * y), d = new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a))
  if (d.y < hairline(d) + 0.06) continue
  const size = (0.21 + 0.03 * Math.sin(i * 5.3))
  const m = mesh(lock, M.hair, `Lock${i}`, headPoint(d).multiplyScalar(1.02 + c.hairVolume * smooth(d.y, 0.4, 1)).toArray(), [size, size * 0.85, size * 1.2])
  m.lookAt(m.position.clone().add(new THREE.Vector3(0.75 + 0.3 * Math.sin(i), 0.12 * Math.cos(i * 2), d.z > 0 ? 0.7 : -0.8)))
  head.add(m)
}
// The fringe follows the front hairline.
if (c.hairStyle === 'curly') for (let i = 0; i < 9; i++) {
  const x = -0.58 + i * 0.145
  const d = new THREE.Vector3(x, 0, Math.sqrt(1 - x * x) * 0.8); d.y = hairline(d) + 0.13; d.normalize()
  const m = mesh(lock, M.hair, `Fringe${i}`, headPoint(d).multiplyScalar(1.07).toArray(), [0.15, 0.135, 0.18])
  m.lookAt(m.position.clone().add(new THREE.Vector3(1, 0.55 + 0.35 * Math.sin(i * 2.1), 0.35)))
  head.add(m)
}

// Straight hair: tapered strands that start at a side parting and sweep across the top.
function strand(points, width, flat) {
  const curve = new THREE.CatmullRomCurve3(points), rings = 16, sides = 8, v = [], idx = []
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, p = curve.getPoint(t), tan = curve.getTangent(t)
    const out = p.clone().normalize(), across = new THREE.Vector3().crossVectors(tan, out).normalize(), up = new THREE.Vector3().crossVectors(across, tan)
    const w = width * Math.sin(Math.PI * (0.12 + 0.86 * t)) ** 0.6
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2
      const q = p.clone().addScaledVector(across, Math.cos(a) * w).addScaledVector(up, Math.sin(a) * w * flat)
      v.push(q.x, q.y, q.z)
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = i * sides + ((j + 1) % sides)
    idx.push(a, a + sides, b, b, a + sides, b + sides)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals()
  return g
}
if (c.hairStyle === 'swept') {
  const on = (x, y, z, lift) => headPoint(new THREE.Vector3(x, y, z).normalize()).multiplyScalar(1 + lift)
  for (let i = 0; i < 13; i++) {
    const k = i / 12 // 0 is the fringe, 1 is the crown
    const z = 0.74 - 1.15 * k, wob = 0.03 * Math.sin(i * 2.7), h = 0.13 + c.hairVolume * (0.75 + 0.25 * Math.sin(i * 1.9))
    head.add(mesh(strand([
      on(0.5 - 0.06 * k, 0.72, z - 0.08, 0.05), on(0.26, 0.92 - 0.06 * (1 - k), z + 0.02, h),
      on(-0.12, 0.93 - 0.05 * (1 - k), z + 0.03 + wob, h + 0.02), on(-0.5, 0.76, z - 0.02 + wob, h - 0.04), on(-0.78, 0.44 + 0.05 * Math.sin(i), z * 0.72 - 0.1, 0.06),
    ], 0.12, 0.6), M.hair, `Strand${i}`))
  }
  // The short side of the parting.
  for (let i = 0; i < 6; i++) {
    const z = 0.55 - 0.2 * i
    head.add(mesh(strand([on(0.46, 0.8, z, 0.1), on(0.64, 0.68, z - 0.05, 0.12), on(0.82, 0.42, z * 0.8 - 0.1, 0.07)], 0.1, 0.6), M.hair, `Side${i}`))
  }
}

for (const s of [-1, 1]) {
  const L = s < 0 ? 'L' : 'R'
  head.add(mesh(new THREE.SphereGeometry(0.19, 32, 24), M.skin, `Ear${L}`, [s * 0.9, -0.06, -0.06], [0.5, 1.12, 0.8], [0, s * 0.35, s * -0.12]))
  head.add(mesh(new THREE.SphereGeometry(0.11, 24, 18), M.ear, `EarInner${L}`, [s * 0.965, -0.05, -0.015], [0.4, 1.1, 0.75], [0, s * 0.35, 0]))
  const ex = s * 0.31, ey = 0.02
  const eye = new THREE.Group(); eye.name = `Eye${L}`; eye.scale.set(1.12 * c.eyeSize, 0.92 * c.eyeSize, c.eyeSize); eye.position.set(ex, ey, faceZ(ex, ey) - 0.152)
  eye.add(mesh(new THREE.SphereGeometry(0.182, 28, 20), M.white, `White${L}`, [0, 0, 0], [0.98, 1.04, 0.92]))
  // Iris and pupil are caps lying on the eyeball, so they never poke through the lids.
  const cap = (r, angle) => new THREE.SphereGeometry(r, 32, 10, 0, Math.PI * 2, 0, angle).rotateX(Math.PI / 2)
  eye.add(mesh(cap(0.1845, 0.62), M.iris, `Iris${L}`, [0, 0, 0], [0.98, 1.04, 0.92], [0.03, s * 0.03, 0]))
  eye.add(mesh(cap(0.1865, 0.36), M.black, `Pupil${L}`, [0, 0, 0], [0.98, 1.04, 0.92], [0.03, s * 0.03, 0]))
  eye.add(mesh(new THREE.SphereGeometry(0.017, 16, 12), M.white, `Glint${L}`, [0.035, 0.05, 0.163]))
  // Upper lid: a half shell. Rotation x of -0.95 is open, 0.35 is closed.
  eye.add(mesh(new THREE.SphereGeometry(0.2, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.skin, `Lid${L}`, [0, 0, 0], [1, 1.02, 0.98], [-0.62, 0, 0]))
  // The lower lid gives the eye its almond shape.
  eye.add(mesh(new THREE.SphereGeometry(0.198, 36, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.skin, `LowerLid${L}`, [0, 0, 0], [1, 1, 0.985], [Math.PI + 0.4, 0, 0]))
  head.add(eye)

  const pts = [-0.18, -0.06, 0.08, 0.2].map((t, i) => {
    const x = ex + s * t, y = 0.35 + [-0.012, 0.012, 0.028, 0.004][i]
    return new THREE.Vector3(x - ex, y - 0.35, faceZ(x, y) - faceZ(ex, 0.35) + 0.012)
  })
  // Thick near the nose and tapering outward. Built in place, then moved so it still turns about its own center.
  const at = new THREE.Vector3(ex, 0.35, faceZ(ex, 0.35))
  const brow = mesh(strand(pts.map((p) => p.clone().add(at)), c.browWeight * 1.25, 0.7).translate(-at.x, -at.y, -at.z), M.brow, `Brow${L}`, at.toArray())
  brow.add(mesh(new THREE.SphereGeometry(c.browWeight * 0.72, 12, 12), M.brow, `BrowEnd${L}`, pts[0].toArray(), [1, 1, 0.75]))
  head.add(brow)
}

// Exact height of the bare face at a point seen from the front, without the facets a raycast would pick up.
function skinZ(x, y) {
  const d = new THREE.Vector3(x, y / c.faceHeight, 0)
  for (let i = 0; i < 12; i++) {
    d.z = Math.sqrt(Math.max(0, 1 - d.x * d.x - d.y * d.y))
    const p = headPoint(d)
    d.x += (x - p.x) * 0.9
  }
  d.z = Math.sqrt(Math.max(0, 1 - d.x * d.x - d.y * d.y))
  return headPoint(d).z
}
const bump = (x, y, cx, cy, rx, ry) => Math.exp(-(((x - cx) / rx) ** 2) - ((y - cy) / ry) ** 2)

// Nose: one surface raised out of the face, so the bridge, tip and wings flow into each other and into the cheeks.
function noseHeight(x, y) {
  const w = c.noseWidth, a = Math.abs(x)
  const down = smooth(-y, -0.16, 0.2) // 0 between the brows, 1 at the tip
  const bridge = THREE.MathUtils.lerp(0.0, 0.115, down) * Math.exp(-((x / (THREE.MathUtils.lerp(0.062, 0.085, down) * w)) ** 2))
  const tip = 0.165 * bump(x, y, 0, -0.195, 0.1 * w, 0.088)
  const wing = 0.108 * bump(a, y, 0.11 * w, -0.222, 0.052 * w, 0.056)
  // A smooth maximum keeps the joins soft.
  const k = 22, top = Math.log(Math.exp(k * bridge) + Math.exp(k * tip) + Math.exp(k * wing) - 2) / k
  return top * smooth(y, -0.35, -0.2)
}
{
  const half = 0.3, y0 = 0.2, y1 = -0.37, nx = 84, ny = 84, v = [], col = [], idx = []
  const skin = new THREE.Color('#ffffff'), shade = new THREE.Color(c.nostril)
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const x = THREE.MathUtils.lerp(-half, half, i / nx), y = THREE.MathUtils.lerp(y0, y1, j / ny)
    // Where the nose has no height the patch dips under the skin, so its own edge is never seen.
    const rise = noseHeight(x, y)
    v.push(x, y, skinZ(x, y) + rise - 0.007 * (1 - smooth(rise, 0, 0.03)))
    const hole = Math.min(1, 0.55 * bump(Math.abs(x), y, 0.06 * c.noseWidth, -0.282, 0.03, 0.013))
    const t = skin.clone().lerp(shade, hole)
    col.push(t.r * 255, t.g * 255, t.b * 255, 255)
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, b, b + 1, a + 1) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Uint8BufferAttribute(col, 4, true)); g.setIndex(idx); g.computeVertexNormals()
  const m = mat(c.skin); m.vertexColors = true
  head.add(mesh(g, m, 'Nose'))
}

// Mouth: a curved patch on the face, morphing from a closed smile to an open grin.
function patch(upper, lower, half, lift) {
  const nx = 32, ny = 8, v = [], idx = []
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const t = (i / nx) * 2 - 1, x = t * half
    const y = THREE.MathUtils.lerp(upper(t), lower(t), j / ny)
    v.push(x, y, faceZ(x, y) + lift * (0.35 + 0.65 * Math.sqrt(Math.max(0, 1 - t * t))))
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + nx + 1
    idx.push(a, b, a + 1, b, b + 1, a + 1)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals()
  return g
}
function morph(a, b, material, name) {
  a.morphAttributes.position = [b.attributes.position]; a.morphAttributes.normal = [b.attributes.normal]
  const m = mesh(a, material, name); m.updateMorphTargets(); return m
}
const my = -0.535, bow = (t) => 1 - t * t
const dark = mat('#4A1D1A', 0.7)
head.add(morph(
  patch((t) => my + 0.05 * t * t + 0.034 * bow(t) - 0.01 * Math.exp(-(t * t) / 0.02), (t) => my + 0.05 * t * t - 0.05 * bow(t), 0.215, 0.012),
  patch((t) => my + 0.055 + 0.05 * t * t, (t) => my + 0.085 - 0.21 * bow(t), 0.27, 0.012), M.lips, 'Lips'))
head.add(morph(
  patch((t) => my + 0.055 * t * t + 0.004 + 0.002 * bow(t), (t) => my + 0.055 * t * t - 0.004 - 0.004 * bow(t), 0.2, 0.022),
  patch((t) => my + 0.03 + 0.05 * t * t, (t) => my + 0.08 - 0.17 * bow(t), 0.245, 0.022), dark, 'Mouth'))
head.add(morph(
  // Closed: a point with no size, in front of the dark mouth, so the teeth grow out of the lips instead of popping in from behind.
  patch((t) => my + 0.055 * t * t, (t) => my + 0.055 * t * t - 0.0004, 0.0005, 0.03),
  patch((t) => my + 0.02 + 0.045 * t * t, (t) => my + 0.055 - 0.085 * bow(t), 0.205, 0.032), M.white, 'Teeth'))

if (c.beard) {
  // Beard: a thin shell whose opacity follows how dense the hair is, so it fades into the cheeks and sideburns.
  const lash = [[0, my + 0.112], [0.1, my + 0.112], [0.19, my + 0.082], [0.265, my + 0.015], [0.3, my - 0.08], [0.3, my - 0.2]]
  const toLine = (x, y, pts) => {
    let best = 9, at = 0
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], dx = bx - ax, dy = by - ay
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
      const d = Math.hypot(x - ax - t * dx, y - ay - t * dy)
      if (d < best) { best = d; at = (i + t) / (pts.length - 1) }
    }
    return [best, at]
  }
  const density = (d, p) => {
    if (d.z < -0.2) return 0
    const a = Math.abs(p.x), y = p.y, front = smooth(d.z, -0.16, 0.12)
    // Cheek line: low beside the mouth, climbing to the sideburns.
    const line = THREE.MathUtils.lerp(-0.63, -0.38, smooth(a, 0.1, 0.36)) + 0.52 * smooth(a, 0.5, 0.92)
    const cheek = smooth(line - y, -0.05, c.beardFade)
    // Trimmed short by the ears and full at the chin.
    const length = THREE.MathUtils.lerp(0.34, 1, smooth(-y, 0.02, 0.62))
    const [off, along] = toLine(a, y, lash)
    const lip = smooth(0.064 + 0.02 * along - off, 0, 0.045) * (0.9 - 0.3 * Math.exp(-((a / 0.028) ** 2))) * THREE.MathUtils.lerp(0.92, 1, along)
    const soul = 0.85 * smooth(0.06 - 0.35 * Math.max(0, my - 0.1 - y) - a, 0, 0.045) * smooth(y, my - 0.27, my - 0.2) * smooth(my - 0.075 - y, 0, 0.03)
    const mouth = smooth(Math.hypot(a / 0.235, (y - my + 0.005) / 0.085), 0.86, 1.08)
    return Math.max(cheek * length, lip, soul) * mouth * front
  }
  const w = 230, h = 170, v = [], col = [], dens = [], idx = []
  for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) {
    const th = THREE.MathUtils.lerp(Math.PI * 0.42, Math.PI, j / h), ph = THREE.MathUtils.lerp(-1.85, 1.85, i / w)
    const d = new THREE.Vector3(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph))
    const p = headPoint(d), k = density(d, p)
    // Uneven growth: finer than the shape, only visible where the beard is thin.
    const n = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453, grain = n - Math.floor(n)
    const chin = 0.05 * smooth(-d.y, 0.55, 0.95) * Math.max(0, d.z)
    p.multiplyScalar(1.004 + (0.02 + chin) * k ** 1.5)
    v.push(p.x, p.y, p.z); dens.push(k)
    col.push(255, 255, 255, 255 * Math.min(1, k * (1 - 0.45 * grain * (1 - k)) * 1.02))
  }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const a = j * (w + 1) + i, b = a + w + 1
    if (Math.max(dens[a], dens[a + 1], dens[b], dens[b + 1]) > 0.004) idx.push(a, b, a + 1, b, b + 1, a + 1)
  }
  // Keep only the vertices in use.
  const used = new Map(), pv = [], pc = [], pi = idx.map((o) => { if (!used.has(o)) { used.set(o, used.size); pv.push(...v.slice(o * 3, o * 3 + 3)); pc.push(...col.slice(o * 4, o * 4 + 4)) } return used.get(o) })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pv, 3)); g.setAttribute('color', new THREE.Uint8BufferAttribute(pc, 4, true)); g.setIndex(pi); g.computeVertexNormals()
  const m = mat(c.beardColor, 0.95); m.vertexColors = true; m.transparent = true
  head.add(mesh(g, m, 'Beard'))
}
if (c.glasses) {
  for (const s of [-1, 1]) {
    head.add(mesh(new THREE.TorusGeometry(0.235, 0.02, 14, 48), M.black, `Rim${s}`, [s * 0.31, 0.02, faceZ(0.31, 0.02) + 0.12]))
    head.add(mesh(new THREE.CapsuleGeometry(0.016, 0.85, 4, 10), M.black, `Temple${s}`, [s * 0.74, 0.06, 0.38], [1, 1, 1], [Math.PI / 2 - 0.05, 0, s * 0.42]))
  }
  head.add(mesh(new THREE.CapsuleGeometry(0.018, 0.12, 4, 10), M.black, 'GlassesBridge', [0, 0.05, faceZ(0, 0.05) + 0.1], [1, 1, 1], [0, 0, Math.PI / 2]))
}

const body = new THREE.Group(); body.name = 'Body'
body.add(mesh(new THREE.CapsuleGeometry(0.4, 0.45, 12, 32), M.ear, 'Neck', [0, -1.18, -0.08]))
body.add(mesh(shape((d) => {
  const shoulder = smooth(d.y, -0.2, 0.75)
  return new THREE.Vector3(d.x * (1.28 - 0.16 * shoulder), d.y * 1.05 + 0.2 * (1 - d.x * d.x) * shoulder, d.z * 0.66)
}), M.hoodie, 'Torso', [0, -2.42, -0.1]))
body.add(mesh(new THREE.TorusGeometry(0.47, 0.17, 16, 40), M.hoodie, 'Collar', [0, -1.38, -0.06], [1.08, 0.95, 1.05], [Math.PI / 2 + 0.24, 0, 0]))
body.add(mesh(new THREE.SphereGeometry(0.62, 40, 28), M.hoodie, 'Hood', [0, -1.42, -0.42], [1.15, 0.6, 0.62]))
for (const s of [-1, 1]) {
  const curve = new THREE.CatmullRomCurve3([[0.17, -1.56, 0.47], [0.185, -1.72, 0.565], [0.18, -1.92, 0.6], [0.19, -2.08, 0.6]].map(([x, y, z]) => new THREE.Vector3(s * x, y, z)))
  body.add(mesh(new THREE.TubeGeometry(curve, 24, 0.02, 10), M.trim, `Cord${s}`))
  body.add(mesh(new THREE.CapsuleGeometry(0.03, 0.07, 6, 12), M.trim, `CordTip${s}`, [s * 0.19, -2.1, 0.6]))
}

// Arm: pivots at the elbow. Hidden below the frame until the avatar waves.
const arm = new THREE.Group(); arm.name = 'Arm'; arm.position.set(1.18, -2.3, 0.35)
arm.add(mesh(new THREE.CapsuleGeometry(0.2, 0.72, 12, 28), M.hoodie, 'Sleeve', [0, 0.42, 0]))
arm.add(mesh(new THREE.TorusGeometry(0.16, 0.055, 16, 36), M.inner, 'Cuff', [0, 0.88, 0], [1, 1, 1], [Math.PI / 2, 0, 0]))
arm.add(mesh(new THREE.SphereGeometry(0.2, 32, 24), M.skin, 'Palm', [0, 1.1, 0], [1, 1.08, 0.55]))
;[[-0.13, 1.33, 0.2], [-0.045, 1.38, 0.06], [0.045, 1.37, -0.06], [0.125, 1.31, -0.2]].forEach(([x, y, r], i) =>
  arm.add(mesh(new THREE.CapsuleGeometry(0.05, 0.17, 8, 16), M.skin, `Finger${i}`, [x, y, 0], [1, 1, 1], [0, 0, r])))
arm.add(mesh(new THREE.CapsuleGeometry(0.054, 0.13, 8, 16), M.skin, 'Thumb', [-0.22, 1.12, 0.03], [1, 1, 1], [0, 0, 0.85]))
arm.rotation.z = -2.6

const scene = new THREE.Scene(); scene.name = 'Avatar'; scene.add(body, head, arm)
const glb = await new GLTFExporter().parseAsync(scene, { binary: true })
// Compressed for the web. Only normals are rounded, so every part keeps its own pivot.
await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
const doc = await io.readBinary(new Uint8Array(glb))
await doc.transform(weld(), quantize({ pattern: /^NORMAL$/, patternTargets: /^NORMAL$/, quantizeNormal: 8 }), reorder({ encoder: MeshoptEncoder }))
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE })
const small = await io.writeBinary(doc)
await writeFile('public/models/avatar.glb', small)
console.log('avatar.glb', Math.round(small.byteLength / 1024), 'KB')
