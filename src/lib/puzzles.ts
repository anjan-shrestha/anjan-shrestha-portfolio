export type Level = 'easy' | 'medium' | 'hard'
export type Puzzle = { kind: 'Number sequence' | 'Pattern' | 'Logic'; prompt: string; shown?: string[]; options: string[]; answer: number; hint: string; explain: string }
export type Rng = () => number

export const levels: { id: Level; label: string; seconds: number; multiplier: number; blurb: string }[] = [
  { id: 'easy', label: 'Easy', seconds: 30, multiplier: 1, blurb: 'Warm up' },
  { id: 'medium', label: 'Medium', seconds: 25, multiplier: 1.5, blurb: 'Think twice' },
  { id: 'hard', label: 'Hard', seconds: 20, multiplier: 2, blurb: 'No mercy' },
]
export const QUESTIONS = 10

/** A small seeded generator, so tests can repeat a game exactly. */
export function seeded(seed: number): Rng {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const int = (r: Rng, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1))
const pick = <T,>(r: Rng, list: readonly T[]): T => list[Math.floor(r() * list.length)]
function shuffle<T>(r: Rng, list: T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

/** Puts the right answer among wrong ones in a random place. Wrong answers are never repeated. */
function choices(r: Rng, right: string, wrong: string[], count = 4) {
  const others = [...new Set(wrong)].filter((w) => w !== right).slice(0, count - 1)
  const options = shuffle(r, [right, ...others])
  return { options, answer: options.indexOf(right) }
}

type Seq = { terms: number[]; hint: string; explain: string }
const sequences: Record<Level, ((r: Rng) => Seq)[]> = {
  easy: [
    (r) => { const a = int(r, 1, 20), d = int(r, 2, 9); return { terms: Array.from({ length: 7 }, (_, i) => a + d * i), hint: 'Look at how much each number grows.', explain: `Each number is ${d} more than the one before.` } },
    (r) => { const a = int(r, 1, 4), k = pick(r, [2, 3]); return { terms: Array.from({ length: 6 }, (_, i) => a * k ** i), hint: 'Each number is a multiple of the last one.', explain: `Each number is ${k} times the one before.` } },
    (r) => { const s = int(r, 0, 3); return { terms: Array.from({ length: 6 }, (_, i) => (i + 1 + s) ** 2), hint: 'These are all square numbers.', explain: 'Each number is a square: 1, 4, 9, 16, and so on.' } },
    (r) => { const a = int(r, 60, 120), d = int(r, 3, 8); return { terms: Array.from({ length: 7 }, (_, i) => a - d * i), hint: 'The numbers are going down.', explain: `Each number is ${d} less than the one before.` } },
  ],
  medium: [
    (r) => { const a = int(r, 1, 9), x = int(r, 2, 5), y = int(r, 6, 10); const t = [a]; for (let i = 1; i < 8; i++) t.push(t[i - 1] + (i % 2 ? x : y)); return { terms: t, hint: 'Two different steps take turns.', explain: `The steps alternate: +${x}, +${y}, +${x}, +${y}.` } },
    (r) => { const a = int(r, 1, 3), b = int(r, 1, 4); const t = [a, b]; for (let i = 2; i < 8; i++) t.push(t[i - 1] + t[i - 2]); return { terms: t, hint: 'Each number comes from the two before it.', explain: 'Each number is the sum of the two numbers before it.' } },
    (r) => { const a = int(r, 1, 4), k = int(r, 2, 3), c = int(r, 1, 3); const t = [a]; for (let i = 1; i < 8; i++) t.push(t[i - 1] * k + c); return { terms: t, hint: 'Multiply, then add a small number.', explain: `Each number is the last one times ${k}, plus ${c}.` } },
    (r) => { const s = int(r, 1, 6); return { terms: Array.from({ length: 7 }, (_, i) => (i + 1) * (i + 2) / 2 + s - 1), hint: 'The gaps are 2, 3, 4, 5…', explain: 'The gaps between numbers grow by one each time.' } },
  ],
  hard: [
    (r) => { const a = int(r, 1, 5), d1 = int(r, 1, 3), d2 = int(r, 1, 3); const t = [a]; let d = d1; for (let i = 1; i < 8; i++) { t.push(t[i - 1] + d); d += d2 } return { terms: t, hint: 'Look at the gaps, then at how the gaps change.', explain: `The gaps are ${d1}, ${d1 + d2}, ${d1 + 2 * d2}… so the gap grows by ${d2} each time.` } },
    (r) => { const a = int(r, 2, 6), b = int(r, 20, 40), da = int(r, 2, 5), db = int(r, 3, 6); const t: number[] = []; for (let i = 0; i < 4; i++) t.push(a + da * i, b - db * i); return { terms: t, hint: 'Two sequences are woven together. Read every second number.', explain: `Odd places go up by ${da}. Even places go down by ${db}.` } },
    (r) => { const k = int(r, 2, 4); return { terms: Array.from({ length: 8 }, (_, i) => (i + 1) ** 3 + k * (i + 1)), hint: 'Think about cubes, plus something small.', explain: `Each number is n cubed plus ${k}n.` } },
    (r) => { const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43]; const s = int(r, 0, 4); return { terms: primes.slice(s, s + 8), hint: 'Each number can only be divided by 1 and itself.', explain: 'These are prime numbers in order.' } },
    (r) => { const a = int(r, 2, 5); const t = [a]; for (let i = 1; i < 8; i++) t.push(t[i - 1] * 2 - (i % 2 ? 1 : 0)); return { terms: t, hint: 'Double it, then sometimes take one away.', explain: 'Double each number, subtracting 1 every other step.' } },
  ],
}

