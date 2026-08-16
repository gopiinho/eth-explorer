import type { GameState, SaveData } from '../core/GameState';

const SAVE_KEY = 'ethereum-town-save-v1';
const AUTOSAVE_INTERVAL = 30;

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
            const data = JSON.parse(raw) as SaveData;
            if (data?.version !== 2) {
                return;
            }
            this.state.applySaveData(data);
        } catch {
            localStorage.removeItem(SAVE_KEY);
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
