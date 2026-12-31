// The rules of Pagoda. No drawing and no browser APIs in here.
// Copied as given in the game's brief; only TypeScript types were added, so it plays exactly like the original.
// Across, 0 is the middle of the tower.

export type Floor = { x: number; width: number }
export type Moving = Floor & { direction: number }
export type Piece = { x: number; width: number; level: number; side: number; age: number }
export type Game = {
  width: number
  height: number
  time: number
  over: boolean
  floors: Floor[]
  next: Moving
  streak: number
  pieces: Piece[]
  placed: number
  camera: number
  message?: { text: string; age: number }
  missed?: number
}
export type PagodaEvent = 'floor' | 'perfect' | 'wider' | 'miss' | 'over'

export const WORLD_HEIGHT = 640;

/** The width of the first floor. Later floors are never wider. */
export const BASE_WIDTH = 210;

export const FLOOR_HEIGHT = 46;

/** The top of the stone steps that the tower stands on. */
export const STEPS_HEIGHT = 96;

/** Anything narrower than this is too thin to stand. */
export const THINNEST = 8;

export const PERFECT_ROW = 3;

export const FALL_TIME = 1.1;

export function speed(floors: number) {
  return 165 + Math.min(floors * 7, 250);
}

/** How close to the middle counts as perfect. */
export function slack(floors: number) {
  return 4 + speed(floors) * 0.011;
}

/** How far to each side the next floor travels. */
export function reach(width: number) {
  return Math.min(width / 2 - 20, 250);
}

export function createGame(width: number, height: number): Game {
  return {
    width,
    height,
    time: 0,
    over: false,
    floors: [],
    next: { x: -reach(width), width: BASE_WIDTH, direction: 1 },
    streak: 0,
    pieces: [],
    placed: 1,
    camera: 0,
  };
}

export function score(game: Game) {
  return game.floors.length;
}

export function drop(game: Game): PagodaEvent[] {
  const { floors, next } = game;
  const below = floors[floors.length - 1] ?? { x: 0, width: BASE_WIDTH };
  const level = floors.length;
  const off = next.x - below.x;
  const side = off < 0 ? -1 : 1;
  const events: PagodaEvent[] = ["floor"];
  let floor: Floor;
  if (Math.abs(off) <= slack(level)) {
    floor = { x: below.x, width: next.width };
    game.streak += 1;
    events[0] = "perfect";
    game.message = { text: "Perfect", age: 0 };
    if (game.streak >= PERFECT_ROW && floor.width < BASE_WIDTH) {
      floor.width = Math.min(BASE_WIDTH, floor.width + 14);
      events[0] = "wider";
      game.message = { text: `${game.streak} in a row, wider floor`, age: 0 };
    }
  }
  else {
    const left = Math.max(next.x - next.width / 2, below.x - below.width / 2);
    const right = Math.min(next.x + next.width / 2, below.x + below.width / 2);
    game.streak = 0;
    if (right - left < THINNEST) {
      game.pieces.push({ x: next.x, width: next.width, level, side, age: 0 });
      game.missed = 0;
      return ["miss"];
    }
    floor = { x: (left + right) / 2, width: right - left };
    const cut = next.width - floor.width;
    game.pieces.push({
      x: side < 0 ? left - cut / 2 : right + cut / 2,
      width: cut,
      level,
      side,
      age: 0,
    });
  }
  floors.push(floor);
  game.placed = 0;
  // The next floor comes from the other side.
  const direction = level % 2 ? 1 : -1;
  game.next = { x: -direction * reach(game.width), width: floor.width, direction };
  return events;
}

