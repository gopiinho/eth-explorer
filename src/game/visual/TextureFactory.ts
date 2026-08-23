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
    neonGlow: 'neon-glow',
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

function drawGround(scene: Scene, key: string, base: number, dark: number, density: number) {
    const { ctx, commit } = makeCanvas(scene, key, GROUND_TILE, GROUND_TILE);
    fill(ctx, 0, 0, GROUND_TILE, GROUND_TILE, hex(base));
    speckle(ctx, GROUND_TILE, GROUND_TILE, rgba(dark, 0.5), density);
    commit();
}

function drawRoad(ctx: CanvasRenderingContext2D, vertical: boolean) {
    fill(ctx, 0, 0, GROUND_TILE, GROUND_TILE, hex(PALETTE.road));
    if (vertical) {
        fill(ctx, 2, 0, 3, GROUND_TILE, hex(PALETTE.roadEdge));
        fill(ctx, GROUND_TILE - 5, 0, 3, GROUND_TILE, hex(PALETTE.roadEdge));
        for (let y = 6; y < GROUND_TILE; y += 34) {
            fill(ctx, 29, y, 6, 18, hex(PALETTE.roadLane));
        }
    } else {
        fill(ctx, 0, 2, GROUND_TILE, 3, hex(PALETTE.roadEdge));
        fill(ctx, 0, GROUND_TILE - 5, GROUND_TILE, 3, hex(PALETTE.roadEdge));
        for (let x = 6; x < GROUND_TILE; x += 34) {
            fill(ctx, x, 29, 18, 6, hex(PALETTE.roadLane));
        }
    }
}

function drawSidewalk(ctx: CanvasRenderingContext2D) {
    fill(ctx, 0, 0, TILE, TILE, hex(PALETTE.sidewalk));
    fill(ctx, 0, TILE - 1, TILE, 1, hex(PALETTE.sidewalkEdge));
    fill(ctx, TILE - 1, 0, 1, TILE, hex(PALETTE.sidewalkEdge));
    speckle(ctx, TILE, TILE, rgba(0x000000, 0.35), 0.05, 1);
}

function drawPlaza(ctx: CanvasRenderingContext2D) {
    fill(ctx, 0, 0, GROUND_TILE, GROUND_TILE, hex(PALETTE.plaza));
    fill(ctx, 0, 0, GROUND_TILE, 1, rgba(PALETTE.plazaEdge, 0.35));
    fill(ctx, 0, GROUND_TILE - 1, GROUND_TILE, 1, rgba(PALETTE.plazaEdge, 0.35));
    speckle(ctx, GROUND_TILE, GROUND_TILE, rgba(PALETTE.plazaEdge, 0.12), 0.08, 4);
}

function drawWall(ctx: CanvasRenderingContext2D) {
    fill(ctx, 0, 0, TILE, TILE, hex(PALETTE.wall));
    fill(ctx, 0, 0, TILE, 3, hex(PALETTE.wallEdge));
    fill(ctx, 0, 14, TILE, 1, rgba(PALETTE.wallEdge, 0.5));
    fill(ctx, 0, 28, TILE, 1, rgba(PALETTE.wallEdge, 0.35));
    fill(ctx, 6, 15, 4, 4, rgba(PALETTE.wallEdge, 0.4));
    fill(ctx, 22, 29, 4, 3, rgba(PALETTE.wallEdge, 0.3));
}

function drawPark(ctx: CanvasRenderingContext2D) {
    const { park, treeLeaf, treeLeafHi } = PALETTE;
    fill(ctx, 0, 0, GROUND_TILE, GROUND_TILE, hex(park[0]));
    speckle(ctx, GROUND_TILE, GROUND_TILE, hex(park[1]), 0.16, 4);
    speckle(ctx, GROUND_TILE, GROUND_TILE, rgba(treeLeaf, 0.4), 0.05, 2);
    speckle(ctx, GROUND_TILE, GROUND_TILE, rgba(treeLeafHi, 0.25), 0.02, 2);
}

