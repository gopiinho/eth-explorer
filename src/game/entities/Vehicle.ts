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
        this.sprite = scene.add.sprite(spot.x, spot.y, key);
        scene.physics.add.existing(this.sprite, true);
        this.sprite.setDepth(spot.y);
    }
}
