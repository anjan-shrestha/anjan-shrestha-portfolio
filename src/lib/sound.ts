import { effects } from '../content'
import { getPrefs, reducedNow } from './preferences'

/** One note: pitch in Hz, start and length in seconds, loudness from 0 to 1, and an optional pitch to glide to. */
type Note = { f: number; at?: number; len: number; vol?: number; to?: number }
type Sound = { notes?: Note[]; air?: { from: number; to: number; len: number; vol?: number } }

const sounds = {
  tap: { notes: [{ f: 620, to: 380, len: 0.06 }] },
  select: { notes: [{ f: 520, len: 0.07 }, { f: 780, at: 0.045, len: 0.09 }] },
  open: { notes: [{ f: 330, to: 495, len: 0.2, vol: 0.6 }], air: { from: 400, to: 2600, len: 0.24 } },
  close: { notes: [{ f: 495, to: 330, len: 0.16, vol: 0.6 }], air: { from: 2200, to: 350, len: 0.18 } },
  on: { notes: [{ f: 440, len: 0.09 }, { f: 660, at: 0.08, len: 0.18 }] },
  copy: { notes: [{ f: 880, len: 0.05 }, { f: 1175, at: 0.06, len: 0.14 }] },
  next: { notes: [{ f: 587, len: 0.08 }, { f: 880, at: 0.06, len: 0.14 }] },
  back: { notes: [{ f: 587, len: 0.08 }, { f: 392, at: 0.07, len: 0.16 }] },
  error: { notes: [{ f: 233, len: 0.12, vol: 0.9 }, { f: 208, at: 0.11, len: 0.2, vol: 0.9 }] },
  success: { notes: [{ f: 523, len: 0.16 }, { f: 659, at: 0.09, len: 0.16 }, { f: 784, at: 0.18, len: 0.18 }, { f: 1047, at: 0.27, len: 0.42 }] },
  send: { notes: [{ f: 440, to: 1100, len: 0.22, vol: 0.5 }], air: { from: 700, to: 5200, len: 0.34, vol: 1.2 } },
  receive: { notes: [{ f: 784, len: 0.08, vol: 0.7 }, { f: 988, at: 0.09, len: 0.18, vol: 0.7 }] },
  dark: { notes: [{ f: 392, len: 0.12 }, { f: 294, at: 0.09, len: 0.26 }] },
  light: { notes: [{ f: 659, len: 0.12 }, { f: 988, at: 0.09, len: 0.26 }] },
  ultra: { notes: [{ f: 220, to: 880, len: 0.26 }, { f: 1319, at: 0.2, len: 0.24, vol: 0.6 }] },
  hit: { notes: [{ f: 880, to: 1320, len: 0.07, vol: 0.8 }] },
  miss: { notes: [{ f: 196, to: 130, len: 0.18, vol: 0.9 }] },
  flip: { notes: [{ f: 700, to: 520, len: 0.05, vol: 0.5 }] },
  match: { notes: [{ f: 659, len: 0.08 }, { f: 988, at: 0.07, len: 0.16 }] },
  coin: { notes: [{ f: 1175, len: 0.05 }, { f: 1568, at: 0.05, len: 0.12 }] },
  tick: { notes: [{ f: 1000, len: 0.025, vol: 0.4 }] },
  hint: { notes: [{ f: 523, len: 0.1, vol: 0.6 }, { f: 415, at: 0.09, len: 0.18, vol: 0.6 }] },
  lose: { notes: [{ f: 392, len: 0.16 }, { f: 330, at: 0.14, len: 0.16 }, { f: 262, at: 0.28, len: 0.4 }] },
  lime: { notes: [{ f: 160, to: 1500, len: 0.6, vol: 0.5 }], air: { from: 300, to: 7000, len: 0.7 } },
  gunPistol: { notes: [{ f: 210, to: 70, len: 0.09, vol: 0.9 }], air: { from: 2400, to: 500, len: 0.11, vol: 2.4 } },
  gunSmg: { notes: [{ f: 260, to: 90, len: 0.06, vol: 0.7 }], air: { from: 3000, to: 800, len: 0.08, vol: 2 } },
  gunRifle: { notes: [{ f: 180, to: 60, len: 0.09, vol: 0.9 }], air: { from: 2000, to: 400, len: 0.13, vol: 2.6 } },
  gunShotgun: { notes: [{ f: 130, to: 42, len: 0.2, vol: 1.2 }], air: { from: 1500, to: 200, len: 0.3, vol: 3.4 } },
  gunSniper: { notes: [{ f: 150, to: 40, len: 0.26, vol: 1.2 }], air: { from: 2800, to: 180, len: 0.5, vol: 3.2 } },
  reload: { notes: [{ f: 900, to: 500, len: 0.04, vol: 0.5 }, { f: 420, at: 0.16, len: 0.04, vol: 0.6 }] },
  loaded: { notes: [{ f: 480, len: 0.03, vol: 0.6 }, { f: 860, at: 0.06, len: 0.04, vol: 0.6 }] },
  jump: { air: { from: 300, to: 900, len: 0.14, vol: 0.9 } },
  thud: { notes: [{ f: 110, to: 55, len: 0.1, vol: 0.9 }] },
  doorOpen: { notes: [{ f: 190, to: 260, len: 0.14, vol: 0.35 }], air: { from: 500, to: 1100, len: 0.18, vol: 0.9 } },
  doorShut: { notes: [{ f: 150, to: 80, len: 0.09, vol: 0.8 }], air: { from: 900, to: 300, len: 0.1, vol: 0.9 } },
  chest: { notes: [{ f: 240, to: 360, len: 0.16, vol: 0.5 }, { f: 659, at: 0.16, len: 0.1, vol: 0.6 }, { f: 988, at: 0.24, len: 0.16, vol: 0.6 }] },
  rustle: { air: { from: 1600, to: 3800, len: 0.22, vol: 0.9 } },
  healed: { notes: [{ f: 440, len: 0.1, vol: 0.7 }, { f: 587, at: 0.08, len: 0.1, vol: 0.7 }, { f: 740, at: 0.16, len: 0.2, vol: 0.7 }] },
  broke: { notes: [{ f: 320, to: 120, len: 0.14, vol: 0.8 }], air: { from: 3200, to: 900, len: 0.16, vol: 1.4 } },
  footstep: { air: { from: 420, to: 160, len: 0.07, vol: 0.8 } },
} satisfies Record<string, Sound>
export type SoundName = keyof typeof sounds

