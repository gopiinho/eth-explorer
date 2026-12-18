export interface SaveData {
    version: 3;
    seed: number;
    spawnX: number | null;
    spawnY: number | null;
    tokens: number;
}

export class GameState {
    seed: number;
    spawnX: number | null = null;
    spawnY: number | null = null;
    tokens = Number.NaN;

    constructor(seed: number) {
        this.seed = seed;
    }

    toSaveData(): SaveData {
        return {
            version: 3,
            seed: this.seed,
            spawnX: this.spawnX,
            spawnY: this.spawnY,
            tokens: this.tokens,
        };
    }

    applySaveData(data: SaveData) {
        this.seed = data.seed;
        this.spawnX = data.spawnX;
        this.spawnY = data.spawnY;
        this.tokens = data.tokens;
    }
}
