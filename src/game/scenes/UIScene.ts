import { type GameObjects, Scene } from 'phaser';
import { EventBus } from '../core/EventBus';
import { getSystems } from '../core/Game';
import type { WeatherType } from '../core/GameState';

const FONT = 'monospace';

const OVERLAY_COLORS: Record<WeatherType, number> = {
    clear: 0x0f172a,
    rain: 0x1e3a8a,
    fog: 0x9ca3af,
};

const OVERLAY_ALPHA: Record<WeatherType, number> = {
    clear: 0,
    rain: 0.14,
    fog: 0.22,
};

const WEATHER_LABEL: Record<WeatherType, string> = {
    clear: 'CLEAR',
    rain: 'RAIN',
    fog: 'FOG',
};

export class UIScene extends Scene {
    private overlay!: GameObjects.Rectangle;
    private prompt!: GameObjects.Text;
    private dialogueBox!: GameObjects.Rectangle;
    private dialogueText!: GameObjects.Text;
    private clockText!: GameObjects.Text;
    private districtText!: GameObjects.Text;
    private economyText!: GameObjects.Text;
    private weatherText!: GameObjects.Text;

    constructor() {
        super('UI');
    }

    create() {
        this.overlay = this.add
            .rectangle(0, 0, 0, 0, OVERLAY_COLORS.clear, 0)
            .setOrigin(0.5)
            .setScrollFactor(0)
            .setDepth(0);

        this.clockText = this.add
            .text(16, 56, '', { fontFamily: FONT, fontSize: '14px', color: '#e2e8f0' })
            .setScrollFactor(0)
            .setDepth(50);
        this.weatherText = this.add
            .text(16, 76, '', { fontFamily: FONT, fontSize: '12px', color: '#94a3b8' })
            .setScrollFactor(0)
            .setDepth(50);
        this.districtText = this.add
            .text(16, 96, '', { fontFamily: FONT, fontSize: '12px', color: '#94a3b8' })
            .setScrollFactor(0)
            .setDepth(50);

        this.economyText = this.add
            .text(0, 56, '', { fontFamily: FONT, fontSize: '14px', color: '#eab308' })
            .setOrigin(1, 0)
            .setScrollFactor(0)
            .setDepth(50);

        this.prompt = this.add
            .text(0, 0, '', { fontFamily: FONT, fontSize: '15px', color: '#94a3b8' })
            .setOrigin(0.5)
            .setScrollFactor(0)
            .setDepth(100)
            .setVisible(false);

        this.dialogueBox = this.add
            .rectangle(0, 0, 0, 0, 0x000000, 0.85)
            .setOrigin(0.5)
            .setScrollFactor(0)
            .setDepth(1000)
            .setVisible(false);
        this.dialogueText = this.add
            .text(0, 0, '', {
                fontFamily: FONT,
                fontSize: '16px',
                color: '#e2e8f0',
                align: 'center',
                wordWrap: { width: 680 },
            })
            .setOrigin(0.5)
            .setScrollFactor(0)
            .setDepth(1001)
            .setVisible(false);

        EventBus.on('interaction-prompt', this.onPrompt, this);
        EventBus.on('dialogue-show', this.onDialogueShow, this);
        EventBus.on('dialogue-advance', this.onDialogueAdvance, this);
        EventBus.on('dialogue-hide', this.onDialogueHide, this);
        EventBus.on('time-tick', this.onTimeTick, this);
        EventBus.on('weather-change', this.onWeatherChange, this);
        EventBus.on('lightning', this.onLightning, this);
        EventBus.on('economy-change', this.onEconomyChange, this);
        EventBus.on('district-changed', this.onDistrictChanged, this);

        const systems = getSystems();
        this.applyWeather(systems.state.weather);
        this.onEconomyChange({ tokens: systems.economy.balance() });
    }

    update(_time: number, delta: number) {
        const systems = getSystems();
        const deltaSeconds = Math.min(delta / 1000, 0.05);
        systems.time.update(deltaSeconds);
        systems.weather.update(deltaSeconds);
        systems.save.update(deltaSeconds);

        const width = this.scale.width;
        const height = this.scale.height;
        this.overlay.setSize(width, height);
        this.overlay.setPosition(width / 2, height / 2);
        this.economyText.setX(width - 16);
        this.prompt.setPosition(width / 2, height - 36);

        if (this.dialogueBox.visible) {
            const x = width / 2;
            const y = height - 134;
            this.dialogueBox.setPosition(x, y);
            this.dialogueText.setPosition(x, y);
        }
    }

    private onPrompt(prompt: string | null) {
        if (prompt === null) {
            this.prompt.setVisible(false);
            return;
        }
        if (this.prompt.text !== prompt) {
            this.prompt.setText(prompt);
        }
        this.prompt.setVisible(true);
    }

    private onDialogueShow({ lines }: { lines: string[] }) {
        this.dialogueText.setText(lines[0]);
        this.dialogueBox.setVisible(true);
        this.dialogueText.setVisible(true);
    }

    private onDialogueAdvance({ line, index, total }: { line: string; index: number; total: number }) {
        this.dialogueText.setText(index < total - 1 ? `${line} …` : line);
    }

    private onDialogueHide() {
        this.dialogueBox.setVisible(false);
        this.dialogueText.setVisible(false);
    }

    private onTimeTick({ day, hours, minutes }: { day: number; hours: number; minutes: number }) {
        const hh = String(hours).padStart(2, '0');
        const mm = String(minutes).padStart(2, '0');
        this.clockText.setText(`DAY ${day} · ${hh}:${mm}`);
    }

    private onWeatherChange({ weather }: { weather: WeatherType }) {
        this.applyWeather(weather);
    }

    private applyWeather(weather: WeatherType) {
        this.overlay.setFillStyle(OVERLAY_COLORS[weather], OVERLAY_ALPHA[weather]);
        this.weatherText.setText(`SKY: ${WEATHER_LABEL[weather]}`);
    }

    private onLightning() {
        this.tweens.add({
            targets: this.overlay,
            alpha: 0.6,
            duration: 60,
            yoyo: true,
            repeat: 1,
            onComplete: () => {
                const systems = getSystems();
                this.overlay.setAlpha(OVERLAY_ALPHA[systems.state.weather]);
            },
        });
    }

    private onEconomyChange({ tokens }: { tokens: number }) {
        this.economyText.setText(`${tokens.toFixed(4)} ETH`);
    }

    private onDistrictChanged({ district }: { district: string }) {
        this.districtText.setText(`DISTRICT: ${district}`);
    }
}
