import type { Scene } from 'phaser';
import { type DoorSide, LANDMARKS } from '../world/TownGenerator';
import { PALETTE } from './palette';

export const TEX = {
    groundA: 'tile-ground-a',
    groundB: 'tile-ground-b',
    groundC: 'tile-ground-c',
    roadH: 'tile-road-h',
    roadV: 'tile-road-v',
    sidewalk: 'tile-sidewalk',
    plaza: 'tile-plaza',
    wall: 'tile-wall',
    park: 'tile-park',
    floor: 'tile-floor',
    interiorWall: 'tile-interior-wall',
    furniture: 'tile-furniture',
    tree: 'tree',
    fountainBase: 'fountain-base',
    fountainWater: 'fountain-water',
    player: 'player',
    npcA: 'npc-0',
    npcB: 'npc-1',
    npcC: 'npc-2',
    vehicleA: 'vehicle-0',
    vehicleB: 'vehicle-1',
    vehicleC: 'vehicle-2',
} as const;

const TILE = 32;
const GROUND_TILE = 64;
const PLAYER_FRAME = 36;
const NPC_FRAME = 28;

interface CanvasHandle {
    ctx: CanvasRenderingContext2D;
    texture: Phaser.Textures.CanvasTexture;
    commit: () => void;
}

type FacadePalette = (typeof PALETTE.facade)[keyof typeof PALETTE.facade];

function hex(c: number): string {
    return `#${c.toString(16).padStart(6, '0')}`;
}

function rgba(c: number, a: number): string {
    return `rgba(${(c >> 16) & 0xff},${(c >> 8) & 0xff},${c & 0xff},${a})`;
}

function hash2(x: number, y: number): number {
    let h = (x * 374761393 + y * 668265263) | 0;
    h = (h ^ (h >>> 13)) | 0;
    h = Math.imul(h, 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function makeCanvas(scene: Scene, key: string, w: number, h: number): CanvasHandle {
    const texture = scene.textures.createCanvas(key, w, h);
    if (!texture) {
        throw new Error(`TextureFactory: key "${key}" already exists`);
    }
    const ctx = texture.context;
    ctx.imageSmoothingEnabled = false;
    return { ctx, texture, commit: () => texture.refresh() };
}

function fill(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    color: string | CanvasGradient,
) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
}

function speckle(ctx: CanvasRenderingContext2D, w: number, h: number, color: string, density: number, block = 2) {
    for (let y = 0; y < h; y += block) {
        for (let x = 0; x < w; x += block) {
            if (hash2(x, y) < density) {
                fill(ctx, x, y, block, block, color);
            }
        }
    }
}

function fillWrapX(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    size: number,
) {
    const nx = ((x % size) + size) % size;
    const first = Math.min(w, size - nx);
    fill(ctx, nx, y, first, h, color);
    if (w > first) {
        fill(ctx, 0, y, w - first, h, color);
    }
}

function disc(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
        for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
            const dx = x + 0.5 - cx;
            const dy = y + 0.5 - cy;
            if (dx * dx + dy * dy <= r * r) {
                fill(ctx, x, y, 1, 1, color);
            }
        }
    }
}

function pixelRing(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, thickness: number, color: string) {
    const minY = Math.max(0, Math.floor(cy - r - 1));
    const maxY = Math.min(83, Math.ceil(cy + r + 1));
    const minX = Math.max(0, Math.floor(cx - r - 1));
    const maxX = Math.min(83, Math.ceil(cx + r + 1));
    for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
            const dx = x + 0.5 - cx;
            const dy = y + 0.5 - cy;
            const d = Math.sqrt(dx * dx + dy * dy);
            if (d <= r && d >= r - thickness) {
                fill(ctx, x, y, 1, 1, color);
            }
        }
    }
}

function drawGround(scene: Scene, key: string, base: number, variant: number) {
    const { ctx, commit } = makeCanvas(scene, key, GROUND_TILE, GROUND_TILE);
    fill(ctx, 0, 0, GROUND_TILE, GROUND_TILE, hex(base));
    speckle(ctx, GROUND_TILE, GROUND_TILE, rgba(PALETTE.grassDark, 0.22), 0.09 + variant * 0.015, 2);
    speckle(ctx, GROUND_TILE, GROUND_TILE, rgba(PALETTE.grassLight, 0.42), 0.07, 1);
    for (let i = 0; i < 26; i++) {
        const x = Math.floor(hash2(i + variant * 17, 3) * 62);
        const y = Math.floor(hash2(i + variant * 29, 11) * 61);
        if (hash2(i, variant + 7) < 0.5) {
            fill(ctx, x, y, 1, 2, rgba(PALETTE.grassDark, 0.55));
            fill(ctx, x + 1, y + 1, 1, 1, rgba(PALETTE.grassLight, 0.6));
        } else {
            fill(ctx, x, y + 1, 2, 1, rgba(PALETTE.grassDark, 0.45));
            fill(ctx, x + 1, y, 1, 1, rgba(PALETTE.grassLight, 0.55));
        }
    }
    commit();
}

