import { generateTown } from '../src/game/world/TownGenerator';

const CELL = 40;

function overlapPoint(x: number, y: number, r: { x: number; y: number; w: number; h: number }) {
    return x >= r.x - r.w / 2 && x <= r.x + r.w / 2 && y >= r.y - r.h / 2 && y <= r.y + r.h / 2;
}

for (let seed = 1; seed <= 8; seed++) {
    const t = generateTown(seed);
    const solids: { x: number; y: number; w: number; h: number }[] = [...t.walls, ...t.buildings, ...t.vehicleSpots];
    const cols = Math.floor(t.worldWidth / CELL);
    const rows = Math.floor(t.worldHeight / CELL);
    const solid = new Set<number>();
    for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
            const px = gx * CELL + CELL / 2;
            const py = gy * CELL + CELL / 2;
            if (solids.some((r) => overlapPoint(px, py, r))) {
                solid.add(gy * cols + gx);
            }
        }
    }

    const start = Math.floor(t.playerSpawn.y / CELL) * cols + Math.floor(t.playerSpawn.x / CELL);
    const reachable = new Set<number>([start]);
    const queue = [start];
    while (queue.length > 0) {
        const cell = queue.pop();
        if (cell === undefined) break;
        const gx = cell % cols;
        const gy = Math.floor(cell / cols);
        const neighbors = [cell - 1, cell + 1, cell - cols, cell + cols];
        for (const n of neighbors) {
            if (n < 0 || n >= cols * rows) continue;
            const nx = n % cols;
            const ny = Math.floor(n / cols);
            if (Math.abs(nx - gx) + Math.abs(ny - gy) !== 1) continue;
            if (solid.has(n)) continue;
            if (reachable.has(n)) continue;
            reachable.add(n);
            queue.push(n);
        }
    }

    const total = cols * rows - solid.size;
    const unreachable = total - reachable.size;
    const edgeCells: string[] = [];
    for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
            const cell = gy * cols + gx;
            if (solid.has(cell) || reachable.has(cell)) continue;
            const px = gx * CELL + CELL / 2;
            const py = gy * CELL + CELL / 2;
            const nearEdge = px > t.worldWidth - 200 || py > t.worldHeight - 200;
            if (nearEdge) edgeCells.push(`(${gx},${gy}) x=${px} y=${py}`);
        }
    }
    console.log(
        `seed ${seed}: total=${total} reachable=${reachable.size} unreachable=${unreachable} edgeUnreachable=${edgeCells.length}`,
    );
    for (const e of edgeCells.slice(0, 10)) console.log(`   ${e}`);
}