// The style changes the character of every sound: wave shape, an overtone, and how long it rings.
const styles = {
  soft: { wave: 'sine', overtone: 0, ring: 1, vol: 1 },
  glass: { wave: 'sine', overtone: 2.76, ring: 2.1, vol: 0.8 },
  arcade: { wave: 'square', overtone: 0, ring: 0.8, vol: 0.32 },
} as const

let ctx: AudioContext | undefined
let noise: AudioBuffer | undefined

function start() {
  if (!getPrefs().sound || reducedNow() || typeof AudioContext === 'undefined') return
  // Browsers allow sound only after a click or key press, so sounds tied to scrolling wait for one.
  if (!ctx && navigator.userActivation && !navigator.userActivation.hasBeenActive) return
  ctx ??= new AudioContext()
  void ctx.resume()
  return ctx
}

function tone(c: AudioContext, n: Note, shift = 1) {
  const style = styles[effects.soundStyle] ?? styles.soft
  const t = c.currentTime + (n.at ?? 0), len = n.len * style.ring, vol = 0.07 * effects.volume * (n.vol ?? 1) * style.vol
  const voice = (f: number, to: number | undefined, loud: number, length: number) => {
    const osc = c.createOscillator(), gain = c.createGain()
    osc.type = style.wave
    osc.frequency.setValueAtTime(f * shift, t)
    if (to) osc.frequency.exponentialRampToValueAtTime(to * shift, t + length)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, loud), t + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
    osc.connect(gain).connect(c.destination)
    osc.start(t); osc.stop(t + length + 0.02)
  }
  voice(n.f, n.to, vol, len)
  if (style.overtone) voice(n.f * style.overtone, n.to && n.to * style.overtone, vol * 0.28, len * 0.6)
}

function air(c: AudioContext, a: { from: number; to: number; len: number; vol?: number }) {
  if (!noise) {
    noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  const src = c.createBufferSource(), band = c.createBiquadFilter(), gain = c.createGain(), t = c.currentTime
  src.buffer = noise; band.type = 'bandpass'; band.Q.value = 1.1
  band.frequency.setValueAtTime(a.from, t); band.frequency.exponentialRampToValueAtTime(a.to, t + a.len)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, 0.035 * effects.volume * (a.vol ?? 1)), t + a.len * 0.35)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + a.len)
  src.connect(band).connect(gain).connect(c.destination)
  src.start(t); src.stop(t + a.len + 0.02)
}

/** Plays a sound if the visitor has turned sound on. */
export function play(name: SoundName) {
  const c = start()
  if (!c || !effects.volume) return
  const s: Sound = sounds[name]
  s.notes?.forEach((n) => tone(c, n))
  if (s.air) air(c, s.air)
}

/** A note that climbs a five-note scale. Used for steps, so progress can be heard. */
const scale = [392, 440, 523, 587, 659, 784, 880, 1047]
export function playStep(i: number) {
  const c = start()
  if (c && effects.volume) tone(c, { f: scale[Math.max(0, i) % scale.length], len: 0.16, vol: 0.7 })
}
