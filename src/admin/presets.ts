import { themeNames, type Palette, type ThemeName } from '../schema'

type Colors = Record<ThemeName, Palette>
/** The colors this site was designed with. */
export const original: Colors = {
  dark: { page: '#000000', card: '#090b09', line: '#2f3a2b', ink: '#ffffff', body: '#c3cac5', accent: '#a3e635', edge: '#84cc16', fill: '#a3e635' },
  light: { page: '#f5f7f3', card: '#ffffff', line: '#d9ded5', ink: '#161917', body: '#4e574f', accent: '#456f0d', edge: '#65a30d', fill: '#84cc16' },
}
type Accent = Pick<Palette, 'accent' | 'edge' | 'fill'>
const accent = (a: string, edge: string, fill = a): Accent => ({ accent: a, edge, fill })
const pick = ({ accent, edge, fill }: Palette): Accent => ({ accent, edge, fill })
export const presets: { name: string; colors: Record<ThemeName, Accent> }[] = [
  { name: 'Lime', colors: { dark: pick(original.dark), light: pick(original.light) } },
  { name: 'Sky', colors: { dark: accent('#7dd3fc', '#38bdf8'), light: accent('#0369a1', '#0284c7', '#38bdf8') } },
  { name: 'Violet', colors: { dark: accent('#c4b5fd', '#a78bfa'), light: accent('#6d28d9', '#7c3aed', '#a78bfa') } },
  { name: 'Amber', colors: { dark: accent('#fcd34d', '#fbbf24'), light: accent('#92400e', '#d97706', '#fbbf24') } },
]
/** Changes only the accent, so custom backgrounds stay. */
export const applyPreset = (colors: Colors, p: (typeof presets)[number]) => Object.fromEntries(themeNames.map((t) => [t, { ...colors[t], ...p.colors[t] }])) as Colors