function numberPuzzle(level: Level, r: Rng): Puzzle {
  const seq = pick(r, sequences[level])(r)
  const shown = seq.terms.slice(0, level === 'easy' ? 5 : level === 'medium' ? 6 : 7)
  const next = seq.terms[shown.length]
  const gap = Math.max(1, Math.abs(next - shown[shown.length - 1]))
  const near = [next + 1, next - 1, next + 2, next - 2, next + gap, next - gap, shown[shown.length - 1] + gap * 2, next * 2]
  const { options, answer } = choices(r, String(next), near.filter((n) => n > 0).map(String))
  return { kind: 'Number sequence', prompt: 'What number comes next?', shown: [...shown.map(String), '?'], options, answer, hint: seq.hint, explain: seq.explain }
}

const glyphs = ['▲', '●', '■', '◆', '★', '✚']
function patternPuzzle(level: Level, r: Rng): Puzzle {
  const set = shuffle(r, glyphs)
  const [a, b, c, d] = set
  const forms: Record<Level, (() => { shown: string[]; next: string; hint: string; explain: string })[]> = {
    easy: [
      () => ({ shown: [a, b, a, b, a, b, a], next: b, hint: 'Two shapes take turns.', explain: 'The pattern repeats every 2 shapes.' }),
      () => ({ shown: [a, b, c, a, b, c, a, b], next: c, hint: 'Find the group of shapes that repeats.', explain: 'The pattern repeats every 3 shapes.' }),
    ],
    medium: [
      () => ({ shown: [a, a, b, a, a, b, a, a], next: b, hint: 'Count how many of the same shape come before a different one.', explain: 'Two of the first shape, then one of the second, over and over.' }),
      () => ({ shown: [a, b, c, d, a, b, c, d, a, b], next: c, hint: 'Four shapes repeat.', explain: 'The pattern repeats every 4 shapes.' }),
      () => ({ shown: [a, b, c, b, a, b, c, b, a, b], next: c, hint: 'It goes forward, then back through the middle.', explain: 'The group is a, b, c, b and then it starts again.' }),
    ],
    hard: [
      () => ({ shown: [a, b, b, a, b, b, a, b, b, a], next: b, hint: 'Look for a group of three.', explain: 'The group is one shape, then two of another.' }),
      () => ({ shown: [a, b, a, c, a, b, a, c, a, b, a], next: c, hint: 'One shape appears every second place. What fills the gaps?', explain: 'Every second shape is the same; the others cycle through two shapes.' }),
      () => ({ shown: [a, b, c, c, b, a, a, b, c, c, b], next: a, hint: 'Part of it is a mirror image.', explain: 'The group is a, b, c, c, b, a, which mirrors itself.' }),
    ],
  }
  const f = pick(r, forms[level])()
  const wrong = shuffle(r, set.filter((g) => g !== f.next))
  const { options, answer } = choices(r, f.next, wrong)
  return { kind: 'Pattern', prompt: 'Which shape comes next?', shown: [...f.shown, '?'], options, answer, hint: f.hint, explain: f.explain }
}

