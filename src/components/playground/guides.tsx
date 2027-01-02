import { useTouch } from './Shell'

/** How to play each game: one line on what to do, then cards of keys and rules. Kept apart from the games so the page can show it without loading them. */
export type Guide = { goal: string; cards: { title: string; touch?: boolean; rows: [string, string][] }[] }

export const GUIDES: Record<'dash' | 'strike' | 'canyon' | 'arena' | 'run' | 'royale', Guide> = {
  dash: {
    goal: 'Steer your ship, collect the cyan orbs and dodge the pink blocks for as long as you can.',
    cards: [
      { title: 'Controls', rows: [['← → or A D', 'Steer'], ['Mouse', 'Steer toward the pointer'], ['P', 'Pause']] },
      { title: 'On a touch screen', touch: true, rows: [['Thumb stick', 'Steer'], ['Drag', 'Steer toward your finger']] },
      { title: 'What you meet', rows: [['Cyan orb', 'Collect it for 50 points'], ['Pink block', 'Costs a life'], ['Lives', 'You have three']] },
      { title: 'Points', rows: [['Time', 'Points for every second you last'], ['Orbs', '50 each'], ['Speed', 'Keeps climbing the longer you last']] },
    ],
  },
  strike: {
    goal: 'Fly through 9 levels. Shoot enough enemies to clear each one, and beat the boss at the end of every third level.',
    cards: [
      { title: 'Controls', rows: [['Arrows or W A S D', 'Fly'], ['Mouse', 'Fly toward the pointer'], ['Space or hold the mouse', 'Fire'], ['B', 'Bomb, clears the screen'], ['P', 'Pause']] },
      { title: 'On a touch screen', touch: true, rows: [['Drag', 'Fly, just above your finger'], ['FIRE', 'Fire'], ['BOMB', 'Clear the screen'], ['Auto-fire', 'Fires for you']] },
      { title: 'What to pick up', rows: [['Green ≡', 'Triple shot for a while'], ['Pink ♥', 'An extra life'], ['Bombs', 'Two to start, one more for each boss'], ['Lives', 'You have three']] },
      { title: 'Points', rows: [['Rock', '10'], ['Drone', '25'], ['Heavy ship', '60'], ['Boss', '500'], ['Level cleared', '100 × the level'], ['Winning', '200 for each life left']] },
    ],
  },
  canyon: {
    goal: 'Fly low through the canyon, steer through the gap in every wall, shoot the rocks and catch water drops as it speeds up.',
    cards: [
      { title: 'Controls', rows: [['Mouse, arrows or W A S D', 'Steer'], ['Space or hold the mouse', 'Fire'], ['Shift', 'Barrel roll, dodges one crash'], ['P', 'Pause']] },
      { title: 'On a touch screen', touch: true, rows: [['Drag or thumb stick', 'Steer'], ['FIRE', 'Fire'], ['ROLL', 'Barrel roll'], ['Auto-fire', 'Fires for you']] },
      { title: 'What you meet', rows: [['Wall', 'Fly through the gap, or you crash'], ['Rock', 'Shoot it before it hits you'], ['Blue drop', 'Every fifth one is an extra life'], ['Roll', 'Ready again after three seconds'], ['Lives', 'You have three']] },
      { title: 'Points', rows: [['Gap flown through', '25'], ['Rock shot', '15'], ['Water drop', '40']] },
    ],
  },
  arena: {
    goal: 'You against 20 bots in a 3D arena. Stay inside the blue circle and be the last one alive.',
    cards: [
      { title: 'Controls', rows: [['Arrows or W A S D', 'Move'], ['Space or hold the mouse', 'Fire at the nearest enemy'], ['Shift', 'Sprint'], ['P', 'Pause']] },
      { title: 'On a touch screen', touch: true, rows: [['Thumb stick', 'Move'], ['FIRE', 'Fire at the nearest enemy'], ['DASH', 'Sprint'], ['Auto-fire', 'Fires for you']] },
      { title: 'Good to know', rows: [['Green dot', 'A medkit, heals you'], ['Blue circle', 'The safe zone. It keeps shrinking'], ['Storm', 'Drains your health outside the circle'], ['Sprint', 'Ready again after two and a half seconds']] },
      { title: 'Points', rows: [['Knock-out', '100'], ['Place', '40 for every player you outlast'], ['Winning', '1000']] },
    ],
  },
  run: {
    goal: 'Roll the chrome ball down the endless track. Steer round pink blocks, jump the gaps and roll through the glowing rings.',
    cards: [
      { title: 'Controls', rows: [['← → or A D', 'Steer'], ['Space, ↑ or click', 'Jump'], ['P', 'Pause']] },
      { title: 'On a touch screen', touch: true, rows: [['Thumb stick', 'Steer'], ['JUMP', 'Jump']] },
      { title: 'What you meet', rows: [['Pink block', 'Steer round it, or lose a life'], ['Gap', 'Jump it, or fall and lose a life'], ['Ring', 'Roll through it for 50 points'], ['Lives', 'You have three']] },
      { title: 'Points', rows: [['Distance', 'One point for every metre'], ['Rings', '50 each'], ['Speed', 'The track keeps getting faster']] },
    ],
  },
  royale: {
    goal: 'Parachute onto the island, search the houses for guns, bandages and armour, stay inside the circle, and knock out all 20 rivals before you lose your three lives.',
    cards: [
      { title: 'Controls', rows: [['W A S D', 'Walk'], ['Shift', 'Run, until you are out of breath'], ['Space', 'Jump, or climb through a window'], ['C', 'Crouch'], ['Z', 'Lie down'], ['Mouse or ← →', 'Look around'], ['Click', 'Shoot where you aim'], ['Right click', 'Hold to zoom in'], ['Q', 'Aim and shoot for you'], ['R', 'Reload'], ['1 and 2', 'Your gun, or the pistol'], ['F or E', 'Open a chest, prop a door, or swap guns'], ['Tab', 'Open your bag'], ['4 to 8', 'Use a bandage, first aid, med kit, drink or painkiller'], ['M', 'Open the map'], ['V', 'Change the view'], ['Esc', 'Pause']] },
      { title: 'On a touch screen', touch: true, rows: [['Left thumb', 'Walk. Push all the way up to run'], ['Right thumb', 'Look around'], ['Round buttons', 'Bag, jump, crouch, zoom, reload and change gun'], ['Face a rival', 'Shoots for you'], ['Swap button', 'Take the gun you stand on'], ['Small map', 'Tap to open']] },
      { title: 'What to pick up', rows: [['Pistol', 'Always with you, never empty'], ['Rifle', 'For rivals far away'], ['Shotgun', 'For rivals up close'], ['SMG', 'Fast, for short range'], ['Sniper', 'Very far, slow, big hits'], ['White box', 'Gives back 50% of your life'], ['Bandage, kits', 'Heal you after a few seconds'], ['Drink, painkiller', 'Heal you slowly'], ['Vest, helmet', 'Take part of each hit'], ['Backpack', 'Room for more']] },
      { title: 'Good to know', rows: [['Lives', 'You have three. Rivals have one'], ['Knock-outs', 'Every rival drops a white box and their gun'], ['The circle', 'It keeps closing. The storm outside hurts'], ['Bushes', 'Hide you until you shoot'], ['Staying low', 'Harder to see and hit, and steadier shots'], ['Houses', 'Doors open for you. Look upstairs for a chest'], ['Head shots', 'Aim a little higher for more damage'], ['Red marks', 'Point to whoever is shooting at you'], ['Points', '100 a knock-out, 500 for winning, 100 per life left']] },
    ],
  },
}