function drawInteriorFloor(ctx: CanvasRenderingContext2D) {
    fill(ctx, 0, 0, TILE, TILE, hex(PALETTE.floor));
    fill(ctx, 0, TILE - 1, TILE, 1, hex(PALETTE.floorEdge));
    fill(ctx, TILE - 1, 0, 1, TILE, hex(PALETTE.floorEdge));
    speckle(ctx, TILE, TILE, rgba(0x000000, 0.4), 0.06, 1);
}

function drawInteriorWall(ctx: CanvasRenderingContext2D) {
    fill(ctx, 0, 0, TILE, TILE, hex(PALETTE.interiorWall));
    fill(ctx, 0, 0, TILE, 3, hex(PALETTE.interiorWallEdge));
    fill(ctx, 0, 15, TILE, 1, rgba(PALETTE.interiorWallEdge, 0.5));
    fill(ctx, 8, 5, 5, 4, rgba(PALETTE.interiorWallEdge, 0.5));
}

function drawFurniture(ctx: CanvasRenderingContext2D) {
    fill(ctx, 0, 0, TILE, TILE, hex(PALETTE.furniture));
    fill(ctx, 0, 0, TILE, 2, hex(PALETTE.furnitureEdge));
    fill(ctx, 0, 0, 2, TILE, hex(PALETTE.furnitureEdge));
    fill(ctx, 0, TILE - 2, TILE, 2, rgba(0x000000, 0.5));
    fill(ctx, TILE - 2, 0, 2, TILE, rgba(0x000000, 0.5));
}

function drawTree(ctx: CanvasRenderingContext2D) {
    const { treeTrunk, treeLeaf, treeLeafHi } = PALETTE;
    fill(ctx, 21, 38, 6, 14, hex(treeTrunk));
    fill(ctx, 19, 48, 10, 2, rgba(0x000000, 0.4));
    const tiers: Array<[number, number, number, number]> = [
        [10, 8, 28, 14],
        [14, 20, 20, 12],
        [19, 30, 10, 8],
    ];
    for (const [x, y, w, h] of tiers) {
        fill(ctx, x, y, w, h, hex(treeLeaf));
        fill(ctx, x + 3, y + 3, w - 8, 2, hex(treeLeafHi));
        fill(ctx, x + 2, y, w - 4, 2, rgba(0x000000, 0.25));
    }
    for (const [x, y, w, h] of tiers) {
        fill(ctx, x, y + h - 2, w, 2, rgba(0x000000, 0.3));
    }
}

function drawFountainBase(ctx: CanvasRenderingContext2D) {
    const { fountainBase, fountainBaseEdge } = PALETTE;
    fill(ctx, 0, 0, 140, 140, hex(fountainBase));
    fill(ctx, 0, 0, 140, 2, hex(fountainBaseEdge));
    fill(ctx, 0, 0, 2, 140, hex(fountainBaseEdge));
    fill(ctx, 0, 138, 140, 2, rgba(0x000000, 0.5));
    fill(ctx, 138, 0, 2, 140, rgba(0x000000, 0.5));
    fill(ctx, 20, 20, 100, 100, hex(fountainBaseEdge));
    fill(ctx, 24, 24, 92, 92, rgba(0x000000, 0.35));
}

function drawWaterFrame(ctx: CanvasRenderingContext2D, frame: number) {
    const { water, waterDeep, waterHi } = PALETTE;
    fill(ctx, 0, 0, 84, 84, hex(waterDeep));
    speckle(ctx, 84, 84, rgba(water, 0.5), 0.2, 2);
    const ringInset = 10 + frame * 2;
    const ringSize = 84 - ringInset * 2;
    for (const [inset, size, color, alpha] of [
        [ringInset, ringSize, water, 0.5],
        [ringInset + 8, ringSize - 16, waterHi, 0.4],
    ] as const) {
        const c = rgba(color, alpha);
        fill(ctx, inset, inset, size, 2, c);
        fill(ctx, inset, inset + size - 2, size, 2, c);
        fill(ctx, inset, inset, 2, size, c);
        fill(ctx, inset + size - 2, inset, 2, size, c);
    }
}