function drawRoad(ctx: CanvasRenderingContext2D, vertical: boolean) {
    const { road, roadAggregate, roadAggregateDark, roadCurb, roadEdge, roadLane } = PALETTE;
    const paint = (along: number, across: number, len: number, thick: number, color: string) => {
        if (vertical) {
            fill(ctx, across, along, thick, len, color);
        } else {
            fill(ctx, along, across, len, thick, color);
        }
    };
    fill(ctx, 0, 0, GROUND_TILE, GROUND_TILE, hex(road));
    speckle(ctx, GROUND_TILE, GROUND_TILE, rgba(roadAggregate, 0.5), 0.16, 1);
    speckle(ctx, GROUND_TILE, GROUND_TILE, rgba(roadAggregateDark, 0.45), 0.12, 1);
    speckle(ctx, GROUND_TILE, GROUND_TILE, rgba(roadAggregate, 0.35), 0.08, 2);

    paint(0, 21, GROUND_TILE, 6, 'rgba(0,0,0,0.045)');
    paint(0, 53, GROUND_TILE, 6, 'rgba(0,0,0,0.045)');
    paint(0, 0, GROUND_TILE, 2, hex(roadCurb));
    paint(0, 14, GROUND_TILE, 2, hex(roadCurb));
    paint(0, 0, GROUND_TILE, 1, 'rgba(255,255,255,0.25)');
    paint(0, 14, GROUND_TILE, 1, 'rgba(255,255,255,0.22)');
    paint(0, 6, GROUND_TILE, 4, hex(roadEdge));
    paint(0, 6, GROUND_TILE, 1, 'rgba(255,255,255,0.4)');
    paint(4, 38, 26, 4, hex(roadLane));
    paint(4, 38, 26, 1, 'rgba(255,255,255,0.4)');
}

function drawSidewalk(ctx: CanvasRenderingContext2D) {
    const { sidewalk, sidewalkEdge, sidewalkSpeck } = PALETTE;
    fill(ctx, 0, 0, TILE, TILE, hex(sidewalk));
    fill(ctx, 1, 1, 15, 15, 'rgba(255,255,255,0.12)');
    fill(ctx, 17, 1, 15, 15, 'rgba(0,0,0,0.025)');
    fill(ctx, 1, 17, 15, 15, 'rgba(0,0,0,0.025)');
    fill(ctx, 17, 17, 15, 15, 'rgba(255,255,255,0.08)');
    speckle(ctx, TILE, TILE, rgba(sidewalkSpeck, 0.35), 0.09, 1);
    speckle(ctx, TILE, TILE, 'rgba(255,255,255,0.25)', 0.04, 1);
    fill(ctx, 0, 0, 1, TILE, hex(sidewalkEdge));
    fill(ctx, 16, 0, 1, TILE, hex(sidewalkEdge));
    fill(ctx, 0, 0, TILE, 1, hex(sidewalkEdge));
    fill(ctx, 0, 16, TILE, 1, hex(sidewalkEdge));
    fill(ctx, 1, 1, 31, 1, 'rgba(255,255,255,0.34)');
    fill(ctx, 1, 17, 31, 1, 'rgba(255,255,255,0.28)');
    fill(ctx, 1, 1, 1, 31, 'rgba(255,255,255,0.28)');
    fill(ctx, 17, 1, 1, 31, 'rgba(255,255,255,0.22)');
    fill(ctx, 31, 0, 1, TILE, rgba(sidewalkEdge, 0.4));
    fill(ctx, 0, 31, TILE, 1, rgba(sidewalkEdge, 0.4));
}

function drawPaver(
    ctx: CanvasRenderingContext2D,
    segs: Array<[number, number]>,
    y: number,
    color: number,
    left: number,
    right: number,
) {
    for (const [x, w] of segs) {
        fill(ctx, x, y, w, 30, hex(color));
    }
    for (const [x, w] of segs) {
        fill(ctx, x, y, w, 1, 'rgba(255,255,255,0.30)');
        fill(ctx, x, y + 29, w, 1, 'rgba(0,0,0,0.10)');
    }
    fill(ctx, left, y, 1, 30, 'rgba(255,255,255,0.20)');
    fill(ctx, right, y, 1, 30, 'rgba(0,0,0,0.10)');
}

function drawPlaza(ctx: CanvasRenderingContext2D) {
    const { plaza, plazaAlt, plazaEdge } = PALETTE;
    fill(ctx, 0, 0, GROUND_TILE, GROUND_TILE, hex(plazaEdge));
    drawPaver(ctx, [[2, 30]], 2, plaza, 2, 31);
    drawPaver(ctx, [[34, 30]], 2, plazaAlt, 34, 63);
    drawPaver(ctx, [[16, 30]], 34, plazaAlt, 16, 45);
    drawPaver(
        ctx,
        [
            [48, 16],
            [0, 14],
        ],
        34,
        plaza,
        48,
        13,
    );

    for (let y = 0; y < GROUND_TILE; y += 2) {
        for (let x = 0; x < GROUND_TILE; x += 2) {
            if (y < 2 || (y >= 32 && y < 34)) continue;
            if (y < 32) {
                if (x < 2 || (x >= 32 && x < 34)) continue;
            } else if ((x >= 14 && x < 16) || (x >= 46 && x < 48)) {
                continue;
            }
            const h = hash2(x + 13, y + 29);
            if (h < 0.12) {
                fill(ctx, x, y, 2, 2, rgba(plazaEdge, 0.14));
            } else if (h > 0.9) {
                fill(ctx, x, y, 2, 2, 'rgba(255,255,255,0.12)');
            }
        }
    }
}

function drawWall(ctx: CanvasRenderingContext2D) {
    const { wall, wallEdge, wallBrickHi } = PALETTE;
    fill(ctx, 0, 0, TILE, TILE, hex(wallEdge));
    for (let row = 0; row < 4; row++) {
        const y = row * 8;
        const starts = row % 2 === 0 ? [1, 17] : [9, 25];
        for (const start of starts) {
            const h = hash2(start, row * 5 + 3);
            fillWrapX(ctx, start, y, 15, 7, hex(wall), TILE);
            if (h < 0.25) {
                fillWrapX(ctx, start, y, 15, 7, 'rgba(255,255,255,0.07)', TILE);
            } else if (h > 0.78) {
                fillWrapX(ctx, start, y, 15, 7, 'rgba(0,0,0,0.06)', TILE);
            }
            fillWrapX(ctx, start, y, 14, 1, rgba(wallBrickHi, 0.65), TILE);
            fill(ctx, start, y, 1, 7, rgba(wallBrickHi, 0.35));
            fillWrapX(ctx, start, y + 6, 15, 1, 'rgba(0,0,0,0.14)', TILE);
            fill(ctx, (start + 14) % TILE, y, 1, 7, 'rgba(0,0,0,0.12)');
        }
        fill(ctx, 0, y + 7, TILE, 1, hex(wallEdge));
    }
}

