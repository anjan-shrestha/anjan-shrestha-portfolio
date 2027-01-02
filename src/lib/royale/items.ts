/** What you can carry in Last One Standing besides guns: medical things, spare rounds, and gear you wear. */
export type ItemId = 'bandage' | 'aid' | 'kit' | 'drink' | 'pills'
/**
 * `time` is how long using one takes, in seconds. `heal` gives back that much, up to `upTo`. `boost` heals slowly and quickens your step for that many seconds.
 * `weight` is the room it takes in the bag.
 */
export type Item = { id: ItemId; name: string; time: number; heal: number; upTo: number; boost: number; weight: number; color: string; use: string }
export const ITEMS: Record<ItemId, Item> = {
  bandage: { id: 'bandage', name: 'Bandage', time: 2, heal: 15, upTo: 75, boost: 0, weight: 1, color: '#d8d2c8', use: '+15, up to 75%' },
  aid: { id: 'aid', name: 'First aid kit', time: 4, heal: 75, upTo: 75, boost: 0, weight: 2, color: '#4cc9f0', use: 'up to 75%' },
  kit: { id: 'kit', name: 'Med kit', time: 6, heal: 100, upTo: 100, boost: 0, weight: 4, color: '#c77dff', use: 'up to 100%' },
  drink: { id: 'drink', name: 'Energy drink', time: 2.5, heal: 0, upTo: 100, boost: 20, weight: 1, color: '#7bd36a', use: 'heals slowly, 20 s' },
  pills: { id: 'pills', name: 'Painkiller', time: 3.5, heal: 0, upTo: 100, boost: 40, weight: 1, color: '#4cc9f0', use: 'heals slowly, 40 s' },
}
export const ITEM_LIST = Object.values(ITEMS)
export const BOOST_MAX = 60
/** Life a second, and how much faster you move, while a boost lasts. */
export const BOOST_HEAL = 1
export const BOOST_SPEED = 1.06

/** Room in the bag with no backpack, then with a backpack of level 1, 2 and 3. Rounds take one place for every 15. */
export const ROOM = [12, 20, 28, 36]
export const ROUNDS_PER_PLACE = 15

export type GearId = 'vest' | 'helmet' | 'pack'
/** By level, 1 to 3: the part of a hit it takes, and how much it can take before it breaks. Helmets only count for hits to the head. */
export const VEST = [{ cut: 0, hp: 0 }, { cut: 0.25, hp: 60 }, { cut: 0.35, hp: 90 }, { cut: 0.45, hp: 120 }]
export const HELMET = [{ cut: 0, hp: 0 }, { cut: 0.3, hp: 40 }, { cut: 0.45, hp: 70 }, { cut: 0.6, hp: 100 }]
export const LEVEL_COLOR = ['#d8d2c8', '#7bd36a', '#4cc9f0', '#c77dff']
export const gearName = (g: GearId, level: number) => `${g === 'vest' ? 'Vest' : g === 'helmet' ? 'Helmet' : 'Backpack'} ${level}`
/** What is worn: its level, and how much more it can take. */
export type Worn = { level: number; hp: number }

export type Found = { kind: 'gun' | 'ammo' } | { kind: 'item'; item: ItemId } | { kind: 'gear'; gear: GearId; level: number }
/** How often each thing turns up inside houses, out of 100. */
const TABLE: [number, Found][] = [
  [20, { kind: 'gun' }], [22, { kind: 'ammo' }],
  [17, { kind: 'item', item: 'bandage' }], [8, { kind: 'item', item: 'aid' }], [2, { kind: 'item', item: 'kit' }], [9, { kind: 'item', item: 'drink' }], [5, { kind: 'item', item: 'pills' }],
  [7, { kind: 'gear', gear: 'vest', level: 1 }], [6, { kind: 'gear', gear: 'helmet', level: 1 }], [4, { kind: 'gear', gear: 'pack', level: 1 }],
]
/** Something to find. Chests give better things: no bandages or loose rounds, and higher levels of gear. */
export function findLoot(rand: () => number, chest = false): Found {
  const table = chest ? TABLE.filter(([, f]) => f.kind !== 'ammo' && !(f.kind === 'item' && f.item === 'bandage')) : TABLE
  let k = rand() * table.reduce((sum, [n]) => sum + n, 0), found = table[0][1]
  for (const [n, f] of table) { if (k < n) { found = f; break } k -= n }
  if (found.kind !== 'gear') return found
  const l = rand()
  return { ...found, level: chest ? (l < 0.6 ? 2 : 3) : l < 0.65 ? 1 : l < 0.93 ? 2 : 3 }
}
