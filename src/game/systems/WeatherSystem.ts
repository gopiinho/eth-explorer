import { EventBus } from '../core/EventBus';
import type { GameState, WeatherType } from '../core/GameState';

const MIN_TRANSITION_DELAY = 90;
const MAX_TRANSITION_DELAY = 240;
const MIN_LIGHTNING_DELAY = 4;
const MAX_LIGHTNING_DELAY = 12;

export class WeatherSystem {
    private state: GameState;
    private transitionTimer = 60;
    private lightningTimer = 6;

    constructor(state: GameState) {
        this.state = state;
    }

    update(deltaSeconds: number) {
        this.transitionTimer -= deltaSeconds;
        if (this.transitionTimer <= 0) {
            this.transitionTimer = MIN_TRANSITION_DELAY + Math.random() * (MAX_TRANSITION_DELAY - MIN_TRANSITION_DELAY);
            this.rollWeather();
        }
        if (this.state.weather === 'rain') {
            this.lightningTimer -= deltaSeconds;
            if (this.lightningTimer <= 0) {
                this.lightningTimer = MIN_LIGHTNING_DELAY + Math.random() * (MAX_LIGHTNING_DELAY - MIN_LIGHTNING_DELAY);
                EventBus.emit('lightning');
            }
        }
    }

    isRaining(): boolean {
        return this.state.weather === 'rain';
    }

    private rollWeather() {
        const roll = Math.random();
        const next: WeatherType = roll < 0.55 ? 'clear' : roll < 0.8 ? 'rain' : 'fog';
        if (next === this.state.weather) {
            return;
        }
        this.state.weather = next;
        EventBus.emit('weather-change', { weather: next });
    }
}