function drawPark(ctx: CanvasRenderingContext2D) {
    const { park, parkLight, parkFlowerWhite, parkFlowerYellow, grassDark } = PALETTE;
    fill(ctx, 0, 0, GROUND_TILE, GROUND_TILE, hex(park[0]));
    speckle(ctx, GROUND_TILE, GROUND_TILE, hex(park[1]), 0.16, 4);
    speckle(ctx, GROUND_TILE, GROUND_TILE, rgba(grassDark, 0.35), 0.07, 2);
    speckle(ctx, GROUND_TILE, GROUND_TILE, rgba(parkLight, 0.55), 0.08, 1);

    for (let i = 0; i < 12; i++) {
        const x = 4 + Math.floor(hash2(i, 41) * 54);
        const y = 4 + Math.floor(hash2(i, 83) * 52);
        const kind = hash2(i, 101);
        if (kind < 0.36) {
            fill(ctx, x, y, 3, 2, rgba(parkLight, 0.75));
            fill(ctx, x + 1, y + 2, 1, 2, rgba(parkLight, 0.6));
            fill(ctx, x + 2, y + 1, 2, 2, rgba(parkLight, 0.6));
        } else if (kind < 0.68) {
            fill(ctx, x + 1, y, 1, 2, hex(parkFlowerWhite));
            fill(ctx, x, y + 1, 2, 1, hex(parkFlowerWhite));
            fill(ctx, x + 2, y + 1, 1, 1, hex(parkFlowerWhite));
            fill(ctx, x + 1, y + 2, 1, 1, hex(parkFlowerWhite));
            fill(ctx, x + 1, y + 1, 1, 1, hex(parkFlowerYellow));
            fill(ctx, x + 1, y + 3, 1, 2, rgba(grassDark, 0.6));
        } else {
            fill(ctx, x, y, 2, 2, hex(parkFlowerYellow));
            fill(ctx, x + 2, y, 1, 1, hex(parkFlowerYellow));
            fill(ctx, x, y + 2, 1, 1, hex(parkFlowerYellow));
            fill(ctx, x + 1, y + 1, 1, 1, 'rgba(255,255,255,0.55)');
            fill(ctx, x, y + 3, 1, 2, rgba(grassDark, 0.6));
        }
    }
}

function drawInteriorFloor(ctx: CanvasRenderingContext2D) {
    const { floor, floorEdge } = PALETTE;
    fill(ctx, 0, 0, TILE, TILE, hex(floor));
    for (let row = 0; row < 4; row++) {
        const y = row * 8;
        if (row % 2 === 1) {
            fill(ctx, 0, y, TILE, 7, 'rgba(255,255,255,0.06)');
        } else {
            fill(ctx, 0, y, TILE, 7, 'rgba(0,0,0,0.03)');
        }
        for (let i = 0; i < 4; i++) {
            const gx = Math.floor(hash2(i + row * 5, 19) * 25);
            const gy = y + 2 + Math.floor(hash2(i + row * 3, 37) * 4);
            fill(ctx, gx, gy, 4, 1, rgba(floorEdge, 0.35));
        }
        fill(ctx, 0, y, TILE, 1, 'rgba(255,255,255,0.22)');
        fill(ctx, row % 2 === 0 ? 11 : 23, y, 1, 7, rgba(floorEdge, 0.75));
        fill(ctx, 0, y + 7, TILE, 1, hex(floorEdge));
    }
}

function drawInteriorWall(ctx: CanvasRenderingContext2D) {
    const { interiorWall, interiorWallEdge } = PALETTE;
    fill(ctx, 0, 0, TILE, TILE, hex(interiorWall));
    speckle(ctx, TILE, TILE, rgba(interiorWallEdge, 0.22), 0.05, 2);
    fill(ctx, 0, 0, TILE, 4, hex(interiorWallEdge));
    fill(ctx, 0, 0, TILE, 1, 'rgba(255,255,255,0.5)');
    fill(ctx, 0, 4, TILE, 1, 'rgba(0,0,0,0.12)');
    fill(ctx, 0, 18, TILE, 14, rgba(interiorWallEdge, 0.28));
    fill(ctx, 0, 18, TILE, 1, hex(interiorWallEdge));
    fill(ctx, 0, 19, TILE, 1, 'rgba(255,255,255,0.4)');
    fill(ctx, 4, 22, 24, 1, rgba(interiorWallEdge, 0.7));
    fill(ctx, 4, 22, 1, 8, rgba(interiorWallEdge, 0.7));
    fill(ctx, 27, 22, 1, 8, rgba(interiorWallEdge, 0.7));
    fill(ctx, 4, 29, 24, 1, rgba(interiorWallEdge, 0.7));
    fill(ctx, 0, 31, TILE, 1, 'rgba(0,0,0,0.10)');
}

