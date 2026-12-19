import { WORLD_SEED } from '../src/game/world/constants';
import { generateTown } from '../src/game/world/TownGenerator';

const seedArg = process.argv[2];
const seed = seedArg === undefined ? WORLD_SEED : Number(seedArg);
if (!Number.isInteger(seed)) {
    console.error(`invalid seed "${seedArg}"`);
    process.exit(1);
}

const t = generateTown(seed);
const CELL = 60;
const cols = Math.ceil(t.worldWidth / CELL);
const rows = Math.ceil(t.worldHeight / CELL);
const grid: string[][] = Array.from({ length: rows }, () => Array(cols).fill(' '));

function paint(x: number, y: number, w: number, h: number, ch: string) {
    const x0 = Math.floor((x - w / 2) / CELL);
    const x1 = Math.floor((x + w / 2) / CELL);
    const y0 = Math.floor((y - h / 2) / CELL);
    const y1 = Math.floor((y + h / 2) / CELL);
    for (let gy = Math.max(0, y0); gy <= Math.min(rows - 1, y1); gy++) {
        for (let gx = Math.max(0, x0); gx <= Math.min(cols - 1, x1); gx++) {
            grid[gy][gx] = ch;
        }
    }
}

for (const r of t.roads) paint(r.x, r.y, r.w, r.h, '.');
paint(t.plaza.x, t.plaza.y, t.plaza.w, t.plaza.h, 'P');
paint(t.fountainBase.x, t.fountainBase.y, t.fountainBase.w, t.fountainBase.h, 'F');
for (const p of t.parks) paint(p.rect.x, p.rect.y, p.rect.w, p.rect.h, 'g');
for (const b of t.buildings) paint(b.x, b.y, b.w, b.h, b.enterable ? 'E' : '#');
for (const w of t.walls) paint(w.x, w.y, w.w, w.h, 'W');
for (const s of t.npcSpawns) grid[Math.floor(s.y / CELL)][Math.floor(s.x / CELL)] = 'n';

console.log(
    `seed ${seed} · ${t.buildings.length} buildings · ${t.buildings.filter((b) => b.enterable).length} enterable`,
);
for (const row of grid) console.log(row.join(''));
