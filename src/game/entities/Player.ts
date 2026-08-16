import type { GameObjects, Scene } from 'phaser';

const PLAYER_SPEED = 280;
const PLAYER_SIZE = 36;

const COLORS = {
    body: 0x3b82f6,
    outline: 0x1e3a8a,
};

export interface PlayerInput {
    dx: number;
    dy: number;
}

export class Player {
    readonly sprite: GameObjects.Rectangle;
    readonly pos = { x: 0, y: 0 };
    private body: Phaser.Physics.Arcade.Body;

    constructor(scene: Scene, x: number, y: number) {
        this.sprite = scene.add
            .rectangle(x, y, PLAYER_SIZE, PLAYER_SIZE, COLORS.body)
            .setStrokeStyle(2, COLORS.outline)
            .setDepth(20);
        scene.physics.add.existing(this.sprite);
        this.body = this.sprite.body as Phaser.Physics.Arcade.Body;
        this.body.setCollideWorldBounds(true);
        this.pos.x = x;
        this.pos.y = y;
    }

    get x(): number {
        return this.sprite.x;
    }

    get y(): number {
        return this.sprite.y;
    }

    update(input: PlayerInput) {
        let dx = input.dx;
        let dy = input.dy;
        if (dx !== 0 && dy !== 0) {
            dx *= Math.SQRT1_2;
            dy *= Math.SQRT1_2;
        }
        this.body.setVelocity(dx * PLAYER_SPEED, dy * PLAYER_SPEED);

        const speed = Math.hypot(dx, dy);
        const stretch = 1 + speed * 0.18;
        this.sprite.scaleX = stretch;
        this.sprite.scaleY = 2 - stretch;

        this.pos.x = this.sprite.x;
        this.pos.y = this.sprite.y;
    }

    destroy() {
        this.sprite.destroy();
    }
}