function drawFurniture(ctx: CanvasRenderingContext2D) {
    const { furniture, furnitureEdge } = PALETTE;
    fill(ctx, 0, 0, TILE, TILE, hex(furniture));
    for (let i = 0; i < 6; i++) {
        const gx = 4 + Math.floor(hash2(i, 61) * 14);
        const gy = 5 + i * 4;
        fill(ctx, gx, gy, 12 + (i % 3) * 4, 1, 'rgba(0,0,0,0.08)');
        fill(ctx, gx + 2, gy + 2, 8, 1, 'rgba(255,255,255,0.10)');
    }
    fill(ctx, 6, 12, 20, 1, rgba(furnitureEdge, 0.6));
    fill(ctx, 6, 12, 1, 12, rgba(furnitureEdge, 0.5));
    fill(ctx, 6, 23, 20, 1, rgba(furnitureEdge, 0.45));
    fill(ctx, 25, 12, 1, 12, rgba(furnitureEdge, 0.45));
    fill(ctx, 0, 0, TILE, 1, 'rgba(255,255,255,0.4)');
    fill(ctx, 0, 0, TILE, 3, hex(furnitureEdge));
    fill(ctx, 0, 3, TILE, 1, 'rgba(0,0,0,0.18)');
    fill(ctx, 0, 0, 2, TILE, 'rgba(255,255,255,0.16)');
    fill(ctx, 0, TILE - 2, TILE, 2, 'rgba(0,0,0,0.26)');
    fill(ctx, TILE - 2, 0, 2, TILE, 'rgba(0,0,0,0.20)');
}

function drawTree(ctx: CanvasRenderingContext2D) {
    const { treeTrunk, treeTrunkDark, treeTrunkHi, treeLeaf, treeLeafHi, treeLeafDark } = PALETTE;
    fill(ctx, 13, 47, 22, 2, 'rgba(30,44,24,0.16)');
    fill(ctx, 15, 49, 18, 1, 'rgba(30,44,24,0.14)');
    fill(ctx, 21, 32, 6, 18, hex(treeTrunk));
    fill(ctx, 21, 32, 2, 18, hex(treeTrunkHi));
    fill(ctx, 25, 32, 2, 18, hex(treeTrunkDark));
    fill(ctx, 19, 47, 3, 3, hex(treeTrunkDark));
    fill(ctx, 26, 47, 3, 3, hex(treeTrunkDark));
    fill(ctx, 18, 49, 12, 1, hex(treeTrunkDark));

    const darkBlobs: Array<[number, number, number]> = [
        [24, 21, 18],
        [12, 25, 10],
        [36, 25, 10],
        [17, 32, 10],
        [31, 32, 10],
        [17, 13, 9],
        [31, 13, 9],
    ];
    for (const [cx, cy, r] of darkBlobs) disc(ctx, cx, cy, r, hex(treeLeafDark));

    const mainBlobs: Array<[number, number, number]> = [
        [23, 20, 17],
        [11, 24, 9],
        [35, 24, 9],
        [16, 31, 9],
        [30, 31, 9],
        [16, 12, 8],
        [30, 12, 8],
    ];
    for (const [cx, cy, r] of mainBlobs) disc(ctx, cx, cy, r, hex(treeLeaf));

    const hiBlobs: Array<[number, number, number]> = [
        [16, 14, 6],
        [25, 10, 4],
        [11, 22, 4],
        [28, 20, 3],
        [21, 24, 3],
    ];
    for (const [cx, cy, r] of hiBlobs) disc(ctx, cx, cy, r, rgba(treeLeafHi, 0.6));

    const inMain = (x: number, y: number) =>
        mainBlobs.some(([cx, cy, r]) => {
            const dx = x + 0.5 - cx;
            const dy = y + 0.5 - cy;
            return dx * dx + dy * dy <= r * r;
        });
    for (let y = 2; y < 44; y++) {
        for (let x = 1; x < 46; x++) {
            if (!inMain(x, y) || !inMain(x + 1, y)) continue;
            const h = hash2(x, y);
            if (h < 0.07) {
                fill(ctx, x, y, 2, 1, rgba(treeLeafDark, 0.5));
            } else if (h > 0.93 && x + y < 44) {
                fill(ctx, x, y, 2, 1, rgba(treeLeafHi, 0.65));
            }
        }
    }
}

function drawFountainBase(ctx: CanvasRenderingContext2D) {
    const { fountainBase, fountainBaseEdge, fountainShadow } = PALETTE;
    fill(ctx, 0, 0, 140, 140, hex(fountainBase));
    speckle(ctx, 140, 140, rgba(fountainBaseEdge, 0.35), 0.07, 2);
    for (const p of [35, 70, 105]) {
        fill(ctx, p, 2, 1, 16, rgba(fountainBaseEdge, 0.8));
        fill(ctx, p, 122, 1, 16, rgba(fountainBaseEdge, 0.8));
        fill(ctx, 2, p, 16, 1, rgba(fountainBaseEdge, 0.8));
        fill(ctx, 122, p, 16, 1, rgba(fountainBaseEdge, 0.8));
    }
    fill(ctx, 0, 0, 140, 2, 'rgba(255,255,255,0.45)');
    fill(ctx, 0, 0, 2, 140, 'rgba(255,255,255,0.30)');
    fill(ctx, 0, 138, 140, 2, rgba(fountainBaseEdge, 0.9));
    fill(ctx, 138, 0, 2, 140, rgba(fountainBaseEdge, 0.9));

    fill(ctx, 17, 17, 106, 106, hex(fountainBaseEdge));
    fill(ctx, 19, 19, 102, 102, hex(fountainBase));
    fill(ctx, 19, 19, 102, 2, 'rgba(255,255,255,0.4)');
    fill(ctx, 19, 19, 2, 102, 'rgba(255,255,255,0.25)');
    fill(ctx, 19, 119, 102, 2, 'rgba(0,0,0,0.08)');
    fill(ctx, 119, 19, 2, 102, 'rgba(0,0,0,0.08)');

    fill(ctx, 23, 23, 94, 94, hex(fountainBaseEdge));
    fill(ctx, 25, 25, 90, 90, hex(fountainShadow));
    fill(ctx, 25, 25, 90, 3, 'rgba(0,0,0,0.18)');
    fill(ctx, 25, 25, 3, 90, 'rgba(0,0,0,0.12)');
    fill(ctx, 112, 28, 3, 84, 'rgba(255,255,255,0.12)');
}