/** The How to play section under a game. On a touch screen the touch controls come first. */
export function HowToPlay({ id, guide }: { id: string; guide: Guide }) {
  const touch = useTouch()
  const cards = touch ? [...guide.cards.filter((c) => c.touch), ...guide.cards.filter((c) => !c.touch)] : guide.cards
  return (
    <section aria-labelledby={`${id}-how`} className="card mb-10 p-5 sm:p-7">
      <h3 id={`${id}-how`} className="text-[1.3rem] font-semibold tracking-[-0.01em] text-ink">How to play</h3>
      <p className="mt-1.5 text-[0.98rem]">{guide.goal}</p>
      <div className={`mt-5 grid gap-3 text-[0.92rem] sm:grid-cols-2 ${cards.length > 3 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
        {cards.map((c) => (
          <div key={c.title} className="rounded-xl border border-line p-3.5">
            <p className="mb-2.5 font-semibold text-ink">{c.title}</p>
            <dl className="grid gap-1.5">{c.rows.map(([k, v]) => <div key={k} className="grid grid-cols-[auto_1fr] items-baseline gap-2"><dt><kbd className="rounded border border-line px-1.5 py-0.5 font-mono text-[0.78rem] text-ink">{k}</kbd></dt><dd>{v}</dd></div>)}</dl>
          </div>
        ))}
      </div>
    </section>
  )
}
