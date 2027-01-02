import { GUNS, bagRoom, bagUsed, type Royale } from '../../lib/royale/game'
import { HELMET, ITEM_LIST, LEVEL_COLOR, VEST, gearName, type ItemId } from '../../lib/royale/items'

/** The number key that uses each thing from the bag. */
export const ITEM_KEYS: Record<string, ItemId> = { Digit4: 'bandage', Digit5: 'aid', Digit6: 'kit', Digit7: 'drink', Digit8: 'pills' }
const keyOf = (id: ItemId) => Object.keys(ITEM_KEYS).find((k) => ITEM_KEYS[k] === id)!.slice(5)

const Dot = ({ color }: { color: string }) => <span className="inline-block size-2.5 shrink-0 rounded-full" style={{ background: color }} aria-hidden />

/** What you carry: guns, gear, and things to use or put down. The game goes on while it is open. */
export function RoyaleBag({ s, touch, onUse, onDrop, onSlot, onClose }: { s: Royale; touch: boolean; onUse: (id: ItemId) => void; onDrop: (id: ItemId) => void; onSlot: (slot: 1 | 2) => void; onClose: () => void }) {
  const found = s.gun === 'pistol' ? s.stowed : { gun: s.gun, ammo: s.ammo, clip: s.clip }, pistol = s.gun === 'pistol' ? s.clip : s.pistolClip
  const used = bagUsed(s.bag), room = bagRoom(s.bag), have = ITEM_LIST.filter((i) => s.bag.items[i.id] > 0), rounds = Object.entries(s.bag.ammo).filter(([, n]) => n > 0)
  const row = 'flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2', small = 'min-h-9 rounded-md bg-white/15 px-3 text-[0.82rem] hover:bg-white/25 disabled:opacity-40'
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-[#120c20]/45 p-3" onPointerDown={onClose}>
      <section aria-label="Your bag" className="max-h-full w-full max-w-[34rem] overflow-y-auto rounded-2xl bg-[#1c1430]/90 p-4 text-[0.9rem] text-white sm:p-5" onPointerDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3">
          <p className="text-[1.25rem]" style={{ fontFamily: '"Yeseva One", Georgia, serif' }}>Your bag</p>
          <button type="button" className={small} onClick={onClose}>Close{touch ? '' : ' · Tab'}</button>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <button type="button" className={`${row} text-left disabled:opacity-50`} disabled={!found} aria-pressed={s.gun !== 'pistol'} onClick={() => onSlot(1)}><Dot color={found ? GUNS[found.gun].color : '#665c7a'} /><span>{found ? `${GUNS[found.gun].name} ${found.clip} / ${found.ammo - found.clip}` : 'No gun found yet'}</span>{s.gun !== 'pistol' && <span className="ml-auto opacity-70">in hand</span>}</button>
          <button type="button" className={`${row} text-left`} aria-pressed={s.gun === 'pistol'} onClick={() => onSlot(2)}><Dot color={GUNS.pistol.color} /><span>Pistol {pistol} / ∞</span>{s.gun === 'pistol' && <span className="ml-auto opacity-70">in hand</span>}</button>
        </div>
        <ul className="mt-2 grid grid-cols-3 gap-2 text-[0.82rem]">
          {([['vest', s.vest, VEST], ['helmet', s.helmet, HELMET]] as const).map(([g, worn, table]) => <li key={g} className={row}><Dot color={worn ? LEVEL_COLOR[worn.level] : '#665c7a'} />{worn ? `${gearName(g, worn.level)} · ${Math.ceil((worn.hp / table[worn.level].hp) * 100)}%` : `No ${g}`}</li>)}
          <li className={row}><Dot color={s.bag.pack ? LEVEL_COLOR[s.bag.pack] : '#665c7a'} />{s.bag.pack ? gearName('pack', s.bag.pack) : 'No backpack'}</li>
        </ul>
        <p className="mt-3 flex justify-between text-[0.82rem]"><span>Room in the bag</span><span>{used} of {room}</span></p>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-[#f3d27a]" style={{ width: `${Math.min(100, (used / room) * 100)}%` }} /></div>
        <ul className="mt-3 grid gap-2">
          {have.map((i) => (
            <li key={i.id} className={row}>
              <Dot color={i.color} /><span className="font-semibold">{i.name} ×{s.bag.items[i.id]}</span><span className="hidden opacity-75 sm:inline">{i.use}</span>
              <span className="ml-auto flex gap-1.5"><button type="button" className={small} disabled={s.using?.item === i.id} onClick={() => onUse(i.id)}>{s.using?.item === i.id ? 'Using…' : `Use${touch ? '' : ` · ${keyOf(i.id)}`}`}</button><button type="button" className={small} aria-label={`Put down one ${i.name.toLowerCase()}`} onClick={() => onDrop(i.id)}>Drop</button></span>
            </li>
          ))}
          {rounds.map(([g, n]) => <li key={g} className={row}><Dot color={GUNS[g as keyof typeof GUNS].color} /><span>{GUNS[g as keyof typeof GUNS].name} rounds ×{n}</span><span className="ml-auto opacity-75">loaded when you find one</span></li>)}
          {!have.length && !rounds.length && <li className="px-1 opacity-80">Nothing yet. Look inside the houses.</li>}
        </ul>
      </section>
    </div>
  )
}

/** One line of quick keys for what is in the bag. */
export const quickItems = (s: Royale) => ITEM_LIST.filter((i) => s.bag.items[i.id] > 0).map((i) => `${keyOf(i.id)} ${i.name} ×${s.bag.items[i.id]}`).join('   ')
