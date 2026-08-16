import type { GameObjects, Scene } from 'phaser';
import type { TownDef } from './TownGenerator';

const COLORS = {
    ground: 0x14141e,
    road: 0x232330,
    plaza: 0x1d1d2b,
    wall: 0x3f3f46,
    park: 0x1f3d2b,
    tree: 0x14532d,
    fountainBase: 0x1e293b,
    fountainWater: 0x38bdf8,
    label: '#cbd5e1',
};

export class MapManager {
    readonly walls: GameObjects.Rectangle[] = [];

    constructor(scene: Scene, town: TownDef) {
        scene.add
            .rectangle(town.worldWidth / 2, town.worldHeight / 2, town.worldWidth, town.worldHeight, COLORS.ground)
            .setDepth(-10);

        scene.add.rectangle(town.plaza.x, town.plaza.y, town.plaza.w, town.plaza.h, COLORS.plaza).setDepth(-6);
        scene.add
            .rectangle(
                town.fountainBase.x,
                town.fountainBase.y,
                town.fountainBase.w,
                town.fountainBase.h,
                COLORS.fountainBase,
            )
            .setDepth(0);
        scene.add
            .rectangle(
                town.fountainWater.x,
                town.fountainWater.y,
                town.fountainWater.w,
                town.fountainWater.h,
                COLORS.fountainWater,
            )
            .setDepth(1);
        scene.add
            .text(town.plaza.x, town.plaza.y - town.plaza.h / 2 + 60, 'CENTRAL PLAZA', {
                fontFamily: 'monospace',
                fontSize: '14px',
                color: COLORS.label,
            })
            .setOrigin(0.5)
            .setDepth(5);

        for (const road of town.roads) {
            scene.add.rectangle(road.x, road.y, road.w, road.h, COLORS.road).setDepth(-5);
        }

        for (const wall of town.walls) {
            this.walls.push(this.makeWall(scene, wall.x, wall.y, wall.w, wall.h));
        }

        for (const park of town.parks) {
            scene.add.rectangle(park.rect.x, park.rect.y, park.rect.w, park.rect.h, COLORS.park).setDepth(0);
            for (const tree of park.trees) {
                scene.add.rectangle(tree.x, tree.y, tree.s, tree.s, COLORS.tree).setDepth(1);
            }
        }
    }

    private makeWall(scene: Scene, x: number, y: number, w: number, h: number): GameObjects.Rectangle {
        const rect = scene.add.rectangle(x, y, w, h, COLORS.wall).setDepth(0);
        scene.physics.add.existing(rect, true);
        return rect;
    }
}
