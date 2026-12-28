import logos from '../logos.json'
import { usePrefs } from '../lib/preferences'
import { design } from '../content'
import { contrast } from '../lib/design'
import { Icon } from './Icon'

const map = logos as unknown as Record<string, [slug: string, color: string]>
export const findLogo = (name: string) => map[name.toLowerCase().replace(/[^a-z0-9]/g, '')]
// These two are squares with the letters cut out, so the letters need their own color behind them.
const plate: Record<string, string> = { typescript: '#fff', javascript: '#000' }

/** The technology's own logo and color. Black logos switch to the text color where they would disappear. */
export function Logo({ name, size = 22, generic = false }: { name: string; size?: number; generic?: boolean }) {
  const { theme } = usePrefs()
  const found = findLogo(name)
  if (!found) return generic ? <span className="text-accent"><Icon name={/^ci\b|deploy|pipeline/i.test(name) ? 'cycle' : 'code'} size={size} /></span> : null
  const [slug, color] = found
  const fill = !plate[slug] && contrast(color, design.colors[theme].card) < 1.6 ? 'var(--ink)' : color
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="shrink-0" fill={fill}>
      {plate[slug] && <rect x="2" y="2" width="20" height="20" fill={plate[slug]} />}
      <use href={`/logos.svg#${slug}`} />
    </svg>
  )
}