/** Moves the game forward by dt seconds and returns what happened. */
export function step(game: Game, dt: number, drops: boolean): PagodaEvent[] {
  if (game.over)
    return [];
  const events: PagodaEvent[] = [];
  const { next } = game;
  game.time += dt;
  game.placed += dt;
  if (game.missed !== undefined) {
    game.missed += dt;
    if (game.missed >= FALL_TIME) {
      game.over = true;
      events.push("over");
    }
  }
  else if (drops) {
    events.push(...drop(game));
  }
  else {
    const edge = reach(game.width);
    next.x += next.direction * speed(game.floors.length) * dt;
    if (Math.abs(next.x) > edge) {
      next.x = Math.sign(next.x) * edge;
      next.direction = -Math.sign(next.x);
    }
  }
  for (const piece of game.pieces)
    piece.age += dt;
  game.pieces = game.pieces.filter(({ age }) => age < 1.6);
  if (game.message) {
    game.message.age += dt;
    if (game.message.age > 1.2)
      game.message = undefined;
  }
  // Keep the top of the tower a little below the middle of the screen.
  const top = STEPS_HEIGHT + game.floors.length * FLOOR_HEIGHT;
  const wanted = Math.max(0, top - game.height * 0.42);
  game.camera += (wanted - game.camera) * Math.min(1, dt * 5);
  return events;
}

// ---------- Mountains and city

/** A repeatable random number generator: the same seed gives the same numbers. */
export function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Ridge = { seed: number; base: number; height: number; rough?: number; mirror?: boolean }

/**
 * The outline of a mountain range, from left to right. Both ends are at the
 * same height, so copies can sit side by side without a step.
 */
export function ridgePoints(width: number, { seed, base, height, rough = 0.54, mirror = false }: Ridge) {
  const random = seededRandom(seed);
  let line = [0.4, 0.4];
  let range = 1;
  while (line.length < 97) {
    const next: number[] = [];
    line.forEach((value, i) => {
      if (i > 0)
        next.push((line[i - 1] + value) / 2 + (random() - 0.5) * range);
      next.push(value);
    });
    line = next;
    range *= rough;
  }
  if (mirror)
    line.reverse();
  const low = Math.min(...line);
  const high = Math.max(...line);
  return line.map((value, i) => [
    Math.round((i / (line.length - 1)) * width),
    // Raising to a power flattens the valleys and keeps the peaks sharp.
    Math.round(base - ((value - low) / (high - low)) ** 1.35 * height),
  ]);
}

export function ridgePath(width: number, bottom: number, ridge: Ridge) {
  const line = ridgePoints(width, ridge).map(([x, y]) => `L${x} ${y}`);
  return `M0 ${bottom}${line.join("")}L${width} ${bottom}Z`;
}

/** Flat-roofed blocks with water tanks and aerials, plus their lit windows. */
export function cityPaths({ seed, width, bottom, roofs, gap }: { seed: number; width: number; bottom: number; roofs: [number, number]; gap?: [number, number] }) {
  const random = seededRandom(seed);
  let blocks = "";
  let windows = "";
  let x = 0;
  while (x < width) {
    const w = Math.min(30 + Math.round(random() * 44), width - x);
    const y = Math.round(roofs[0] + random() * (roofs[1] - roofs[0]));
    if (gap && x + w > gap[0] && x < gap[1]) {
      x = gap[1];
      continue;
    }
    blocks += `M${x} ${bottom}V${y}h${w}V${bottom}Z`;
    const roof = random();
    if (w > 36 && roof < 0.3)
      blocks += `M${x + 6} ${y}v-11h12v11Z`;
    else if (w > 36 && roof < 0.55)
      blocks += `M${x + w - 22} ${y}v-15h18v15Z`;
    else if (roof < 0.75)
      blocks += `M${x + 9} ${y}v-22h1.5v22Z`;
    for (let wy = y + 10; wy < bottom - 8; wy += 15) {
      for (let wx = x + 7; wx < x + w - 8; wx += 11) {
        if (random() < 0.24)
          windows += `M${wx} ${wy}h4v6h-4Z`;
      }
    }
    x += w;
  }
  return { blocks, windows };
}

// ---------- Added around the given code

/**
 * The size of the game world for a canvas of this shape: 640 units high, or taller
 * when that would make it narrower than 380 units.
 */
export function worldSize(canvasWidth: number, canvasHeight: number) {
  const height = Math.max(WORLD_HEIGHT, (380 * canvasHeight) / canvasWidth)
  return { width: (canvasWidth / canvasHeight) * height, height }
}