const names = ['Asha', 'Bikram', 'Chandra', 'Dipa', 'Eshan', 'Farah', 'Gita', 'Hari']
const traits = [{ big: 'taller', small: 'shorter', most: 'tallest', least: 'shortest' }, { big: 'older', small: 'younger', most: 'oldest', least: 'youngest' }, { big: 'faster', small: 'slower', most: 'fastest', least: 'slowest' }]
function orderPuzzle(level: Level, r: Rng): Puzzle {
  const count = level === 'easy' ? 3 : level === 'medium' ? 4 : 5
  const people = shuffle(r, names).slice(0, count) // from largest to smallest
  const t = pick(r, traits)
  const facts = people.slice(0, -1).map((p, i) => (r() < 0.5 ? `${p} is ${t.big} than ${people[i + 1]}.` : `${people[i + 1]} is ${t.small} than ${p}.`))
  const ask = level === 'hard' ? 'middle' : pick(r, ['most', 'least'] as const)
  const right = ask === 'most' ? people[0] : ask === 'least' ? people.at(-1)! : people[Math.floor(count / 2)]
  const question = ask === 'middle' ? `Who is in the middle (neither the ${t.most} nor the ${t.least})?` : `Who is the ${t[ask]}?`
  const { options, answer } = choices(r, right, people.filter((p) => p !== right))
  return { kind: 'Logic', prompt: `${shuffle(r, facts).join(' ')} ${question}`, options, answer, hint: `Put the names in a line from ${t.most} to ${t.least}.`, explain: `The order is ${people.join(', then ')}.` }
}