function drawNeonGlow(ctx: CanvasRenderingContext2D) {
    const gradient = ctx.createRadialGradient(32, 16, 2, 32, 16, 30);
    gradient.addColorStop(0, 'rgba(255,255,255,0.85)');
    gradient.addColorStop(0.4, 'rgba(180,230,255,0.3)');
    gradient.addColorStop(1, 'rgba(180,230,255,0)');
    fill(ctx, 0, 0, 64, 32, gradient);
}

function drawFacade(ctx: CanvasRenderingContext2D, id: string, w: number, h: number, doorSide: DoorSide) {
    const pal = PALETTE.facade[id as keyof typeof PALETTE.facade] ?? PALETTE.facade.home;
    fill(ctx, 0, 0, w, h, hex(pal.base));
    fill(ctx, 0, h - 5, w, 5, rgba(0x000000, 0.5));
    fill(ctx, 0, 0, 3, h, rgba(0x000000, 0.4));
    fill(ctx, w - 3, 0, 3, h, rgba(0x000000, 0.4));

    fill(ctx, 0, 10, w, 8, hex(pal.strip));
    fill(ctx, 0, 18, w, 3, rgba(0x000000, 0.45));
    for (let x = 6; x < w - 10; x += 26) {
        fill(ctx, x, 12, 14, 4, hex(pal.stripHi));
    }
    fill(ctx, 0, 22, w, 2, rgba(pal.baseHi, 0.8));

    const windowW = 22;
    const windowH = 16;
    const cols = Math.max(2, Math.floor((w - 70) / 84));
    const rows = Math.max(2, Math.floor((h - 80) / 62));
    const totalW = cols * windowW + (cols - 1) * 18;
    const totalH = rows * windowH + (rows - 1) * 18;
    const x0 = Math.floor((w - totalW) / 2);
    const y0 = Math.floor(44 + (h - 100 - totalH) / 2);
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const x = x0 + c * (windowW + 18);
            const y = y0 + r * (windowH + 18);
            fill(ctx, x - 2, y - 2, windowW + 4, windowH + 4, rgba(0x000000, 0.6));
            fill(ctx, x, y, windowW, windowH, hex(pal.window));
            fill(ctx, x + 3, y + 3, windowW - 6, windowH - 6, rgba(pal.windowLit, 0.55));
            fill(ctx, x + 3, y + windowH - 3, windowW - 6, 1, rgba(0x000000, 0.6));
        }
    }

    const doorW = doorSide === 'E' || doorSide === 'W' ? 40 : 26;
    const doorH = doorSide === 'E' || doorSide === 'W' ? 26 : 40;
    let dx = Math.floor((w - doorW) / 2);
    let dy = Math.floor((h - doorH) / 2);
    if (doorSide === 'N') dy = 34;
    if (doorSide === 'S') dy = h - doorH - 16;
    if (doorSide === 'E') dx = w - doorW - 16;
    if (doorSide === 'W') dx = 16;
    const lintel =
        doorSide === 'E' || doorSide === 'W'
            ? { x: dx - 2, y: dy - 2, w: doorW + 4, h: 4 }
            : { x: dx - 2, y: dy - 2, w: 4, h: doorH + 4 };
    fill(ctx, lintel.x, lintel.y, lintel.w, lintel.h, hex(pal.strip));
    fill(ctx, dx - 2, dy - 2, doorW + 4, doorH + 4, hex(pal.baseHi));
    fill(ctx, dx, dy, doorW, doorH, hex(PALETTE.door));
    fill(ctx, dx + 3, dy + 3, doorW - 6, 2, rgba(0xffffff, 0.12));
}

