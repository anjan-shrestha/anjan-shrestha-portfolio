import { showToast } from '../lib/actions'
import { reducedNow, setPrefs, usePrefs, useReduced } from '../lib/preferences'
import { play } from '../lib/sound'
import { Icon } from './Icon'
import { ThemeSwitch } from './ThemeSwitch'

/** Always in view on desktop; on phones it appears once sound is on. */
export function MuteButton() {
  const { sound } = usePrefs()
  const label = sound ? 'Mute sound' : 'Turn sound on'
  return (
    <button type="button" className={`icon-btn ${sound ? '' : 'max-[1179px]:!hidden'}`} aria-label={label} title={label}
      onClick={() => { play('close'); setPrefs({ sound: !sound }); if (!sound) play('on'); if (!sound && reducedNow()) showToast('Sound stays quiet while motion is reduced') }}><Icon name={sound ? 'soundOn' : 'soundOff'} /></button>
  )
}

export function DisplayOptions({ withSound = false }: { withSound?: boolean }) {
  const { sound } = usePrefs()
  const reduced = useReduced()
  const row = 'flex min-h-11 w-full items-center justify-between gap-6 text-ink'
  return (
    <div className="grid">
      <div className={row}>Theme<ThemeSwitch /></div>
      {withSound && <button type="button" className={row} aria-pressed={sound} onClick={() => { play('close'); setPrefs({ sound: !sound }); if (!sound) play('on') }}>Sound<span className="flex items-center gap-2 text-body">{sound ? 'On' : 'Off'}<Icon name={sound ? 'soundOn' : 'soundOff'} /></span></button>}
      {withSound && sound && reduced && <p className="text-[0.85rem]">Sound stays quiet while motion is reduced.</p>}
    </div>
  )
}
/** The nav's theme button. */
export const DisplayMenu = ThemeSwitch
