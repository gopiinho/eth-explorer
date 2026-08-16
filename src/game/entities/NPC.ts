import { type GameObjects, Math as PhaserMath, type Scene } from 'phaser';
import type { WeatherType } from '../core/GameState';

const NPC_SIZE = 28;
const BASE_SPEED = 70;
const RAIN_SPEED_MULTIPLIER = 0.7;
const NIGHT_START = 23 * 3600;
const NIGHT_END = 7 * 3600;

const COLORS = {
    body: 0xef4444,
    outline: 0x7f1d1d,
};

export interface NpcOptions {
    lines: string[];
    isStatic?: boolean;
    wanderRadius?: number;
    worldWidth: number;
    worldHeight: number;
}

export class NPC {
    readonly sprite: GameObjects.Rectangle;
    readonly pos = { x: 0, y: 0 };
    readonly lines: string[];
    private body: Phaser.Physics.Arcade.Body;
    private isStatic: boolean;
    private wanderRadius: number;
    private worldWidth: number;
    private worldHeight: number;
    private homeX: number;
    private homeY: number;
    private targetX: number;
    private targetY: number;
    private waitUntil = 0;

    constructor(scene: Scene, x: number, y: number, opts: NpcOptions) {
        this.lines = opts.lines;
        this.isStatic = opts.isStatic ?? false;
        this.wanderRadius = opts.wanderRadius ?? 220;
        this.worldWidth = opts.worldWidth;
        this.worldHeight = opts.worldHeight;
        this.homeX = x;
        this.homeY = y;
        this.targetX = x;
        this.targetY = y;

        this.sprite = scene.add
            .rectangle(x, y, NPC_SIZE, NPC_SIZE, COLORS.body)
            .setStrokeStyle(2, COLORS.outline)
            .setDepth(15);
        scene.physics.add.existing(this.sprite, this.isStatic);
        this.body = this.sprite.body as Phaser.Physics.Arcade.Body;
        this.pos.x = x;
        this.pos.y = y;
    }

    update(secondsOfDay: number, weather: WeatherType) {
        this.pos.x = this.sprite.x;
        this.pos.y = this.sprite.y;

        if (this.isStatic) {
            return;
        }

        const isNight = secondsOfDay >= NIGHT_START || secondsOfDay < NIGHT_END;
        if (isNight) {
            this.body.setVelocity(0, 0);
            return;
        }

        const now = this.sceneTime();
        if (now < this.waitUntil) {
            this.body.setVelocity(0, 0);
            return;
        }

        const distance = PhaserMath.Distance.Between(this.sprite.x, this.sprite.y, this.targetX, this.targetY);
        if (distance < 10) {
            this.waitUntil = now + PhaserMath.Between(900, 2400);
            const angle = Math.random() * Math.PI * 2;
            const radius = PhaserMath.Between(60, this.wanderRadius);
            this.targetX = PhaserMath.Clamp(this.homeX + Math.cos(angle) * radius, 100, this.worldWidth - 100);
            this.targetY = PhaserMath.Clamp(this.homeY + Math.sin(angle) * radius, 100, this.worldHeight - 100);
            return;
        }

        const angle = PhaserMath.Angle.Between(this.sprite.x, this.sprite.y, this.targetX, this.targetY);
        const speed = BASE_SPEED * (weather === 'rain' ? RAIN_SPEED_MULTIPLIER : 1);
        this.body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    }

    private sceneTime(): number {
        return this.sprite.scene.time.now;
    }

    destroy() {
        this.sprite.destroy();
    }
}
