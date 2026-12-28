import { useState } from 'react'
import { ticker } from '../content'
import { useReduced } from '../lib/preferences'
import { Icon } from './Icon'
import { findLogo, Logo } from './Logo'

export function Marquee() {
  const [paused, setPaused] = useState(false)
  const reduced = useReduced()
  const list = (hidden: boolean) => (
    <ul className="flex" aria-hidden={hidden || undefined}>
      {ticker.map((t) => <li key={t} title={t} className="flex items-center px-7 text-[1.3rem] whitespace-nowrap text-ink sm:px-9">{findLogo(t) ? <><Logo name={t} size={46} /><span className="sr-only">{t}</span></> : t}</li>)}
    </ul>
  )
  return (
    <div className="flex items-center border-y border-line py-6">
      {!reduced && <button type="button" className="icon-btn mx-3" aria-label={paused ? 'Play ticker' : 'Pause ticker'} onClick={() => setPaused(!paused)}><Icon name={paused ? 'play' : 'pause'} /></button>}
      <div className="ticker min-w-0 flex-1" data-paused={paused}><div>{list(false)}{list(true)}</div></div>
    </div>
  )
}
