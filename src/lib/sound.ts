import { getPrefs, reducedNow } from './preferences'

let ctx: AudioContext | undefined
/** A very short, quiet click. Only called from click and key handlers. */
export function tick(pitch = 520) {
  if (!getPrefs().sound || reducedNow() || typeof AudioContext === 'undefined') return
  ctx ??= new AudioContext()
  void ctx.resume()
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  const t = ctx.currentTime
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(pitch, t)
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.6, t + 0.04)
  gain.gain.setValueAtTime(0.05, t)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05)
  osc.connect(gain).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + 0.06)
}
