import { EventBus } from '../core/EventBus';
import type { GameState } from '../core/GameState';

const MORNING = 7 * 3600;
const EVENING = 21 * 3600;
const TICK_INTERVAL = 1;

export class TimeSystem {
    private state: GameState;
    private tickAccumulator = 0;

    constructor(state: GameState) {
        this.state = state;
    }

    update(deltaSeconds: number) {
        this.state.secondsOfDay += deltaSeconds * 60;
        if (this.state.secondsOfDay >= EVENING) {
            this.state.secondsOfDay = MORNING;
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
}
