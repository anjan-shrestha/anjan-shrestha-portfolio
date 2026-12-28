import { setPrefs, themes, usePrefs } from '../lib/preferences'
import { play } from '../lib/sound'
import { Icon } from './Icon'

export function ThemeSwitch() {
  const { theme } = usePrefs()
  return (
    <div role="group" aria-label="Theme" className="flex">
      {themes.map((t) => (
        <button key={t} type="button" className="icon-btn" aria-label={`${t[0].toUpperCase()}${t.slice(1)} theme`} title={`${t[0].toUpperCase()}${t.slice(1)}`}
          aria-pressed={theme === t} onClick={() => { play(t); setPrefs({ theme: t }) }}><Icon name={t} /></button>
      ))}
    </div>
  )
}
