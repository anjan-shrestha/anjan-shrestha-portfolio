import { contrast } from '../lib/design'
import { applyPreset, original, presets } from './presets'
import { themeNames, type Palette, type Site, type ThemeName } from '../schema'

const names: [keyof Palette, string][] = [['page', 'Background'], ['card', 'Cards'], ['line', 'Lines'], ['ink', 'Headings'], ['body', 'Text'], ['accent', 'Links and active items'], ['edge', 'Glow and highlights'], ['fill', 'Buttons']]
const checks: [keyof Palette, keyof Palette, string][] = [['ink', 'page', 'Headings on the background'], ['body', 'page', 'Text on the background'], ['body', 'card', 'Text on cards'], ['accent', 'page', 'Links on the background'], ['accent', 'card', 'Links on cards']]

export function Colors({ site, theme, setTheme, change }: { site: Site; theme: ThemeName; setTheme: (t: ThemeName) => void; change: (path: string[], v: unknown) => void }) {
  const p = site.design.colors[theme]
  const weak = checks.filter(([a, b]) => contrast(p[a], p[b]) < 4.5)
  return (
    <fieldset>
      <legend className="mb-3 text-[1.08rem] font-semibold text-ink">Colors</legend>
      <p id="presets" className="text-ink">Accent for all three themes</p>
      <div className="mt-2 mb-6 flex flex-wrap gap-2" role="group" aria-labelledby="presets">
        {presets.map((x) => <button key={x.name} type="button" className="btn !min-h-10 !px-3" aria-pressed={themeNames.every((t) => site.design.colors[t].accent === x.colors[t].accent)} onClick={() => change(['design', 'colors'], applyPreset(site.design.colors, x))}><span className="size-4 rounded-full" style={{ background: x.colors.dark.fill }} />{x.name}</button>)}
      </div>
      <div className="seg mb-4" role="group" aria-label="Theme to edit">{themeNames.map((t) => <button key={t} type="button" aria-pressed={t === theme} onClick={() => setTheme(t)}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div>
      <div className="grid gap-1">
        {names.map(([k, label]) => (
          <div key={k} className="flex min-h-12 items-center gap-3 border-b border-line">
            <input type="color" aria-label={`${label} color`} value={p[k]} onChange={(e) => change(['design', 'colors', theme, k], e.target.value)} className="size-9 shrink-0 cursor-pointer rounded-lg border border-line bg-transparent p-0.5" />
            <span className="flex-1 text-ink">{label}</span>
            <input key={p[k]} aria-label={`${label} hex code`} defaultValue={p[k]} spellCheck={false} className="w-24 rounded-lg border border-line bg-page px-2 py-1.5 font-mono text-[0.85rem] text-ink"
              onBlur={(e) => { if (/^#[0-9a-f]{6}$/i.test(e.target.value.trim())) change(['design', 'colors', theme, k], e.target.value.trim().toLowerCase()); else e.target.value = p[k] }} />
          </div>
        ))}
      </div>
      <button type="button" className="link mt-4" onClick={() => change(['design', 'colors', theme], original[theme])}>Reset the {theme} theme to its original colors</button>
      {weak.length > 0 && <div role="status" className="mt-4 rounded-xl border border-line bg-raise p-4 text-ink"><p>Hard to read in this theme:</p><ul className="mt-1 list-disc pl-5">{weak.map(([a, b, l]) => <li key={l}>{l} ({contrast(p[a], p[b]).toFixed(1)} to 1, aim for 4.5)</li>)}</ul></div>}
    </fieldset>
  )
}