function drawWaterFrame(ctx: CanvasRenderingContext2D, frame: number) {
    const { water, waterDeep, waterHi } = PALETTE;
    ctx.save();
    ctx.translate(frame * 84, 0);
    fill(ctx, 0, 0, 84, 84, hex(waterDeep));
    speckle(ctx, 84, 84, rgba(water, 0.55), 0.2, 4);
    speckle(ctx, 84, 84, rgba(water, 0.4), 0.1, 2);
    speckle(ctx, 84, 84, rgba(waterHi, 0.3), 0.05, 2);

    for (const offset of [0, 16]) {
        const r = 8 + ((frame * 6 + offset) % 30);
        const fade = 1 - (r - 8) / 36;
        pixelRing(ctx, 42, 42, r, 2, rgba(waterHi, 0.6 * fade));
    }
    for (let i = 0; i < 7; i++) {
        const gx = (Math.floor(hash2(i, 17 + frame) * 70) + frame * 2) % 74;
        const gy = 3 + Math.floor(hash2(i, 53) * 76);
        fill(ctx, gx + 3, gy, 4, 1, rgba(waterHi, 0.55));
        fill(ctx, gx + 5, gy + 2, 2, 1, rgba(water, 0.5));
    }
    fill(ctx, 0, 0, 84, 2, 'rgba(0,0,0,0.12)');
    fill(ctx, 0, 82, 84, 2, 'rgba(0,0,0,0.12)');
    fill(ctx, 0, 0, 2, 84, 'rgba(0,0,0,0.10)');
    fill(ctx, 82, 0, 2, 84, 'rgba(0,0,0,0.10)');
    ctx.restore();
}

function drawWallTexture(ctx: CanvasRenderingContext2D, w: number, h: number, pal: FacadePalette) {
    const mortar = rgba(pal.mortar, 0.55);
    if (pal.pattern === 'stone') {
        const course = 24;
        for (let row = 0; row * course < h; row++) {
            const y = row * course;
            const offset = row % 2 === 0 ? 0 : 36;
            fill(ctx, 0, y, w, 1, mortar);
            fill(ctx, 0, y + 1, w, 1, 'rgba(255,255,255,0.20)');
            for (let x = offset; x < w + 72; x += 72) {
                if (x < w) {
                    fill(ctx, x, y, 1, course, mortar);
                }
                const bx = x + 1;
                const bw = Math.min(71, w - bx);
                if (bw <= 0) continue;
                const tone = hash2(x + 5, row * 11 + 3);
                if (tone < 0.3) {
                    fill(ctx, bx, y + 1, bw, course - 1, 'rgba(255,255,255,0.06)');
                } else if (tone > 0.72) {
                    fill(ctx, bx, y + 1, bw, course - 1, 'rgba(0,0,0,0.045)');
                }
            }
        }
        speckle(ctx, w, h, rgba(pal.mortar, 0.22), 0.02, 3);
    } else if (pal.pattern === 'brick') {
        const course = 8;
        for (let row = 0; row * course < h; row++) {
            const y = row * course;
            const offset = row % 2 === 0 ? 0 : 8;
            fill(ctx, 0, y, w, 1, mortar);
            for (let x = offset; x < w; x += 16) {
                fill(ctx, x, y + 1, 1, course - 1, mortar);
                const bx = x + 1;
                const bw = Math.min(15, w - bx);
                if (bw <= 0) continue;
                const tone = hash2(x + 7, row * 13 + 5);
                if (tone < 0.2) {
                    fill(ctx, bx, y + 1, bw, course - 1, 'rgba(255,255,255,0.08)');
                } else if (tone > 0.8) {
                    fill(ctx, bx, y + 1, bw, course - 1, 'rgba(0,0,0,0.08)');
                }
            }
            fill(ctx, 0, y + course - 1, w, 1, 'rgba(0,0,0,0.08)');
        }
    } else if (pal.pattern === 'siding') {
        const course = 14;
        for (let y = 0; y < h; y += course) {
            fill(ctx, 0, y, w, 1, rgba(pal.mortar, 0.65));
            fill(ctx, 0, y + 1, w, 1, 'rgba(255,255,255,0.35)');
            fill(ctx, 0, y + course - 2, w, 2, 'rgba(0,0,0,0.04)');
        }
        speckle(ctx, w, h, 'rgba(255,255,255,0.12)', 0.02, 3);
    } else {
        speckle(ctx, w, h, 'rgba(255,255,255,0.16)', 0.035, 3);
        speckle(ctx, w, h, rgba(pal.mortar, 0.35), 0.025, 2);
    }
}

function drawAwning(ctx: CanvasRenderingContext2D, w: number, pal: FacadePalette) {
    const stripe = 14;
    for (let x = 0, i = 0; x < w; x += stripe, i++) {
        const sw = Math.min(stripe, w - x);
        const color = hex(i % 2 === 0 ? pal.strip : pal.stripHi);
        fill(ctx, x, 12, sw, 16, color);
        fill(ctx, x + 1, 28, Math.max(0, sw - 2), 1, color);
        fill(ctx, x + 2, 29, Math.max(0, sw - 4), 1, color);
        fill(ctx, x + 4, 30, Math.max(0, sw - 8), 1, color);
        fill(ctx, x, 12, sw, 2, 'rgba(255,255,255,0.22)');
    }
}

