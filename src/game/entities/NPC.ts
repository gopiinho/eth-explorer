import { Math as PhaserMath, type Scene } from 'phaser';
import { TEX } from '../visual/TextureFactory';

const BASE_SPEED = 70;

export interface NpcOptions {
    lines: string[];
    texture?: string;
    isStatic?: boolean;
    wanderRadius?: number;
    worldWidth: number;
    worldHeight: number;
}

export class NPC {
    readonly sprite: Phaser.GameObjects.Sprite;
    readonly pos = { x: 0, y: 0 };
    readonly lines: string[];
    private body: Phaser.Physics.Arcade.Body;
    private texture: string;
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
        this.texture = opts.texture ?? TEX.npcA;
        this.isStatic = opts.isStatic ?? false;
        this.wanderRadius = opts.wanderRadius ?? 220;
        this.worldWidth = opts.worldWidth;
        this.worldHeight = opts.worldHeight;
        this.homeX = x;
        this.homeY = y;
        this.targetX = x;
        this.targetY = y;

        this.sprite = scene.add.sprite(x, y, this.texture);
        scene.physics.add.existing(this.sprite, this.isStatic);
        this.body = this.sprite.body as Phaser.Physics.Arcade.Body;
        this.sprite.setDepth(y);
        this.pos.x = x;
        this.pos.y = y;
        this.sprite.play(`${this.texture}-idle`);
    }

    update() {
        this.pos.x = this.sprite.x;
        this.pos.y = this.sprite.y;
        this.sprite.setDepth(this.sprite.y);

        if (this.isStatic) {
            this.playIdle();
            return;
        }

        const now = this.sceneTime();
        if (now < this.waitUntil) {
            this.body.setVelocity(0, 0);
            this.playIdle();
            return;
        }

        const distance = PhaserMath.Distance.Between(this.sprite.x, this.sprite.y, this.targetX, this.targetY);
        if (distance < 10) {
            this.waitUntil = now + PhaserMath.Between(900, 2400);
            const angle = Math.random() * Math.PI * 2;
            const radius = PhaserMath.Between(60, this.wanderRadius);
            this.targetX = PhaserMath.Clamp(this.homeX + Math.cos(angle) * radius, 100, this.worldWidth - 100);
            this.targetY = PhaserMath.Clamp(this.homeY + Math.sin(angle) * radius, 100, this.worldHeight - 100);
            this.playIdle();
            return;
        }

        const angle = PhaserMath.Angle.Between(this.sprite.x, this.sprite.y, this.targetX, this.targetY);
        const speed = BASE_SPEED;
        const vx = Math.cos(angle) * speed;
        this.body.setVelocity(vx, Math.sin(angle) * speed);
        if (vx !== 0) {
            this.sprite.setFlipX(vx < 0);
        }
        this.playWalk();
    }

    private sceneTime(): number {
        return this.sprite.scene.time.now;
    }

    private playWalk() {
        if (this.sprite.anims.currentAnim?.key !== `${this.texture}-walk`) {
            this.sprite.play(`${this.texture}-walk`, true);
        }
    }

    private playIdle() {
        if (this.sprite.anims.currentAnim?.key !== `${this.texture}-idle`) {
            this.sprite.play(`${this.texture}-idle`, true);
        }
    }

    destroy() {
        this.sprite.destroy();
    }
}
