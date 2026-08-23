import type { Scene } from 'phaser';
import { TEX } from '../visual/TextureFactory';

const PLAYER_SPEED = 280;

export interface PlayerInput {
    dx: number;
    dy: number;
}

export class Player {
    readonly sprite: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
    readonly pos = { x: 0, y: 0 };
    private body: Phaser.Physics.Arcade.Body;

    constructor(scene: Scene, x: number, y: number) {
        this.sprite = scene.physics.add.sprite(x, y, TEX.player);
        this.body = this.sprite.body;
        this.body.setCollideWorldBounds(true);
        this.pos.x = x;
        this.pos.y = y;
        this.sprite.play('player-idle');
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

        const moving = dx !== 0 || dy !== 0;
        if (moving) {
            if (this.sprite.anims.currentAnim?.key !== 'player-walk') {
                this.sprite.play('player-walk', true);
            }
            if (dx !== 0) {
                this.sprite.setFlipX(dx < 0);
            }
        } else if (this.sprite.anims.currentAnim?.key !== 'player-idle') {
            this.sprite.play('player-idle', true);
        }

        this.sprite.setDepth(this.sprite.y);
        this.pos.x = this.sprite.x;
        this.pos.y = this.sprite.y;
    }

    destroy() {
        this.sprite.destroy();
    }
}
