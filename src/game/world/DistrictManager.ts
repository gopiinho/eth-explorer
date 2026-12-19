import { generateTown, type TownDef } from './TownGenerator';

export type DistrictName = 'civic-plaza' | 'north' | 'south' | 'east' | 'west';

export class DistrictManager {
    readonly town: TownDef;
    readonly seed: number;

    constructor(seed: number) {
        this.seed = seed;
        this.town = generateTown(seed);
    }

    getDistrictOf(x: number, y: number): DistrictName {
        const bounds = this.town.plaza;
        const left = bounds.x - bounds.w / 2;
        const right = bounds.x + bounds.w / 2;
        const top = bounds.y - bounds.h / 2;
        const bottom = bounds.y + bounds.h / 2;
        const inPlaza = x >= left && x <= right && y >= top && y <= bottom;
        if (inPlaza) {
            return 'civic-plaza';
        }
        if (y < top) {
            return 'north';
        }
        if (y > bottom) {
            return 'south';
        }
        if (x < left) {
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
