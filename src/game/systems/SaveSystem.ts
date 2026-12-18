import type { GameState, SaveDataV4 } from '../core/GameState';

const SAVE_KEY = 'ethereum-town-save-v1';
const AUTOSAVE_INTERVAL = 30;

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function parseSaveData(raw: unknown): SaveDataV4 | null {
    if (!isRecord(raw)) {
        return null;
    }
    if (raw.version !== 4 && raw.version !== 3 && raw.version !== 2) {
        return null;
    }
    if (typeof raw.seed !== 'number' || !Number.isFinite(raw.seed)) {
        return null;
    }
    const spawnX = typeof raw.spawnX === 'number' && Number.isFinite(raw.spawnX) ? raw.spawnX : null;
    const spawnY = typeof raw.spawnY === 'number' && Number.isFinite(raw.spawnY) ? raw.spawnY : null;
    return { version: 4, seed: raw.seed, spawnX, spawnY };
}

export class SaveSystem {
    private state: GameState;
    private autosaveTimer = AUTOSAVE_INTERVAL;

    constructor(state: GameState) {
        this.state = state;
    }

    load() {
        let raw: string | null;
        try {
            raw = localStorage.getItem(SAVE_KEY);
        } catch {
            return;
        }
        if (!raw) {
            return;
        }

        let parsed: unknown;
        try {
            parsed = JSON.parse(raw);
        } catch {
            this.removeStoredSave();
            return;
        }

        const data = parseSaveData(parsed);
        if (!data) {
            this.removeStoredSave();
            return;
        }
        this.state.applySaveData(data);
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

    private removeStoredSave() {
        try {
            localStorage.removeItem(SAVE_KEY);
        } catch {
            // storage unavailable — continue without persistence
        }
    }
}
