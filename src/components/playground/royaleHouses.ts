import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { DOOR_TALL, DOOR_WIDE, SILL, STOREY, type Part } from '../../lib/royale/houses'
import type { DoorState } from '../../lib/royale/game'
import type { Box, World } from '../../lib/royale/world'
import { PAL } from './royaleMap'

/** Adds a coloured block by its middle and size. */
type Put = (color: string, x: number, y: number, z: number, w: number, h: number, d: number) => void
const WOOD = '#9a6743', DARK = '#6e4630', CLOTH = ['#7d3f55', '#3f5f7d', '#5f7a52'], BOOKS = ['#a8433a', '#3f5f7d', '#d9a441', '#5f9e6b', '#7a5a86']

function furniture(put: Put, p: Part, b: Box, seed: number) {
  const { x, z, hw, hd } = p, w = hw * 2, d = hd * 2, y = p.y0, h = p.y1 - p.y0, cloth = CLOTH[seed % CLOTH.length]
  if (p.kind === 'sofa') {
    put(cloth, x, y + h * 0.3, z, w, h * 0.5, d); put(cloth, x, y + h * 0.5, z - hd + 4, w, h, 8)
    for (const s of [-1, 1]) { put(cloth, x + s * (hw - 4), y + h * 0.37, z, 8, h * 0.74, d); put('#e9dcc8', x + s * hw * 0.42, y + h * 0.6, z + 3, hw * 0.72, 4, d - 12) }
  } else if (p.kind === 'table') {
    put(WOOD, x, y + h - 1.5, z, w, 3, d)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(DARK, x + sx * (hw - 2.5), y + h / 2 - 1.5, z + sz * (hd - 2.5), 3, h - 3, 3)
    put('#e6ded2', x - hw * 0.3, y + h + 1, z, 6, 2, 6); put(PAL.gold, x + hw * 0.35, y + h + 2.5, z, 4, 5, 4)
  } else if (p.kind === 'bed') {
    // The pillow is at the end that is farther from the middle of the house.
    const long = hw > hd, out = Math.sign(long ? x - b.x : z - b.z) || 1, at = (k: number): [number, number] => long ? [x + out * k * hw, z] : [x, z + out * k * hd]
    put(DARK, x, y + h * 0.25, z, w, h * 0.5, d); put('#f1e7d8', x, y + h * 0.65, z, w - 3, h * 0.4, d - 3)
    const [bx, bz] = at(-0.28); put(cloth, bx, y + h * 0.72, bz, long ? w * 0.7 : w - 1, h * 0.42, long ? d - 1 : d * 0.7)
    const [px, pz] = at(0.74); put('#ffffff', px, y + h * 0.95, pz, long ? 11 : w * 0.66, 4, long ? d * 0.66 : 11)
    const [hx, hz] = at(0.97); put(DARK, hx, y + h * 0.9, hz, long ? 3 : w, h * 1.8, long ? d : 3)
  } else if (p.kind === 'shelf') {
    const long = hw > hd
    for (const s of [-1, 1]) put(DARK, x + (long ? s * (hw - 1) : 0), y + h / 2, z + (long ? 0 : s * (hd - 1)), long ? 2 : w, h, long ? d : 2)
    const n = 4
    for (let i = 0; i <= n; i++) put(WOOD, x, y + 1 + (i * (h - 2)) / n, z, w, 2, d)
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
      const a = (-0.66 + k * 0.42) * (long ? hw : hd), tall = 8 + ((seed + i * 3 + k * 5) % 4)
      put(BOOKS[(seed + i + k) % BOOKS.length], x + (long ? a : 0), y + 2 + (i * (h - 2)) / n + tall / 2, z + (long ? 0 : a), long ? hw * 0.34 : w - 5, tall, long ? d - 5 : hd * 0.34)
    }
  } else if (p.kind === 'counter') {
    put('#d8c7ad', x, y + h / 2 - 1.5, z, w - 2, h - 3, d - 2); put('#5d5660', x, y + h - 1.5, z, w, 3, d)
    put('#2f2b36', x, y + h + 0.4, z - hd * 0.45, w * 0.7, 1, Math.min(18, d * 0.4)); put('#b9c0c9', x, y + h + 0.4, z + hd * 0.5, w * 0.6, 1, Math.min(14, d * 0.3))
  } else if (p.kind === 'wardrobe') {
    put('#84553a', x, y + h / 2, z, w, h, d); put(DARK, x, y + h - 1.5, z, w + 2, 3, d + 2)
    const long = hw > hd
    for (const s of [-1, 1]) { put(DARK, x, y + h / 2, z, long ? 1 : w + 1, h - 8, long ? d + 1 : 1); put(PAL.gold, x + (long ? s * 3 : s * (hw + 0.8)), y + h * 0.5, z + (long ? s * (hd + 0.8) : 3), 1.6, 4, 1.6) }
  }
}

