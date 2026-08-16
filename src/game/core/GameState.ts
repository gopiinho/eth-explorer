export type WeatherType = 'clear' | 'rain' | 'fog';

export interface SaveData {
    version: 2;
    seed: number;
    spawnX: number | null;
    spawnY: number | null;
    day: number;
    secondsOfDay: number;
    tokens: number;
    weather: WeatherType;
}

export class GameState {
    seed: number;
    spawnX: number | null = null;
    spawnY: number | null = null;
    day = 1;
    secondsOfDay = 9 * 3600;
    weather: WeatherType = 'clear';
    tokens = 0.42;

    constructor(seed: number) {
        this.seed = seed;
    }

    hoursOfDay(): number {
        return Math.floor(this.secondsOfDay / 3600);
    }

    minutesOfDay(): number {
        return Math.floor((this.secondsOfDay % 3600) / 60);
    }

    toSaveData(): SaveData {
        return {
            version: 2,
            seed: this.seed,
            spawnX: this.spawnX,
            spawnY: this.spawnY,
            day: this.day,
            secondsOfDay: this.secondsOfDay,
            tokens: this.tokens,
            weather: this.weather,
        };
    }

    applySaveData(data: SaveData) {
        this.seed = data.seed;
        this.spawnX = data.spawnX;
        this.spawnY = data.spawnY;
        this.day = data.day;
        this.secondsOfDay = data.secondsOfDay;
        this.tokens = data.tokens;
        this.weather = data.weather;
    }
}