function drawWindow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, pal: FacadePalette) {
    fill(ctx, x - 4, y - 4, w + 8, h + 8, 'rgba(0,0,0,0.16)');
    fill(ctx, x - 2, y - 2, w + 4, h + 4, hex(pal.frame));
    fill(ctx, x, y, w, h, hex(pal.window));
    const upper = Math.floor(h * 0.4);
    fill(ctx, x, y, w, upper, rgba(pal.windowLit, 0.55));
    fill(ctx, x, y + upper, w, 3, rgba(pal.windowLit, 0.25));
    for (let i = 0; i < 7; i++) {
        const px = x + 3 + i;
        const py = y + h - 6 - i;
        if (px + 1 < x + w - 1 && py >= y + 2) {
            fill(ctx, px, py, 2, 2, 'rgba(255,255,255,0.28)');
        }
    }
    fill(ctx, x, y + h - 3, w, 3, 'rgba(0,0,0,0.10)');
    fill(ctx, x + Math.floor(w / 2) - 1, y, 2, h, hex(pal.frame));
    fill(ctx, x, y + Math.floor(h / 2) - 1, w, 2, hex(pal.frame));
    fill(ctx, x - 4, y + h + 2, w + 8, 3, hex(pal.frame));
    fill(ctx, x - 3, y + h + 5, w + 6, 2, 'rgba(0,0,0,0.18)');
}

function drawDoor(ctx: CanvasRenderingContext2D, pal: FacadePalette, doorSide: DoorSide, w: number, h: number) {
    const doorW = doorSide === 'E' || doorSide === 'W' ? 40 : 26;
    const doorH = doorSide === 'E' || doorSide === 'W' ? 26 : 40;
    let dx = Math.floor((w - doorW) / 2);
    let dy = Math.floor((h - doorH) / 2);
    if (doorSide === 'N') dy = 34;
    if (doorSide === 'S') dy = h - doorH - 16;
    if (doorSide === 'E') dx = w - doorW - 16;
    if (doorSide === 'W') dx = 16;

    if (dy > 40) {
        fill(ctx, dx - 7, dy - 10, doorW + 14, 6, 'rgba(0,0,0,0.16)');
        fill(ctx, dx - 6, dy - 9, doorW + 12, 4, hex(pal.strip));
        fill(ctx, dx - 6, dy - 9, doorW + 12, 1, 'rgba(255,255,255,0.28)');
        fill(ctx, dx - 6, dy - 7, doorW + 12, 1, 'rgba(0,0,0,0.10)');
    }

    fill(ctx, dx - 5, dy - 5, doorW + 10, doorH + 10, 'rgba(0,0,0,0.20)');
    fill(ctx, dx - 3, dy - 3, doorW + 6, doorH + 6, hex(pal.frame));
    fill(ctx, dx, dy, doorW, doorH, hex(pal.door));
    fill(ctx, dx, dy, doorW, 2, rgba(pal.doorHi, 0.85));
    fill(ctx, dx, dy, 2, doorH, rgba(pal.doorHi, 0.55));
    fill(ctx, dx + doorW - 2, dy, 2, doorH, 'rgba(0,0,0,0.18)');
    fill(ctx, dx, dy + doorH - 2, doorW, 2, 'rgba(0,0,0,0.18)');

    if (doorW > doorH) {
        fill(ctx, dx + 4, dy + 4, 14, doorH - 8, 'rgba(0,0,0,0.14)');
        fill(ctx, dx + 5, dy + 5, 12, doorH - 10, rgba(pal.doorHi, 0.42));
        fill(ctx, dx + 22, dy + 4, 14, doorH - 8, 'rgba(0,0,0,0.14)');
        fill(ctx, dx + 23, dy + 5, 12, doorH - 10, rgba(pal.doorHi, 0.42));
        fill(ctx, dx + doorW - 9, dy + 6, 3, 3, 'rgba(0,0,0,0.3)');
        fill(ctx, dx + doorW - 10, dy + 5, 3, 3, hex(PALETTE.brass));
    } else {
        fill(ctx, dx + 4, dy + 4, doorW - 8, 14, 'rgba(0,0,0,0.14)');
        fill(ctx, dx + 5, dy + 5, doorW - 10, 12, rgba(pal.doorHi, 0.42));
        fill(ctx, dx + 4, dy + 21, doorW - 8, 14, 'rgba(0,0,0,0.14)');
        fill(ctx, dx + 5, dy + 22, doorW - 10, 12, rgba(pal.doorHi, 0.42));
        fill(ctx, dx + doorW - 7, dy + 20, 3, 3, 'rgba(0,0,0,0.3)');
        fill(ctx, dx + doorW - 8, dy + 19, 3, 3, hex(PALETTE.brass));
    }
}

function drawFacade(ctx: CanvasRenderingContext2D, id: string, w: number, h: number, doorSide: DoorSide) {
    const pal = PALETTE.facade[id as keyof typeof PALETTE.facade] ?? PALETTE.facade.home;
    fill(ctx, 0, 0, w, h, hex(pal.base));
    drawWallTexture(ctx, w, h, pal);

    if (id === 'bank') {
        const pil = 18;
        for (const px of [12, w - 12 - pil]) {
            fill(ctx, px, 36, pil, h - 50, rgba(pal.trim, 0.45));
            fill(ctx, px, 36, 2, h - 50, 'rgba(255,255,255,0.28)');
            fill(ctx, px + pil - 2, 36, 2, h - 50, 'rgba(0,0,0,0.10)');
            fill(ctx, px - 2, 36, pil + 4, 4, rgba(pal.trim, 0.7));
            fill(ctx, px - 2, h - 18, pil + 4, 4, rgba(pal.trim, 0.7));
        }
    }

    fill(ctx, 0, h - 12, w, 12, 'rgba(0,0,0,0.07)');
    fill(ctx, 0, h - 6, w, 6, 'rgba(0,0,0,0.12)');
    fill(ctx, 0, h - 2, w, 2, 'rgba(0,0,0,0.18)');
    fill(ctx, 0, 0, 3, h, 'rgba(0,0,0,0.12)');
    fill(ctx, w - 3, 0, 3, h, 'rgba(0,0,0,0.10)');

    fill(ctx, 0, 31, w, 5, 'rgba(0,0,0,0.10)');

    fill(ctx, 0, 0, w, 8, hex(pal.trim));
    fill(ctx, 0, 0, w, 1, 'rgba(255,255,255,0.5)');
    fill(ctx, 0, 6, w, 2, 'rgba(0,0,0,0.10)');
    fill(ctx, 0, 8, w, 2, 'rgba(0,0,0,0.18)');

    drawAwning(ctx, w, pal);

    const windowW = 26;
    const windowH = 20;
    const cols = Math.max(2, Math.floor((w - 70) / 84));
    const rows = Math.max(2, Math.floor((h - 80) / 62));
    const totalW = cols * windowW + (cols - 1) * 18;
    const totalH = rows * windowH + (rows - 1) * 18;
    const x0 = Math.floor((w - totalW) / 2);
    const y0 = Math.floor(46 + (h - 110 - totalH) / 2);
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            drawWindow(ctx, x0 + c * (windowW + 18), y0 + r * (windowH + 18), windowW, windowH, pal);
        }
    }

    drawDoor(ctx, pal, doorSide, w, h);
}

