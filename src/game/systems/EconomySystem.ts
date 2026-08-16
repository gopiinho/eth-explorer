import { EventBus } from '../core/EventBus';
import type { GameState } from '../core/GameState';

export class EconomySystem {
    private state: GameState;

    constructor(state: GameState) {
        this.state = state;
    }

    balance(): number {
        return this.state.tokens;
    }

    earn(amount: number) {
        this.state.tokens += amount;
        this.notify();
    }

    spend(amount: number): boolean {
        if (this.state.tokens < amount) {
            return false;
        }
        this.state.tokens -= amount;
        this.notify();
        return true;
    }

    private notify() {
        EventBus.emit('economy-change', { tokens: this.state.tokens });
    }
}
