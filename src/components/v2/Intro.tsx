import { useEffect } from 'react'
import { site } from '../../content'
import { setPrefs, usePrefs } from '../../lib/preferences'
import { play } from '../../lib/sound'
import { Icon } from '../Icon'

const fields = [['Full name', 'w-4/5'], ['ID number', 'w-3/5'], ['Document', 'w-11/12']] as const

/** A short opening: an application form fills in and gets approved. Esc or the button skips it. */
export function Intro({ onDone }: { onDone: () => void }) {
  const { sound } = usePrefs()
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onDone() }
    const end = setTimeout(onDone, 3700)
    const ding = setTimeout(() => play('success'), 2400)
    window.addEventListener('keydown', key)
    return () => { clearTimeout(end); clearTimeout(ding); window.removeEventListener('keydown', key) }
  }, [onDone])
  return (
    <div className="v2-intro" role="dialog" aria-label="Introduction">
      <div className="grid w-[min(1080px,100%-3rem)] items-center gap-10 md:grid-cols-2">
        <h1 className="text-[clamp(2.8rem,8vw,5.6rem)] leading-[0.98] font-semibold text-ink">
          <span className="block">Behind the forms.</span>
          <span className="block text-accent">Built for banks.</span>
        </h1>
        <div className="mx-auto w-full max-w-sm rounded-3xl border border-line bg-card p-6 shadow-[0_30px_60px_-30px_rgb(91_61_245/0.45)]" aria-hidden>
          <div className="flex items-center gap-3">
            <img src="/images/avatar-cartoon.png" alt="" className="size-11 rounded-full bg-raise object-cover object-top" />
            <div><p className="text-[0.95rem] font-semibold text-ink">{site.name}</p><p className="text-[0.8rem]">Account application</p></div>
          </div>
          <div className="mt-6 grid gap-4">
            {fields.map(([label, w], i) => (
              <div key={label}><p className="mb-1.5 text-[0.78rem]">{label}</p><div className="h-3 rounded-full bg-raise"><div className={`v2-field h-full rounded-full bg-edge ${w}`} style={{ animationDelay: `${0.5 + i * 0.5}s` }} /></div></div>
            ))}
          </div>
          <div className="v2-pop mt-6 flex w-fit items-center gap-2 rounded-full bg-accent px-4 py-1.5 text-[0.85rem] text-on-fill"><Icon name="check" size={16} />Approved</div>
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-1.5 bg-line"><div className="v2-bar h-full bg-accent" /></div>
      <button type="button" className="absolute bottom-6 left-6 grid size-11 place-items-center rounded-full border border-line bg-card text-ink" aria-label={sound ? 'Mute sound' : 'Turn sound on'} aria-pressed={sound}
        onClick={() => { setPrefs({ sound: !sound }); if (!sound) play('on') }}><Icon name={sound ? 'soundOn' : 'soundOff'} /></button>
      <button type="button" className="absolute right-6 bottom-6 rounded-full border border-line bg-card px-4 py-2 text-[0.9rem] text-ink" onClick={onDone}>Skip intro <kbd className="ml-2 font-mono text-[0.75rem] text-body">Esc</kbd></button>
    </div>
  )
}
