export interface Rect {
    x: number;
    y: number;
    w: number;
    h: number;
}

export type DoorSide = 'N' | 'S' | 'E' | 'W';

export interface Door {
    x: number;
    y: number;
    side: DoorSide;
}

export interface TownBuilding {
    id: string;
    label: string | null;
    x: number;
    y: number;
    w: number;
    h: number;
    color: number;
    roof: number | null;
    enterable: boolean;
    door: Readonly<Door> | null;
    interiorId: string | null;
}

export interface ParkTree {
    x: number;
    y: number;
    s: number;
}

export interface Park {
    rect: Rect;
    trees: ParkTree[];
}

export interface VehicleSpot {
    x: number;
    y: number;
    w: number;
    h: number;
}

export interface TownDef {
    seed: number;
    worldWidth: number;
    worldHeight: number;
    walls: Rect[];
    roads: Rect[];
    plaza: Rect;
    fountainBase: Rect;
    fountainWater: Rect;
    parks: Park[];
    buildings: TownBuilding[];
    npcSpawns: { x: number; y: number }[];
    vehicleSpots: VehicleSpot[];
    playerSpawn: { x: number; y: number };
}

const WORLD_WIDTH = 2460;
const WORLD_HEIGHT = 2260;
const WALL_SIZE = 60;
const ROAD_SIZE = 80;
const SHIFT_X = -1170;
const SHIFT_Y = -670;

export interface LandmarkDef {
    readonly id: string;
    readonly label: string;
    readonly x: number;
    readonly y: number;
    readonly w: number;
    readonly h: number;
    readonly door: Readonly<Door>;
}

const LANDMARK_DATA: LandmarkDef[] = [
    { id: 'bank', label: 'TOWN BANK', x: 2400, y: 1090, w: 420, h: 300, door: { x: 2400, y: 1240, side: 'S' } },
    {
        id: 'exchange',
        label: 'TOWN EXCHANGE',
        x: 3100,
        y: 1800,
        w: 340,
        h: 320,
        door: { x: 2930, y: 1800, side: 'W' },
    },
    { id: 'market', label: 'MARKETPLACE', x: 2400, y: 2510, w: 440, h: 300, door: { x: 2400, y: 2360, side: 'N' } },
    { id: 'home', label: 'YOUR HOME', x: 1700, y: 1800, w: 320, h: 260, door: { x: 1860, y: 1800, side: 'E' } },
];

export const LANDMARKS: readonly LandmarkDef[] = Object.freeze(
    LANDMARK_DATA.map((def) => Object.freeze({ ...def, door: Object.freeze({ ...def.door }) })),
);

const LANDMARK_NPCS: readonly { readonly x: number; readonly y: number }[] = [
    { x: 2400, y: 1280 },
    { x: 2890, y: 1800 },
    { x: 2400, y: 2330 },
    { x: 1900, y: 1910 },
];

const PARK_RECTS: readonly Rect[] = [
    { x: 2075, y: 1120, w: 180, h: 260 },
    { x: 2725, y: 1120, w: 180, h: 260 },
    { x: 2065, y: 2510, w: 180, h: 260 },
    { x: 2705, y: 2510, w: 150, h: 260 },
    { x: 1560, y: 1480, w: 200, h: 160 },
    { x: 1560, y: 2120, w: 200, h: 160 },
    { x: 1470, y: 1800, w: 100, h: 320 },
    { x: 3100, y: 1480, w: 200, h: 160 },
    { x: 3100, y: 2120, w: 200, h: 160 },
    { x: 3340, y: 1800, w: 120, h: 320 },
    { x: 1700, y: 1105, w: 400, h: 350 },
    { x: 3100, y: 1105, w: 400, h: 350 },
    { x: 1700, y: 2495, w: 400, h: 350 },
    { x: 3100, y: 2495, w: 400, h: 350 },
];

