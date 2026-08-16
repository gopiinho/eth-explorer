import { EventBus } from '../core/EventBus';
import type { GameState } from '../core/GameState';

const DAY_SECONDS = 24 * 3600;
const NIGHT_START = 23 * 3600;
const NIGHT_END = 7 * 3600;
const TICK_INTERVAL = 1;

export class TimeSystem {
    private state: GameState;
    private tickAccumulator = 0;

    constructor(state: GameState) {
        this.state = state;
    }

    update(deltaSeconds: number) {
        this.state.secondsOfDay += deltaSeconds * 60;
        if (this.state.secondsOfDay >= DAY_SECONDS) {
            this.state.secondsOfDay -= DAY_SECONDS;
            this.state.day += 1;
        }
        this.tickAccumulator += deltaSeconds;
        if (this.tickAccumulator >= TICK_INTERVAL) {
            this.tickAccumulator -= TICK_INTERVAL;
            EventBus.emit('time-tick', {
                day: this.state.day,
                hours: this.state.hoursOfDay(),
                minutes: this.state.minutesOfDay(),
            });
        }
    }

    isNight(): boolean {
        return this.state.secondsOfDay >= NIGHT_START || this.state.secondsOfDay < NIGHT_END;
    }
}
