// Colours and drawing for Pagoda, copied as given in the game's brief.
// Only TypeScript types were added, so it looks exactly like the original.
import { BASE_WIDTH, FLOOR_HEIGHT, STEPS_HEIGHT, cityPaths, ridgePath, seededRandom, type Game } from '../../lib/pagoda'

// ---------- Colours

export const p = {
  sky: [
    "#534070",
    "#93709c",
    "#f2c7a5"
  ],
  ridges: [
    "#93709c",
    "#6f5392",
    "#534070"
  ],
  ground: "#2b1d3c",
  wall: "#8f4b35",
  beam: "#b5684b",
  roof: "#c4603f",
  trim: "#f0dcc4"
};
export type Palette = typeof p

const MOON = "#fff0cf";

const LAMP = "#ffd68a";

// ---------- Drawing

function disc(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, r: number) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function box(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, width: number, height: number, radius = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

/** Fills the canvas with the sky and hangs the moon in it. */
function drawSky(ctx: CanvasRenderingContext2D, { sky }: Palette, width: number, height: number, moon: { x: number; y: number }) {
  const fade = ctx.createLinearGradient(0, 0, 0, height * 0.84);
  fade.addColorStop(0, sky[0]);
  fade.addColorStop(0.55, sky[1]);
  fade.addColorStop(1, sky[2]);
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, width, height);
  ctx.globalAlpha = 0.14;
  disc(ctx, MOON, moon.x, moon.y, 62);
  ctx.globalAlpha = 1;
  disc(ctx, MOON, moon.x, moon.y, 38);
}

const VALLEY_WIDTH = 1600;

const STAR_FIELD = 760;

const random = seededRandom(8);

const stars = Array.from({ length: 90 }, () => ({
  x: random() * VALLEY_WIDTH,
  y: random() * STAR_FIELD,
  r: 0.8 + random() * 1.3,
}));

// Path2D only exists in the browser, so the shapes are made on the first frame.
let valley: { ridges: Path2D[]; blocks: Path2D; windows: Path2D } | undefined;

function getValley() {
  if (valley)
    return valley;
  const city = cityPaths({ seed: 21, width: VALLEY_WIDTH, bottom: 260, roofs: [150, 205] });
  valley = {
    ridges: [
      new Path2D(ridgePath(VALLEY_WIDTH, 700, { seed: 11, base: 190, height: 170 })),
      new Path2D(ridgePath(VALLEY_WIDTH, 700, { seed: 29, base: 205, height: 90 })),
    ],
    blocks: new Path2D(city.blocks),
    windows: new Path2D(city.windows),
  };
  return valley;
}

/** Stars, mountains and rooftops that sink out of view as the player climbs. */
function drawValley(ctx: CanvasRenderingContext2D, colors: Palette, width: number, height: number, climbed: number) {
  const shapes = getValley();
  const left = (width - VALLEY_WIDTH) / 2;
  const drift = (climbed * 0.1) % STAR_FIELD;
  ctx.globalAlpha = Math.min(0.9, 0.35 + climbed / 5000);
  for (const { x, y, r } of stars) {
    disc(ctx, MOON, left + x, ((y + drift) % STAR_FIELD) - 20, r);
  }
  ctx.globalAlpha = 1;
  shapes.ridges.forEach((ridge, i) => {
    const y = height - 330 + climbed * (0.08 + i * 0.06);
    if (y > height)
      return;
    ctx.save();
    ctx.translate(left, y);
    ctx.fillStyle = colors.ridges[i];
    ctx.fill(ridge);
    ctx.restore();
  });
  const y = height - 250 + climbed * 0.3;
  if (y > height)
    return;
  ctx.save();
  ctx.translate(left, y);
  ctx.fillStyle = colors.ridges[2];
  ctx.fill(shapes.blocks);
  ctx.fillRect(0, 259, VALLEY_WIDTH, 200);
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = LAMP;
  ctx.fill(shapes.windows);
  ctx.restore();
}

const GOLD = "#f2c15f";

const ROOF = 19;