const CHARACTER_FRAME_Y = 4;

interface CharacterPalette {
    jacket: number;
    jacketHi: number;
    shirt: number;
    pants: number;
    skin: number;
    hair: number;
    hairHi: number;
    shoe: number;
}

function drawCharacterFrame(ctx: CanvasRenderingContext2D, x: number, y: number, pal: CharacterPalette, frame: number) {
    const jacket = hex(pal.jacket);
    const jacketHi = hex(pal.jacketHi);
    const shirt = hex(pal.shirt);
    const pants = hex(pal.pants);
    const skin = hex(pal.skin);
    const dark = 'rgba(42,29,20,0.9)';

    const stride = [0, -2, 0, 1];
    const counter = [0, 1, 0, -2];
    const leftLeg = stride[frame % 4];
    const rightLeg = counter[frame % 4];
    const bob = frame >= CHARACTER_FRAME_Y ? -1 : 0;

    const headY = y + 7 + bob;
    fill(ctx, x + 12, headY - 4, 12, 4, hex(pal.hair));
    fill(ctx, x + 13, headY - 4, 6, 1, hex(pal.hairHi));
    fill(ctx, x + 12, headY - 1, 2, 2, hex(pal.hair));
    fill(ctx, x + 13, headY, 10, 9, skin);
    fill(ctx, x + 14, headY + 2, 2, 1, dark);
    fill(ctx, x + 20, headY + 2, 2, 1, dark);
    fill(ctx, x + 17, headY + 6, 2, 1, 'rgba(120,72,52,0.55)');

    const torsoY = y + 16 + bob;
    fill(ctx, x + 7, torsoY, 3, 9, jacket);
    fill(ctx, x + 26, torsoY, 3, 9, jacket);
    fill(ctx, x + 7, torsoY + 8, 3, 1, jacketHi);
    fill(ctx, x + 26, torsoY + 8, 3, 1, jacketHi);
    fill(ctx, x + 7, torsoY + 9 + counter[frame % 4], 3, 2, skin);
    fill(ctx, x + 26, torsoY + 9 + stride[frame % 4], 3, 2, skin);
    fill(ctx, x + 9, torsoY, 3, 3, jacketHi);
    fill(ctx, x + 24, torsoY, 3, 3, jacketHi);
    fill(ctx, x + 11, torsoY, 14, 11, jacket);
    fill(ctx, x + 17, torsoY + 1, 2, 9, shirt);

    const leftLegY = y + 27 + bob + leftLeg;
    const rightLegY = y + 27 + bob + rightLeg;
    fill(ctx, x + 12, leftLegY, 5, 9, pants);
    fill(ctx, x + 19, rightLegY, 5, 9, pants);
    fill(ctx, x + 12, leftLegY, 1, 9, 'rgba(255,255,255,0.10)');
    fill(ctx, x + 19, rightLegY, 1, 9, 'rgba(255,255,255,0.10)');
    fill(ctx, x + 11, leftLegY + 7, 7, 2, hex(pal.shoe));
    fill(ctx, x + 18, rightLegY + 7, 7, 2, hex(pal.shoe));
    fill(ctx, x + 11, leftLegY + 8, 7, 1, 'rgba(0,0,0,0.28)');
    fill(ctx, x + 18, rightLegY + 8, 7, 1, 'rgba(0,0,0,0.28)');
}

function drawCharacterSheet(scene: Scene, key: string, frame: number, pal: CharacterPalette) {
    const { ctx, texture, commit } = makeCanvas(scene, key, frame * 6, frame);
    for (let i = 0; i < 6; i++) {
        drawCharacterFrame(ctx, i * frame, 0, pal, i);
    }
    commit();
    scene.textures.addSpriteSheet(key, texture, { frameWidth: frame, frameHeight: frame });
}