function mulberry32(a: number) {
    return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function pick<T>(rng: () => number, items: T[]): T {
    return items[Math.floor(rng() * items.length)];
}

function makePark(rng: () => number, rect: Rect): Park {
    const treeCount = 4 + Math.floor(rng() * 5);
    const trees: ParkTree[] = [];
    for (let i = 0; i < treeCount; i++) {
        trees.push({
            x: rect.x + 24 + rng() * (rect.w - 48),
            y: rect.y + 24 + rng() * (rect.h - 48),
            s: 10 + rng() * 8,
        });
    }
    return { rect, trees };
}

function shiftRect(rect: Rect): Rect {
    return { x: rect.x + SHIFT_X, y: rect.y + SHIFT_Y, w: rect.w, h: rect.h };
}

function shiftPoint(point: { x: number; y: number }): { x: number; y: number } {
    return { x: point.x + SHIFT_X, y: point.y + SHIFT_Y };
}

export function generateTown(seed: number): TownDef {
    const rng = mulberry32(seed);

    const roads: Rect[] = [
        { x: 2400, y: 1340, w: 880, h: ROAD_SIZE },
        { x: 2400, y: 2260, w: 880, h: ROAD_SIZE },
        { x: 1960, y: 1800, w: ROAD_SIZE, h: 880 },
        { x: 2840, y: 1800, w: ROAD_SIZE, h: 880 },
        { x: 2400, y: 860, w: 2080, h: ROAD_SIZE },
        { x: 2400, y: 2740, w: 2080, h: ROAD_SIZE },
        { x: 1360, y: 1800, w: ROAD_SIZE, h: 2080 },
        { x: 3440, y: 1800, w: ROAD_SIZE, h: 2080 },
    ];

    const buildings: TownBuilding[] = LANDMARKS.map((def) => ({
        id: def.id,
        label: def.label,
        x: def.x,
        y: def.y,
        w: def.w,
        h: def.h,
        color: 0x64748b,
        roof: 0x76849c,
        enterable: true,
        door: def.door,
        interiorId: def.id,
    }));

    const parks: Park[] = PARK_RECTS.map((rect) => makePark(rng, rect));

    const usedRoads = new Set<Rect>();
    const npcSpawns = [...LANDMARK_NPCS];
    for (let i = 0; i < 6; i++) {
        const road = pick(rng, roads);
        usedRoads.add(road);
        const inset = 34;
        npcSpawns.push({
            x: road.x - road.w / 2 + inset + rng() * (road.w - inset * 2),
            y: road.y - road.h / 2 + inset + rng() * (road.h - inset * 2),
        });
    }

    const vehicleSpots: VehicleSpot[] = [];
    const parkingCandidates = roads.filter((road) => !usedRoads.has(road));
    for (let i = 0; i < 3 && parkingCandidates.length > 0; i++) {
        const candidateIndex = Math.floor(rng() * parkingCandidates.length);
        const road = parkingCandidates[candidateIndex];
        parkingCandidates.splice(candidateIndex, 1);
        if (road.w >= road.h) {
            const edge = rng() < 0.5 ? -1 : 1;
            vehicleSpots.push({
                x: road.x - road.w / 2 + 90 + rng() * (road.w - 180),
                y: road.y + edge * (road.h / 2 - 18),
                w: 54,
                h: 30,
            });
        } else {
            const edge = rng() < 0.5 ? -1 : 1;
            vehicleSpots.push({
                x: road.x + edge * (road.w / 2 - 18),
                y: road.y - road.h / 2 + 90 + rng() * (road.h - 180),
                w: 30,
                h: 54,
            });
        }
    }

    return {
        seed,
        worldWidth: WORLD_WIDTH,
        worldHeight: WORLD_HEIGHT,
        walls: [
            { x: WORLD_WIDTH / 2, y: WALL_SIZE / 2, w: WORLD_WIDTH, h: WALL_SIZE },
            { x: WORLD_WIDTH / 2, y: WORLD_HEIGHT - WALL_SIZE / 2, w: WORLD_WIDTH, h: WALL_SIZE },
            { x: WALL_SIZE / 2, y: WORLD_HEIGHT / 2, w: WALL_SIZE, h: WORLD_HEIGHT },
            { x: WORLD_WIDTH - WALL_SIZE / 2, y: WORLD_HEIGHT / 2, w: WALL_SIZE, h: WORLD_HEIGHT },
        ],
        roads: roads.map(shiftRect),
        plaza: shiftRect({ x: 2400, y: 1800, w: 800, h: 800 }),
        fountainBase: shiftRect({ x: 2400, y: 1800, w: 140, h: 140 }),
        fountainWater: shiftRect({ x: 2400, y: 1800, w: 84, h: 84 }),
        parks: parks.map((park) => ({
            rect: shiftRect(park.rect),
            trees: park.trees.map((tree) => ({ ...tree, x: tree.x + SHIFT_X, y: tree.y + SHIFT_Y })),
        })),
        buildings: buildings.map((building) => ({
            ...building,
            x: building.x + SHIFT_X,
            y: building.y + SHIFT_Y,
            door: building.door
                ? { ...building.door, x: building.door.x + SHIFT_X, y: building.door.y + SHIFT_Y }
                : null,
        })),
        npcSpawns: npcSpawns.map(shiftPoint),
        vehicleSpots: vehicleSpots.map(shiftRect),
        playerSpawn: shiftPoint({ x: 1910, y: 1800 }),
    };
}
