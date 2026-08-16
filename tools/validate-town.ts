import { generateTown } from '../src/game/world/TownGenerator';

function overlap(a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) {
    return (
        a.x - a.w / 2 < b.x + b.w / 2 &&
        a.x + a.w / 2 > b.x - b.w / 2 &&
        a.y - a.h / 2 < b.y + b.h / 2 &&
        a.y + a.h / 2 > b.y - b.h / 2
    );
}

for (let seed = 1; seed <= 12; seed++) {
    const t = generateTown(seed);
    const issues: string[] = [];

    for (let i = 0; i < t.buildings.length; i++) {
        for (let j = i + 1; j < t.buildings.length; j++) {
            const a = t.buildings[i];
            const b = t.buildings[j];
            if (overlap(a, b)) issues.push(`overlap: ${a.id} (${a.x},${a.y}) vs ${b.id} (${b.x},${b.y})`);
        }
    }
    for (const b of t.buildings) {
        for (const r of t.roads) {
            if (overlap(b, r))
                issues.push(
                    `${b.id} (${Math.round(b.x)},${Math.round(b.y)},${Math.round(b.w)}x${Math.round(b.h)}) on road (${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.w)}x${Math.round(r.h)})`,
                );
        }
        for (const w of t.walls) {
            if (overlap(b, w)) issues.push(`${b.id} on wall`);
        }
        if (overlap(b, t.plaza)) issues.push(`${b.id} on plaza`);
        if (overlap(b, t.fountainBase)) issues.push(`${b.id} on fountain`);
        if (
            b.x - b.w / 2 < 60 ||
            b.x + b.w / 2 > t.worldWidth - 60 ||
            b.y - b.h / 2 < 60 ||
            b.y + b.h / 2 > t.worldHeight - 60
        ) {
            issues.push(`${b.id} outside world`);
        }
    }
    for (const s of t.npcSpawns) {
        for (const b of t.buildings) {
            if (overlap({ x: s.x, y: s.y, w: 20, h: 20 }, b)) issues.push(`npc spawn ${s.x},${s.y} inside ${b.id}`);
        }
        for (const w of t.walls) {
            if (overlap({ x: s.x, y: s.y, w: 20, h: 20 }, w)) issues.push(`npc spawn inside wall`);
        }
    }
    for (const v of t.vehicleSpots) {
        for (const b of t.buildings) {
            if (overlap({ x: v.x, y: v.y, w: v.w, h: v.h }, b)) issues.push(`vehicle inside ${b.id}`);
        }
        for (const w of t.walls) {
            if (overlap({ x: v.x, y: v.y, w: v.w, h: v.h }, w)) issues.push(`vehicle inside wall`);
        }
        if (overlap({ x: v.x, y: v.y, w: v.w, h: v.h }, t.plaza)) issues.push('vehicle on plaza');
        for (const s of t.npcSpawns) {
            if (overlap({ x: v.x, y: v.y, w: v.w, h: v.h }, { x: s.x, y: s.y, w: 20, h: 20 })) {
                issues.push('vehicle overlaps npc spawn');
            }
        }
    }
    for (const b of t.buildings) {
        if (!b.door) continue;
        const door = b.door;
        const doorClear = t.buildings.every(
            (other) => other.id === b.id || !overlap({ x: door.x, y: door.y, w: 60, h: 60 }, other),
        );
        if (!doorClear) issues.push(`${b.id} door blocked at ${door.x},${door.y}`);
    }

    const enterable = t.buildings.filter((b) => b.enterable).length;
    const shops = t.buildings.filter((b) => b.color === 0xeab308).length;
    console.log(
        `seed ${seed}: buildings=${t.buildings.length} shops=${shops} enterable=${enterable} parks=${t.parks.length} roads=${t.roads.length} npcs=${t.npcSpawns.length} issues=${issues.length}`,
    );
    for (const issue of issues.slice(0, 6)) console.log(`   ${issue}`);
}