function drawVehicle(ctx: CanvasRenderingContext2D, variant: number) {
    const { body, roof, glass, tire, hub, headlight, tailLight } = PALETTE.vehicle;
    const bodyColor = hex(body[variant % body.length]);
    const roofColor = hex(roof[variant % roof.length]);
    const glassColor = hex(glass[variant % glass.length]);

    fill(ctx, 4, 6, 48, 24, 'rgba(24,34,24,0.20)');
    fill(ctx, 3, 5, 50, 23, 'rgba(24,34,24,0.14)');

    for (const wx of [9, 36]) {
        fill(ctx, wx, 1, 9, 4, hex(tire));
        fill(ctx, wx + 2, 2, 5, 1, hex(hub));
        fill(ctx, wx, 25, 9, 4, hex(tire));
        fill(ctx, wx + 2, 27, 5, 1, hex(hub));
    }

    fill(ctx, 5, 4, 44, 22, bodyColor);
    fill(ctx, 3, 6, 48, 18, bodyColor);
    fill(ctx, 6, 4, 42, 2, 'rgba(255,255,255,0.24)');
    fill(ctx, 4, 6, 46, 1, 'rgba(255,255,255,0.14)');
    fill(ctx, 6, 24, 42, 2, 'rgba(0,0,0,0.18)');
    fill(ctx, 4, 23, 46, 1, 'rgba(0,0,0,0.10)');

    fill(ctx, 33, 3, 4, 2, 'rgba(0,0,0,0.35)');
    fill(ctx, 33, 25, 4, 2, 'rgba(0,0,0,0.35)');

    fill(ctx, 48, 6, 3, 3, hex(headlight));
    fill(ctx, 48, 19, 3, 3, hex(headlight));
    fill(ctx, 50, 9, 1, 12, 'rgba(0,0,0,0.16)');
    fill(ctx, 3, 7, 2, 3, hex(tailLight));
    fill(ctx, 3, 18, 2, 3, hex(tailLight));

    fill(ctx, 15, 8, 24, 14, 'rgba(0,0,0,0.26)');
    fill(ctx, 16, 9, 5, 12, glassColor);
    fill(ctx, 17, 10, 3, 2, 'rgba(255,255,255,0.42)');
    fill(ctx, 21, 9, 11, 12, roofColor);
    fill(ctx, 22, 9, 9, 2, 'rgba(255,255,255,0.38)');
    fill(ctx, 22, 19, 9, 2, 'rgba(0,0,0,0.10)');
    fill(ctx, 32, 9, 6, 12, glassColor);
    fill(ctx, 33, 10, 4, 3, 'rgba(255,255,255,0.5)');
    fill(ctx, 36, 15, 1, 5, 'rgba(255,255,255,0.22)');
}

export function generateAllTextures(scene: Scene) {
    if (scene.textures.exists(TEX.groundA)) {
        return;
    }

    const { ground } = PALETTE;
    drawGround(scene, TEX.groundA, ground[0], 0);
    drawGround(scene, TEX.groundB, ground[1], 1);
    drawGround(scene, TEX.groundC, ground[2], 2);

    {
        const { ctx, commit } = makeCanvas(scene, TEX.roadH, GROUND_TILE, GROUND_TILE);
        drawRoad(ctx, false);
        commit();
    }
    {
        const { ctx, commit } = makeCanvas(scene, TEX.roadV, GROUND_TILE, GROUND_TILE);
        drawRoad(ctx, true);
        commit();
    }
    {
        const { ctx, commit } = makeCanvas(scene, TEX.sidewalk, TILE, TILE);
        drawSidewalk(ctx);
        commit();
    }
    {
        const { ctx, commit } = makeCanvas(scene, TEX.plaza, GROUND_TILE, GROUND_TILE);
        drawPlaza(ctx);
        commit();
    }
    {
        const { ctx, commit } = makeCanvas(scene, TEX.wall, TILE, TILE);
        drawWall(ctx);
        commit();
    }
    {
        const { ctx, commit } = makeCanvas(scene, TEX.park, GROUND_TILE, GROUND_TILE);
        drawPark(ctx);
        commit();
    }
    {
        const { ctx, commit } = makeCanvas(scene, TEX.floor, TILE, TILE);
        drawInteriorFloor(ctx);
        commit();
    }
    {
        const { ctx, commit } = makeCanvas(scene, TEX.interiorWall, TILE, TILE);
        drawInteriorWall(ctx);
        commit();
    }
    {
        const { ctx, commit } = makeCanvas(scene, TEX.furniture, TILE, TILE);
        drawFurniture(ctx);
        commit();
    }

    {
        const { ctx, commit } = makeCanvas(scene, TEX.tree, 48, 52);
        drawTree(ctx);
        commit();
    }
    {
        const { ctx, commit } = makeCanvas(scene, TEX.fountainBase, 140, 140);
        drawFountainBase(ctx);
        commit();
    }
    {
        const { ctx, texture, commit } = makeCanvas(scene, TEX.fountainWater, 84 * 4, 84);
        for (let f = 0; f < 4; f++) {
            drawWaterFrame(ctx, f);
        }
        commit();
        scene.textures.addSpriteSheet(TEX.fountainWater, texture, { frameWidth: 84, frameHeight: 84 });
    }
    for (const def of LANDMARKS) {
        const { ctx, commit } = makeCanvas(scene, `facade-${def.id}`, def.w, def.h);
        drawFacade(ctx, def.id, def.w, def.h, def.door.side);
        commit();
    }

    drawCharacterSheet(scene, TEX.player, PLAYER_FRAME, PALETTE.character.player);
    drawCharacterSheet(scene, TEX.npcA, NPC_FRAME, PALETTE.character.npcA);
    drawCharacterSheet(scene, TEX.npcB, NPC_FRAME, PALETTE.character.npcB);
    drawCharacterSheet(scene, TEX.npcC, NPC_FRAME, PALETTE.character.npcC);

    for (let v = 0; v < 3; v++) {
        const { ctx, commit } = makeCanvas(scene, `vehicle-${v}`, 54, 30);
        drawVehicle(ctx, v);
        commit();
    }
}

export function createAnims(scene: Scene) {
    if (scene.anims.exists('player-walk')) {
        return;
    }
    for (const key of [TEX.player, TEX.npcA, TEX.npcB, TEX.npcC]) {
        scene.anims.create({
            key: `${key}-walk`,
            frames: scene.anims.generateFrameNumbers(key, { start: 0, end: 3 }),
            frameRate: 9,
            repeat: -1,
        });
        scene.anims.create({
            key: `${key}-idle`,
            frames: scene.anims.generateFrameNumbers(key, { start: 4, end: 5 }),
            frameRate: 2,
            repeat: -1,
        });
    }
    scene.anims.create({
        key: 'fountain-water',
        frames: scene.anims.generateFrameNumbers(TEX.fountainWater, { start: 0, end: 3 }),
        frameRate: 5,
        repeat: -1,
    });
}
