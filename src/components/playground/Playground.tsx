import { useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
import dynamic from 'next/dynamic'
import { headings } from '../../content'
import { reducedNow, setPrefs, usePrefs } from '../../lib/preferences'
import { bestScore, playerName, savePlayerName, type GameId } from '../../lib/scores'
import { play } from '../../lib/sound'
import { Icon } from '../Icon'
import { Reveal } from '../Reveal'
import { SpotlightCard } from '../SpotlightCard'
import { NeonDash } from './NeonDash'
import { Pagoda } from './Pagoda'
import { GUIDES, HowToPlay, type Guide } from './guides'
import { SkyStrike } from './SkyStrike'

// The two 3D games bring in three.js, so they load only when someone opens them.
const Loading = () => <p className="grid h-full place-items-center" role="status">Loading 3D engine…</p>
const CanyonFlight = dynamic(() => import('./CanyonFlight').then((m) => m.CanyonFlight), { ssr: false, loading: Loading })
const LastStand = dynamic(() => import('./LastStand').then((m) => m.LastStand), { ssr: false, loading: Loading })
const LastOneStanding = dynamic(() => import('./LastOneStanding').then((m) => m.LastOneStanding), { ssr: false, loading: Loading })
const RingRun = dynamic(() => import('./RingRun').then((m) => m.RingRun), { ssr: false, loading: Loading })

/** Small looping pictures for the cards. They are CSS only, so they cost nothing while the games are closed. */
const previews: Partial<Record<GameId, ReactNode>> = {
  strike: <div className="pv pv-strike" aria-hidden><i className="e1" /><i className="e2" /><i className="e3" /><b className="s1" /><b className="s2" /><span className="jet" /></div>,
  canyon: <div className="pv pv-canyon" aria-hidden><i className="m1" /><i className="m2" /><i className="dr" /><span className="jet" /></div>,
  arena: <div className="pv pv-arena" aria-hidden><i className="ring" /><b className="u1" /><b className="u2" /><b className="u3" /><b className="me" /></div>,
  royale: <div className="pv pv-royale" aria-hidden><i className="m1" /><i className="m2" /><i className="pagoda" /><b className="flag" /><span className="me" /></div>,
  run: <div className="pv pv-run" aria-hidden><i className="rail l" /><i className="rail r" /><b className="blk" /><b className="rg" /><span className="ball" /></div>,
  dash: <div className="pv pv-dash" aria-hidden><i className="o1" /><i className="o2" /><i className="b1" /><i className="b2" /><span className="ship" /></div>,
  pagoda: <div className="pv pv-pagoda" aria-hidden><i className="moon" /><i className="hill" /><i className="steps" /><b className="f1" /><b className="f2" /><b className="f3" /><b className="f4" /></div>,
}

const games: { id: GameId; title: string; category: string; text: string; tag: string; Game: ComponentType; guide?: Guide }[] = [
  { id: 'dash', title: 'Neon Dash', category: 'Arcade', tag: 'Arcade Challenge', text: 'Steer through a neon grid, grab orbs and dodge blocks as the speed climbs. Three lives.', Game: NeonDash, guide: GUIDES.dash },
  { id: 'pagoda', title: 'Pagoda', category: 'Arcade / stacking', tag: 'Timing Challenge', text: 'Drop each sliding floor onto the tower. Whatever hangs over the edge breaks off, so time it well and build the tallest pagoda in the valley.', Game: Pagoda },
  { id: 'strike', title: 'Sky Strike', category: 'Shooter / levels', tag: 'Fighter Plane Challenge', text: 'Fly a fighter through nine levels. Shoot rocks, drones and heavy ships, grab power-ups and beat a boss every third level.', Game: SkyStrike, guide: GUIDES.strike },
  { id: 'canyon', title: 'Canyon Flight', category: '3D flight', tag: 'Realistic 3D Challenge', text: 'Fly a jet through a mountain canyon in 3D. Thread the gaps, shoot rocks and catch water drops as the canyon speeds up.', Game: CanyonFlight, guide: GUIDES.canyon },
  { id: 'arena', title: 'Last Stand', category: '3D survival', tag: 'Realistic 3D Challenge', text: 'You against twenty bots in a 3D arena with a shrinking safe circle. Dodge, grab medkits and be the last one alive.', Game: LastStand, guide: GUIDES.arena },
  { id: 'run', title: 'Ring Run', category: '3D runner', tag: 'Realistic 3D Challenge', text: 'Roll a chrome ball down an endless blue rail track in 3D. Steer round blocks, jump the gaps and roll through glowing rings as it speeds up.', Game: RingRun, guide: GUIDES.run },
  { id: 'royale', title: 'Last One Standing', category: '3D battle royale', tag: 'Realistic 3D Challenge', text: 'Land on a Himalayan island by parachute and outlast your rivals. Walk, aim and shoot in 3D, and be the last one left. You have three lives.', Game: LastOneStanding, guide: GUIDES.royale },
]
const ids: GameId[] = games.map((g) => g.id)
const readBests = () => Object.fromEntries(ids.map((id) => [id, bestScore(id)])) as Record<GameId, number>

/** The game being played, shown right on the Playground page above the cards. */
function GameView({ id, onClose }: { id: GameId | null; onClose: () => void }) {
  const ref = useRef<HTMLElement>(null)
  const { sound } = usePrefs()
  const [name, setName] = useState(playerName)
  const [full, setFull] = useState(false)
  const game = games.find((g) => g.id === id)

  // Bring the game into view when one is picked.
  useEffect(() => {
    if (!id) return
    ref.current?.scrollIntoView({ behavior: reducedNow() ? 'auto' : 'smooth', block: 'start' })
    ref.current?.focus({ preventScroll: true })
    // The page's background glow stops moving while a game is open, so the game gets all of the graphics card.
    document.documentElement.dataset.playing = 'on'
    return () => { delete document.documentElement.dataset.playing }
  }, [id])
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.fullscreenElement) onClose() }
    const fs = () => setFull(document.fullscreenElement === ref.current)
    window.addEventListener('keydown', esc); document.addEventListener('fullscreenchange', fs)
    return () => { window.removeEventListener('keydown', esc); document.removeEventListener('fullscreenchange', fs) }
  }, [onClose])
  const toggleFull = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void ref.current?.requestFullscreen?.() }

  if (!game) return null
  return (
    <>
    <section ref={ref} tabIndex={-1} aria-label={`${game.title}, now playing`} className={`game-panel card glow-border ${game.guide ? 'mb-6' : 'mb-10'} flex scroll-mt-24 flex-col overflow-hidden outline-none`}>
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-3 sm:px-6">
        <div className="mr-auto min-w-0"><p className="eyebrow">{game.category} · now playing</p><h3 className="truncate text-[1.25rem] font-semibold">{game.title}</h3></div>
        <label className="flex items-center gap-2 text-[0.9rem]"><span className="max-sm:sr-only">Name</span>
          <input className="field !mt-0 !min-h-9 !w-32" maxLength={16} placeholder="Guest" value={name} aria-label="Your name for the leaderboard" onChange={(e) => { setName(e.target.value); savePlayerName(e.target.value) }} />
        </label>
        <button type="button" className="icon-btn" aria-pressed={sound} aria-label={sound ? 'Turn game sound off' : 'Turn game sound on'} title={sound ? 'Sound on' : 'Sound off'} onClick={() => { setPrefs({ sound: !sound }); if (!sound) play('on') }}><Icon name={sound ? 'soundOn' : 'soundOff'} /></button>
        <button type="button" className="icon-btn" aria-pressed={full} aria-label={full ? 'Leave full screen' : 'Play full screen'} title={full ? 'Leave full screen' : 'Full screen'} onClick={toggleFull}><Icon name="expand" /></button>
        <button type="button" className="icon-btn" aria-label="Close game" title="Close (Esc)" onClick={onClose}><Icon name="close" /></button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6"><game.Game key={game.id} /></div>
    </section>
    {/* How to play, in its own section under the game. Pagoda shows its own guide inside the game. */}
    {game.guide && <HowToPlay id={game.id} guide={game.guide} />}
    </>
  )
}

