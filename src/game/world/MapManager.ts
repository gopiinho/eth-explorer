import type { GameObjects, Scene } from 'phaser';
import type { TownDef } from './TownGenerator';

export class MapManager {
    readonly walls: GameObjects.Rectangle[] = [];

    constructor(scene: Scene, town: TownDef) {
        for (const wall of town.walls) {
            const rect = scene.add.rectangle(wall.x, wall.y, wall.w, wall.h, 0x000000, 0).setDepth(-4);
            scene.physics.add.existing(rect, true);
            this.walls.push(rect);
        }
    }
}