const CHARACTER_FRAME_Y = 4;

interface CharacterPalette {
    jacket: number;
    jacketHi: number;
    pants: number;
    skin: number;
}

function drawCharacterFrame(ctx: CanvasRenderingContext2D, x: number, y: number, pal: CharacterPalette, frame: number) {
    const jacket = hex(pal.jacket);
    const jacketHi = hex(pal.jacketHi);
    const pants = hex(pal.pants);
    const skin = hex(pal.skin);
    const dark = 'rgba(8,10,18,0.9)';

    const stride = [0, -2, 0, 1];
    const counter = [0, 1, 0, -2];
    const leftLeg = stride[frame % 4];
    const rightLeg = counter[frame % 4];
    const bob = frame >= CHARACTER_FRAME_Y ? -1 : 0;

    const headY = y + 7 + bob;
    fill(ctx, x + 12, headY - 4, 12, 4, 'rgba(15,23,42,0.95)');
    fill(ctx, x + 14, headY - 2, 8, 1, jacketHi);
    fill(ctx, x + 13, headY, 10, 9, skin);
    fill(ctx, x + 14, headY + 2, 2, 1, dark);
    fill(ctx, x + 20, headY + 2, 2, 1, dark);

    const torsoY = y + 16 + bob;
    fill(ctx, x + 7, torsoY, 3, 9, jacket);
    fill(ctx, x + 26, torsoY, 3, 9, jacket);
    fill(ctx, x + 7, torsoY + 9 + counter[frame % 4], 3, 2, skin);
    fill(ctx, x + 26, torsoY + 9 + stride[frame % 4], 3, 2, skin);
    fill(ctx, x + 9, torsoY, 3, 3, jacketHi);
    fill(ctx, x + 24, torsoY, 3, 3, jacketHi);
    fill(ctx, x + 11, torsoY, 14, 11, jacket);
    fill(ctx, x + 17, torsoY + 1, 2, 9, rgba(pal.jacketHi, 0.8));

    const leftLegY = y + 27 + bob + leftLeg;
    const rightLegY = y + 27 + bob + rightLeg;
    fill(ctx, x + 12, leftLegY, 5, 9, pants);
    fill(ctx, x + 19, rightLegY, 5, 9, pants);
    fill(ctx, x + 11, leftLegY + 7, 7, 2, 'rgba(11,17,32,0.95)');
    fill(ctx, x + 18, rightLegY + 7, 7, 2, 'rgba(11,17,32,0.95)');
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
    const { body, cockpit, glow } = PALETTE.vehicle;
    const bodyColor = hex(body[variant % body.length]);
    const cockpitColor = hex(cockpit[variant % cockpit.length]);
    fill(ctx, 0, 0, 54, 30, 'rgba(8,10,18,0.85)');
    fill(ctx, 2, 4, 50, 22, bodyColor);
    fill(ctx, 2, 4, 50, 3, rgba(0xffffff, 0.14));
    fill(ctx, 4, 9, 46, 12, rgba(0x000000, 0.3));
    fill(ctx, 14, 10, 26, 10, cockpitColor);
    fill(ctx, 14, 10, 26, 2, rgba(0xffffff, 0.25));
    fill(ctx, 4, 25, 46, 3, hex(glow[variant % glow.length]));
    fill(ctx, 0, 28, 54, 2, rgba(0x000000, 0.4));
}

export function generateAllTextures(scene: Scene) {
    if (scene.textures.exists(TEX.groundA)) {
        return;
    }

    const { ground } = PALETTE;
    drawGround(scene, TEX.groundA, ground[0], 0x000000, 0.06);
    drawGround(scene, TEX.groundB, ground[1], 0x000000, 0.09);
    drawGround(scene, TEX.groundC, ground[2], 0x1a1630, 0.07);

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
    {
        const { ctx, commit } = makeCanvas(scene, TEX.neonGlow, 64, 32);
        drawNeonGlow(ctx);
        commit();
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
