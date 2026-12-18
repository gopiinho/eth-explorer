import type { GameState, SaveData } from '../core/GameState';

const SAVE_KEY = 'ethereum-town-save-v1';
const AUTOSAVE_INTERVAL = 30;

interface LegacySaveData {
    version: 2;
    seed: number;
    spawnX: number | null;
    spawnY: number | null;
    tokens: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function parseSaveData(raw: unknown): SaveData | null {
    if (!isRecord(raw)) {
        return null;
    }
    if (raw.version !== 3 && raw.version !== 2) {
        return null;
    }
    if (typeof raw.seed !== 'number') {
        return null;
    }
    const spawnX = typeof raw.spawnX === 'number' ? raw.spawnX : null;
    const spawnY = typeof raw.spawnY === 'number' ? raw.spawnY : null;
    const tokens = typeof raw.tokens === 'number' ? raw.tokens : Number.NaN;
    return { version: 3, seed: raw.seed, spawnX, spawnY, tokens };
}

export class SaveSystem {
    private state: GameState;
    private autosaveTimer = AUTOSAVE_INTERVAL;

    constructor(state: GameState) {
        this.state = state;
    }

    load() {
        try {
            const raw = localStorage.getItem(SAVE_KEY);
            if (!raw) {
                return;
            }
            const data = parseSaveData(JSON.parse(raw) as LegacySaveData | SaveData);
            if (!data) {
                return;
            }
            this.state.applySaveData(data);
        } catch {
            try {
                localStorage.removeItem(SAVE_KEY);
            } catch {
                // storage unavailable — continue without persistence
            }
        }
    }

    save() {
        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify(this.state.toSaveData()));
        } catch {
            // storage unavailable — continue without persistence
        }
    }

    update(deltaSeconds: number) {
        this.autosaveTimer -= deltaSeconds;
        if (this.autosaveTimer <= 0) {
            this.autosaveTimer = AUTOSAVE_INTERVAL;
            this.save();
        }
    }
}
