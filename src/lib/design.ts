import { themeNames, type Design, type Effects, type Palette } from '../schema'

const channel = (h: string, i: number) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
export const luminance = (hex: string) => 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5)
export const contrast = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
export const onColor = (hex: string) => (contrast(hex, '#0e100f') >= contrast(hex, '#ffffff') ? '#0e100f' : '#ffffff')

const mix = (a: string, b: string, pct: number) => `color-mix(in srgb, ${a}, ${b} ${pct}%)`
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number(n) || 0))

function themeCss(name: string, p: Palette, glow: number) {
  const light = luminance(p.page) > 0.4
  const vars = {
    page: p.page, card: p.card, line: p.line, ink: p.ink, body: p.body, accent: p.accent, edge: p.edge, fill: p.fill,
    raise: mix(p.card, p.ink, light ? 7 : 3.5), 'on-fill': onColor(p.fill), badge: mix(p.edge, '#000', name === 'dark' ? 45 : 25), 'fill-hover': mix(p.fill, light ? '#000' : '#fff', 14),
    glow: mix('transparent', p.edge, name === 'dark' ? Math.min(100, glow * 1.6) : glow), dot: mix('transparent', p.ink, light ? 8 : 9),
    glass: mix('transparent', p.card, 80), bad: light ? '#a83a28' : '#f29b8c',
  }
  return `[data-theme='${name}']{${Object.entries(vars).map(([k, v]) => `--${k}:${v}`).join(';')};color-scheme:${light ? 'light' : 'dark'}}`
}

/** The generated part of the stylesheet: everything the CMS can change. */
export function designCss(d: Design, e: Effects) {
  const font = (f: string, end: string) => `'${f} Variable',${end}`
  return `:root{--font-head:${font(d.fonts.heading, 'system-ui,sans-serif')};--font-body:${font(d.fonts.body, 'system-ui,sans-serif')};--font-code:${font(d.fonts.mono, 'ui-monospace,monospace')};`
    + `--head-weight:${clamp(d.headingWeight, 400, 800)};--radius:${clamp(d.radius, 0, 32)}px;--speed:${clamp(e.speed, 0.4, 2.5)};--ticker:${clamp(e.marqueeSeconds, 12, 120)}s}`
    + themeNames.map((t) => themeCss(t, d.colors[t], clamp(e.glow, 0, 60))).join('')
}
export const designAttrs = (e: Effects) => ({
  'data-bg': e.background, 'data-spot': e.spotlight ? 'on' : 'off', 'data-glass': e.glass ? 'on' : 'off', 'data-headline': e.headline ? 'on' : 'off', 'data-reveal': e.reveal ? 'on' : 'off',
})
export function applyDesign(d: Design, e: Effects) {
  let el = document.getElementById('design')
  if (!el) { el = document.createElement('style'); el.id = 'design'; document.head.append(el) }
  el.textContent = designCss(d, e)
  for (const [k, v] of Object.entries(designAttrs(e))) document.documentElement.setAttribute(k, v)
}