/** Walls with openings, floors, stairs, furniture and lamps for one house. The roof and outside trim are drawn by the island. */
export function drawHome(put: Put, lamp: (x: number, y: number, z: number) => void, b: Box, seed: number) {
  const h = b.home!
  put(WOOD, b.x, 0.3, b.z, b.hw * 2 - 8, 0.6, b.hd * 2 - 8)
  const boards = (x: number, z: number, hw: number, hd: number, y: number) => { for (let k = -hd + 9; k < hd; k += 18) put('#7f5338', x, y, z + k, hw * 2, 0.3, 0.9) }
  boards(b.x, b.z, b.hw - 8, b.hd - 8, 0.6)
  for (const p of h.parts) {
    const size = [p.hw * 2, p.y1 - p.y0, p.hd * 2] as const, mid = [p.x, (p.y0 + p.y1) / 2, p.z] as const
    if (p.kind === 'wall') put(PAL.wall, ...mid, ...size)
    else if (p.kind === 'inner') put('#e2c6a6', ...mid, ...size)
    else if (p.kind === 'rail') { put(WOOD, ...mid, ...size); put(DARK, p.x, p.y1 + 1, p.z, size[0] + 2, 2, size[2] + 2) }
    else if (p.kind === 'floor') { put(WOOD, ...mid, ...size); if (p.y1 < b.h) boards(p.x, p.z, p.hw - 0.5, p.hd - 0.5, p.y1 + 0.05) }
    else if (p.kind !== 'chest') furniture(put, p, b, Math.abs(seed + Math.round(p.x + p.z)))
  }
  if (h.stairs) {
    const s = h.stairs, n = 11, run = (s.low - s.high) / n
    for (let i = 0; i < n; i++) { const top = ((i + 0.6) / n) * s.y1; put(i % 2 ? WOOD : '#a87450', s.x, top / 2, s.low - (i + 0.5) * run, s.hw * 2, top, run) }
  }
  for (const i of h.floors === 2 ? [2, 5, 8, 12, 14] : [2, 4]) lamp(h.nodes[i].x, h.nodes[i].y + STOREY - 12, h.nodes[i].z)
}

/** The middle and size of each window opening, for the frames around it. */
export const windowHole = { middle: SILL + 21, wide: 40, high: 42 }

/** One shape out of many blocks, each in its own colour, so that it is drawn in one go. */
function joined(parts: [THREE.BufferGeometry, string][]) {
  const list = parts.map(([g, color]) => {
    const c = new THREE.Color(color), n = g.attributes.position.count, col = new Float32Array(n * 3)
    for (let k = 0; k < n; k++) col.set([c.r, c.g, c.b], k * 3)
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    return g
  })
  const all = mergeGeometries(list)
  list.forEach((g) => g.dispose())
  return all
}
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)
const painted = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1 })

/** The door leaves. They hang on one side of the doorway and swing away from whoever comes. */
export function makeDoors(scene: THREE.Scene, w: World) {
  const leaf = (color: string) => joined([
    [box(DOOR_WIDE - 1, DOOR_TALL - 1, 3, DOOR_WIDE / 2, DOOR_TALL / 2, 0), color],
    ...[21, 56].map((y): [THREE.BufferGeometry, string] => [box(DOOR_WIDE - 14, 28, 4, DOOR_WIDE / 2, y, 0), '#5a3323']),
    ...[-1, 1].map((s): [THREE.BufferGeometry, string] => [new THREE.BoxGeometry(3, 3, 3).translate(DOOR_WIDE - 6, 38, s * 3), PAL.gold]),
  ])
  const front = leaf('#7b4630'), inside = leaf('#b98a62'), mat = painted()
  const list = (w.doors ?? []).map((d) => {
    const g = new THREE.Mesh(d.front ? front : inside, mat), across = d.along === 'x'
    g.position.set(d.x - (across ? DOOR_WIDE / 2 : 0), d.y + 0.7, d.z - (across ? 0 : DOOR_WIDE / 2))
    g.receiveShadow = true; scene.add(g)
    return { g, d, base: across ? 0 : -Math.PI / 2, sign: across ? -1 : 1 }
  })
  return { update(states: DoorState[], px: number, pz: number) {
    list.forEach(({ g, d, base, sign }, i) => {
      // Doors inside houses cannot be seen from far away.
      g.visible = Math.hypot(d.x - px, d.z - pz) < (d.front ? 1100 : 450)
      const st = states[i], k = st ? st.open * st.open * (3 - 2 * st.open) : 0
      g.rotation.y = base + sign * (st?.dir ?? 1) * k * 1.6
    })
  } }
}

/** The chests, with a lid that swings up when opened. */
export function makeChests(scene: THREE.Scene, w: World) {
  const mat = painted()
  const body = joined([[box(30, 10, 16, 0, 5, 0), '#8a5836'], ...[-10, 10].map((x): [THREE.BufferGeometry, string] => [box(3, 10.6, 16.8, x, 5, 0), PAL.gold])])
  const top = joined([[box(31, 6, 17, 0, 3, 8.5), '#a06a43'], [box(4, 5, 1.5, 0, 1, 17.4), PAL.gold]])
  const list = (w.chests ?? []).map((c) => {
    const g = new THREE.Group(), lid = new THREE.Mesh(top, mat)
    g.position.set(c.x, c.y, c.z); lid.position.set(0, 10, -8.5)
    g.add(new THREE.Mesh(body, mat), lid); scene.add(g)
    return { g, lid, c }
  })
  return { update(open: boolean[], dt: number, px: number, pz: number) {
    list.forEach(({ g, lid, c }, i) => { g.visible = Math.hypot(c.x - px, c.z - pz) < 450; lid.rotation.x += ((open[i] ? -1.9 : 0) - lid.rotation.x) * Math.min(1, dt * 7) })
  } }
}
