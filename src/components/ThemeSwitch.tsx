import { setPrefs, usePrefs } from '../lib/preferences'
import { play } from '../lib/sound'
import { Icon } from './Icon'

/** One button that switches between the two themes. It shows the theme you will get. */
export function ThemeSwitch() {
  const { theme } = usePrefs()
  const next = theme === 'dark' ? 'light' : 'dark'
  const label = `Switch to ${next} theme`
  return <button type="button" className="icon-btn" aria-label={label} title={label} onClick={() => { play(next); setPrefs({ theme: next }) }}><Icon name={next} /></button>
}