type Fixed = { q: string; right: string; wrong: string[]; hint: string; explain: string }
const bank: Record<Level, Fixed[]> = {
  easy: [
    { q: 'All birds have feathers. A robin is a bird. What follows?', right: 'A robin has feathers.', wrong: ['A robin cannot fly.', 'All feathers belong to robins.', 'Only robins are birds.'], hint: 'Start from the group "birds".', explain: 'A robin belongs to the group that has feathers.' },
    { q: 'Which word does not belong: Apple, Banana, Carrot, Mango?', right: 'Carrot', wrong: ['Apple', 'Banana', 'Mango'], hint: 'Three are fruits.', explain: 'Carrot is a vegetable; the others are fruits.' },
    { q: 'Today is Wednesday. What day was it two days ago?', right: 'Monday', wrong: ['Tuesday', 'Sunday', 'Friday'], hint: 'Count backwards, one day at a time.', explain: 'Tuesday is one day ago, so Monday is two days ago.' },
    { q: 'A box holds 3 red balls and 3 blue balls. You take 1 without looking. Which colour can you not rule out?', right: 'Both colours', wrong: ['Only red', 'Only blue', 'Neither'], hint: 'Is there any reason to prefer one?', explain: 'Both colours are equally possible.' },
    { q: 'If you rearrange the letters "CIFAIPC", you get the name of an…', right: 'Ocean', wrong: ['Animal', 'City', 'Country'], hint: 'Pacific.', explain: 'The letters spell PACIFIC.' },
  ],
  medium: [
    { q: 'If it rains, the ground gets wet. The ground is not wet. What must be true?', right: 'It did not rain.', wrong: ['It rained a little.', 'It will rain soon.', 'The ground is dry because of the sun.'], hint: 'If rain always makes the ground wet, what does a dry ground tell you?', explain: 'If it had rained the ground would be wet, so it did not rain.' },
    { q: 'All developers drink tea. Some tea drinkers are runners. Which statement must be true?', right: 'Nothing certain about developers and running.', wrong: ['All developers are runners.', 'No developers are runners.', 'All runners are developers.'], hint: 'Do the two groups have to overlap?', explain: 'The runners who drink tea might not be developers, so nothing is certain.' },
    { q: 'A clock shows 3:15. What is the angle between the hands?', right: '7.5°', wrong: ['0°', '15°', '90°'], hint: 'The hour hand has moved a quarter of the way to 4.', explain: 'The minute hand is at 90°, the hour hand at 97.5°, so the angle is 7.5°.' },
    { q: 'Two numbers add to 20 and differ by 4. What is the larger?', right: '12', wrong: ['10', '14', '16'], hint: 'The numbers sit 2 on either side of 10.', explain: '12 + 8 = 20, and 12 - 8 = 4.' },
    { q: 'Which is the odd one out: 16, 25, 36, 48, 49?', right: '48', wrong: ['16', '25', '49'], hint: 'Think of square numbers.', explain: 'All the others are perfect squares.' },
  ],
  hard: [
    { q: 'You are in a race and pass the person in second place. What place are you in?', right: 'Second', wrong: ['First', 'Third', 'It depends on how many are racing'], hint: 'Who is now behind you?', explain: 'You take their place, which is second.' },
    { q: 'Some engineers are artists. All artists are curious. Which must be true?', right: 'Some engineers are curious.', wrong: ['All engineers are curious.', 'No artists are engineers.', 'All curious people are artists.'], hint: 'Follow the engineers who are artists.', explain: 'Those engineers are artists, and every artist is curious.' },
    { q: 'If the 5th of the month is two days after Friday, what day is the 1st?', right: 'Wednesday', wrong: ['Monday', 'Thursday', 'Saturday'], hint: 'Two days after Friday is Sunday. Count back from the 5th.', explain: 'The 5th is a Sunday. Four days earlier is Wednesday.' },
    { q: 'A bat and a ball cost 110 together. The bat costs 100 more than the ball. How much is the ball?', right: '5', wrong: ['10', '15', '1'], hint: 'If the ball is 10, the bat would be 110 and the total 120.', explain: 'Ball 5, bat 105: the bat is 100 more, and together they cost 110.' },
    { q: 'Five machines make 5 gadgets in 5 minutes. How long do 100 machines take to make 100 gadgets?', right: '5 minutes', wrong: ['100 minutes', '20 minutes', '1 minute'], hint: 'How long does one machine take to make one gadget?', explain: 'Each machine makes a gadget in 5 minutes, so 100 machines make 100 in 5 minutes.' },
  ],
}
function fixedPuzzle(level: Level, r: Rng, taken: Set<string>): Puzzle {
  const pool = bank[level].filter((f) => !taken.has(f.q))
  const f = pick(r, pool.length ? pool : bank[level])
  taken.add(f.q)
  const { options, answer } = choices(r, f.right, f.wrong)
  return { kind: 'Logic', prompt: f.q, options, answer, hint: f.hint, explain: f.explain }
}

/** A full game: a mix of sequences, patterns and reasoning, never repeating a fixed question. */
export function makeGame(level: Level, r: Rng = Math.random, count = QUESTIONS): Puzzle[] {
  const taken = new Set<string>()
  const order = shuffle(r, Array.from({ length: count }, (_, i) => ['num', 'num', 'pat', 'logic', 'num', 'pat', 'order', 'logic', 'num', 'pat'][i % 10]))
  return order.map((t) => t === 'num' ? numberPuzzle(level, r) : t === 'pat' ? patternPuzzle(level, r) : t === 'order' ? orderPuzzle(level, r) : fixedPuzzle(level, r, taken))
}

export const HINT_COST = 30
/** Points for one answer: a base for being right, a bonus for speed and streaks, and a cost for a hint. */
export function scoreAnswer(o: { level: Level; correct: boolean; secondsLeft: number; hinted: boolean; streak: number }) {
  if (!o.correct) return 0
  const mult = levels.find((l) => l.id === o.level)!.multiplier
  return Math.max(10, Math.round((100 + Math.max(0, o.secondsLeft) * 3 + Math.min(o.streak, 5) * 10 - (o.hinted ? HINT_COST : 0)) * mult))
}