/** One floor and its roof. 0,0 is the middle of its bottom edge. */
function drawFloor(ctx: CanvasRenderingContext2D, p: Palette, width: number) {
  const half = width / 2;
  const wall = Math.max(half - 7, half * 0.7);
  const eaves = -FLOOR_HEIGHT + ROOF;
  box(ctx, p.wall, -wall, eaves, wall * 2, -eaves);
  box(ctx, p.beam, -wall, -4, wall * 2, 4);
  const count = Math.max(1, Math.floor((wall * 2 - 6) / 25));
  const size = Math.min(13, wall);
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * 25;
    box(ctx, p.beam, x - size / 2 - 2, eaves + 5, size + 4, 17, 1);
    box(ctx, LAMP, x - size / 2, eaves + 7, size, 13, 1);
    ctx.fillStyle = p.beam;
    ctx.fillRect(x - 0.75, eaves + 7, 1.5, 13);
  }
  // The corners of the roof curl up.
  ctx.fillStyle = p.roof;
  ctx.beginPath();
  ctx.moveTo(-half - 13, eaves - 5);
  ctx.quadraticCurveTo(-half, eaves + 3, -half + 14, eaves + 3);
  ctx.lineTo(half - 14, eaves + 3);
  ctx.quadraticCurveTo(half, eaves + 3, half + 13, eaves - 5);
  ctx.quadraticCurveTo(half - 2, eaves - 6, wall, -FLOOR_HEIGHT);
  ctx.lineTo(-wall, -FLOOR_HEIGHT);
  ctx.quadraticCurveTo(-half + 2, eaves - 6, -half - 13, eaves - 5);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = "#000000";
  ctx.fillRect(-wall, eaves + 3, wall * 2, 3);
  ctx.globalAlpha = 1;
  box(ctx, GOLD, -wall, -FLOOR_HEIGHT, wall * 2, 2.5, 1);
}

/** The gold point that finishes the tower. */
function drawFinial(ctx: CanvasRenderingContext2D) {
  box(ctx, GOLD, -13, -5, 26, 5, 2);
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(-10, -5);
  ctx.bezierCurveTo(-13, -24, -5, -26, -3.5, -34);
  ctx.lineTo(0, -58);
  ctx.lineTo(3.5, -34);
  ctx.bezierCurveTo(5, -26, 13, -24, 10, -5);
  ctx.closePath();
  ctx.fill();
}

function drawSteps(ctx: CanvasRenderingContext2D, p: Palette, width: number) {
  const tiers = 5;
  const tall = STEPS_HEIGHT / tiers;
  ctx.fillStyle = p.ground;
  ctx.fillRect(-width / 2, -10, width, 400);
  for (let i = 0; i < tiers; i++) {
    const half = BASE_WIDTH / 2 + 20 + (tiers - 1 - i) * 20;
    const y = -(i + 1) * tall;
    box(ctx, p.beam, -half, y, half * 2, tall + 1);
    box(ctx, p.wall, -half - 3, y, half * 2 + 6, 6, 1);
  }
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = p.trim;
  for (let y = -STEPS_HEIGHT; y < 0; y += 8)
    ctx.fillRect(-17, y, 34, 5.5);
  ctx.globalAlpha = 1;
}

export function drawGame(ctx: CanvasRenderingContext2D, game: Game, p: Palette, font: string) {
  const { width, height, floors, next, camera } = game;
  drawSky(ctx, p, width, height, { x: width * 0.82, y: 120 });
  drawValley(ctx, p, width, height, camera);
  ctx.save();
  // From here on, 0,0 is the ground in the middle of the tower.
  ctx.translate(width / 2, height + camera);
  const base = (level: number) => -STEPS_HEIGHT - level * FLOOR_HEIGHT;
  if (camera < STEPS_HEIGHT + 20)
    drawSteps(ctx, p, width);
  floors.forEach((floor, level) => {
    if (base(level) - 80 > -camera)
      return;
    // The newest floor drops the last few steps into place.
    const above = level === floors.length - 1 ? Math.max(0, 1 - game.placed / 0.09) : 0;
    ctx.save();
    ctx.translate(floor.x, base(level) - above * 14);
    drawFloor(ctx, p, floor.width);
    ctx.restore();
  });
  if (game.missed === undefined) {
    ctx.save();
    ctx.translate(next.x, base(floors.length) - 14);
    drawFloor(ctx, p, next.width);
    ctx.restore();
  }
  else if (floors.length > 0) {
    const last = floors[floors.length - 1];
    const size = Math.min(1, Math.max(0, (game.missed - 0.35) / 0.35));
    ctx.save();
    ctx.translate(last.x, base(floors.length));
    ctx.scale(size, size);
    drawFinial(ctx);
    ctx.restore();
  }
  for (const { x, width: size, level, side, age } of game.pieces) {
    ctx.save();
    ctx.translate(x + side * 70 * age, base(level) + 560 * age * age);
    ctx.rotate(side * 1.3 * age);
    drawFloor(ctx, p, size);
    ctx.restore();
  }
  if (game.message) {
    const { text, age } = game.message;
    ctx.globalAlpha = Math.min(1, (1.2 - age) * 2.5);
    ctx.font = `600 20px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(text, 0, base(floors.length) - 92 - age * 22);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
