export interface SaveDataV4 {
    version: 4;
    seed: number;
    spawnX: number | null;
    spawnY: number | null;
}

export class GameState {
    seed: number;
    spawnX: number | null = null;
    spawnY: number | null = null;
    inputLocked = false;
    inputLockOwner: string | null = null;

    constructor(seed: number) {
        this.seed = seed;
    }

    toSaveData(): SaveDataV4 {
        return {
            version: 4,
            seed: this.seed,
            spawnX: this.spawnX,
            spawnY: this.spawnY,
        };
    }

    applySaveData(data: SaveDataV4) {
        this.seed = data.seed;
        this.spawnX = data.spawnX;
        this.spawnY = data.spawnY;
    }
}
