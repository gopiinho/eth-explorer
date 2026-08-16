import { generateTown, type TownDef } from './TownGenerator';

export type DistrictName = 'civic-plaza' | 'north' | 'south' | 'east' | 'west';

const RING_BOUNDS = { x: 1960, y: 1300, w: 880, h: 880 };

export class DistrictManager {
    readonly town: TownDef;
    readonly seed: number;

    constructor(seed: number) {
        this.seed = seed;
        this.town = generateTown(seed);
    }

    getDistrictOf(x: number, y: number): DistrictName {
        const inPlaza =
            x >= RING_BOUNDS.x - RING_BOUNDS.w / 2 &&
            x <= RING_BOUNDS.x + RING_BOUNDS.w / 2 &&
            y >= RING_BOUNDS.y - RING_BOUNDS.h / 2 &&
            y <= RING_BOUNDS.y + RING_BOUNDS.h / 2;
        if (inPlaza) {
            return 'civic-plaza';
        }
        if (y < RING_BOUNDS.y - RING_BOUNDS.h / 2) {
            return 'north';
        }
        if (y > RING_BOUNDS.y + RING_BOUNDS.h / 2) {
            return 'south';
        }
        if (x < RING_BOUNDS.x - RING_BOUNDS.w / 2) {
            return 'west';
        }
        return 'east';
    }

    labelFor(district: DistrictName): string {
        switch (district) {
            case 'civic-plaza':
                return 'CIVIC PLAZA';
            case 'north':
                return 'NORTH DISTRICT';
            case 'south':
                return 'SOUTH DISTRICT';
            case 'east':
                return 'EAST DISTRICT';
            case 'west':
                return 'WEST DISTRICT';
        }
    }
}