export function Playground() {
  const [active, setActive] = useState<GameId | null>(null)
  const [bests, setBests] = useState<Record<GameId, number>>(readBests)
  const open = (id: GameId) => { play('open'); setActive(id); setBests(readBests()) }
  const close = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen()
    setActive((was) => { if (was) play('close'); return null })
    setBests(readBests())
    document.getElementById('playground')?.scrollIntoView({ behavior: reducedNow() ? 'auto' : 'smooth', block: 'start' })
  }, [])
  return (
    <section id="playground" tabIndex={-1} className="wrap pt-24 pb-16 lg:py-28">
      <Reveal side="left" className="mb-10">
        <p className="eyebrow mb-3">The Playground</p>
        <h2 className="title max-w-[20ch]">{headings.playground}</h2>
        <p className="mt-4 max-w-[60ch] text-[1.1rem]">{headings.playgroundIntro}</p>
      </Reveal>
      <GameView id={active} onClose={close} />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {games.map((g, i) => (
          <Reveal key={g.id} side="grow" delay={i * 0.07} className="grid">
            <SpotlightCard className="glow-border game-card flex flex-col overflow-hidden">
              <div className="game-preview border-b border-line">{previews[g.id]}</div>
              <div className="flex flex-1 flex-col p-5">
                <p className="eyebrow">{g.category}</p>
                <h3 className="mt-2 text-[1.35rem] leading-tight font-semibold tracking-[-0.02em]">{g.title}</h3>
                <p className="text-[0.88rem] text-accent">{g.tag}</p>
                <p className="mt-3">{g.text}</p>
                <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                  <span className="text-[0.85rem]">Best <span className="font-mono text-ink">{bests[g.id]}</span></span>
                  <button type="button" className="btn btn-fill btn-glow !min-h-10" aria-label={`Play ${g.title}`} aria-pressed={active === g.id} onClick={() => open(g.id)}><Icon name="play" size={16} />{active === g.id ? 'Playing' : 'Play'}</button>
                </div>
              </div>
            </SpotlightCard>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
