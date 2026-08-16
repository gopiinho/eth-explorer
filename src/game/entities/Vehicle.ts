import type { GameObjects, Scene } from 'phaser';

export interface VehicleSpot {
    x: number;
    y: number;
    w: number;
    h: number;
}

const PARKED_COLORS = [0x334155, 0x475569, 0x1e3a5f];

export class Vehicle {
    readonly sprite: GameObjects.Rectangle;

    constructor(scene: Scene, spot: VehicleSpot) {
        const color = PARKED_COLORS[Math.floor(Math.random() * PARKED_COLORS.length)];
        this.sprite = scene.add
            .rectangle(spot.x, spot.y, spot.w, spot.h, color)
            .setStrokeStyle(2, 0x0f172a)
            .setDepth(0);
        scene.physics.add.existing(this.sprite, true);
    }
}
