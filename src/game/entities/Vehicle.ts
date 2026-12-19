import type { Scene } from 'phaser';
import { TEX } from '../visual/TextureFactory';

export interface VehicleSpot {
    x: number;
    y: number;
    w: number;
    h: number;
}

const VEHICLE_KEYS = [TEX.vehicleA, TEX.vehicleB, TEX.vehicleC];

export class Vehicle {
    readonly sprite: Phaser.GameObjects.Sprite;

    constructor(scene: Scene, spot: VehicleSpot) {
        const key = VEHICLE_KEYS[Math.floor(Math.random() * VEHICLE_KEYS.length)];
        const vertical = spot.h > spot.w;
        this.sprite = scene.add.sprite(spot.x, spot.y, key);
        if (vertical) {
            this.sprite.setAngle(90);
        }
        this.sprite.setDepth(spot.y);
        scene.physics.add.existing(this.sprite, true);
        const body = this.sprite.body as Phaser.Physics.Arcade.StaticBody;
        body.position.set(spot.x - spot.w / 2, spot.y - spot.h / 2);
        body.setSize(spot.w, spot.h, false);
    }
}
