import type { Scene } from 'phaser';
import { PALETTE } from '../visual/palette';
import { TEX } from '../visual/TextureFactory';
import type { TownDef } from './TownGenerator';

const GROUND_CELLS_X = 6;
const GROUND_CELLS_Y = 6;
const SIDEWALK_WIDTH = 24;
const PLAZA_EDGE = 8;
const FONT = 'monospace';

const GROUND_KEYS = [TEX.groundA, TEX.groundB, TEX.groundC] as const;

export class TileRenderer {
    constructor(scene: Scene, town: TownDef) {
        this.renderGround(scene, town);
        this.renderParks(scene, town);
        this.renderPlaza(scene, town);
        this.renderRoads(scene, town);
        this.renderWalls(scene, town);
        this.renderFountain(scene, town);
    }

    private renderGround(scene: Scene, town: TownDef) {
        const cellW = Math.ceil(town.worldWidth / GROUND_CELLS_X);
        const cellH = Math.ceil(town.worldHeight / GROUND_CELLS_Y);
        for (let cy = 0; cy < GROUND_CELLS_Y; cy++) {
            for (let cx = 0; cx < GROUND_CELLS_X; cx++) {
                const key = GROUND_KEYS[(cx * 7 + cy * 13) % GROUND_KEYS.length];
                scene.add.tileSprite(cx * cellW + cellW / 2, cy * cellH + cellH / 2, cellW, cellH, key).setDepth(-10);
            }
        }
    }

    private renderParks(scene: Scene, town: TownDef) {
        for (const park of town.parks) {
            scene.add.tileSprite(park.rect.x, park.rect.y, park.rect.w, park.rect.h, TEX.park).setDepth(-6);
            for (const tree of park.trees) {
                scene.add.image(tree.x, tree.y, TEX.tree).setOrigin(0.5, 1).setDepth(tree.y);
            }
        }
    }

    private renderPlaza(scene: Scene, town: TownDef) {
        const plaza = town.plaza;
        scene.add.tileSprite(plaza.x, plaza.y, plaza.w, plaza.h, TEX.plaza).setDepth(-6);
        const strips: Array<[number, number, number, number]> = [
            [plaza.x, plaza.y - plaza.h / 2 + PLAZA_EDGE / 2, plaza.w, PLAZA_EDGE],
            [plaza.x, plaza.y + plaza.h / 2 - PLAZA_EDGE / 2, plaza.w, PLAZA_EDGE],
            [plaza.x - plaza.w / 2 + PLAZA_EDGE / 2, plaza.y, PLAZA_EDGE, plaza.h],
            [plaza.x + plaza.w / 2 - PLAZA_EDGE / 2, plaza.y, PLAZA_EDGE, plaza.h],
        ];
        for (const [x, y, w, h] of strips) {
            scene.add.rectangle(x, y, w, h, PALETTE.plazaEdge).setDepth(-5.9);
        }
        scene.add
            .text(plaza.x, plaza.y - plaza.h / 2 + 70, 'CENTRAL PLAZA', {
                fontFamily: FONT,
                fontSize: '14px',
                color: PALETTE.textDim,
                backgroundColor: PALETTE.signBg,
                padding: { left: 10, right: 10, top: 4, bottom: 4 },
            })
            .setOrigin(0.5)
            .setDepth(3000);
    }

    private renderRoads(scene: Scene, town: TownDef) {
        for (const road of town.roads) {
            const horizontal = road.w >= road.h;
            const key = horizontal ? TEX.roadH : TEX.roadV;
            scene.add.tileSprite(road.x, road.y, road.w, road.h, key).setDepth(-5);
            if (horizontal) {
                scene.add
                    .tileSprite(
                        road.x,
                        road.y - road.h / 2 - SIDEWALK_WIDTH / 2,
                        road.w + SIDEWALK_WIDTH,
                        SIDEWALK_WIDTH,
                        TEX.sidewalk,
                    )
                    .setDepth(-4.9);
                scene.add
                    .tileSprite(
                        road.x,
                        road.y + road.h / 2 + SIDEWALK_WIDTH / 2,
                        road.w + SIDEWALK_WIDTH,
                        SIDEWALK_WIDTH,
                        TEX.sidewalk,
                    )
                    .setDepth(-4.9);
            } else {
                scene.add
                    .tileSprite(
                        road.x - road.w / 2 - SIDEWALK_WIDTH / 2,
                        road.y,
                        SIDEWALK_WIDTH,
                        road.h + SIDEWALK_WIDTH,
                        TEX.sidewalk,
                    )
                    .setDepth(-4.9);
                scene.add
                    .tileSprite(
                        road.x + road.w / 2 + SIDEWALK_WIDTH / 2,
                        road.y,
                        SIDEWALK_WIDTH,
                        road.h + SIDEWALK_WIDTH,
                        TEX.sidewalk,
                    )
                    .setDepth(-4.9);
            }
        }
    }

    private renderWalls(scene: Scene, town: TownDef) {
        for (const wall of town.walls) {
            scene.add.tileSprite(wall.x, wall.y, wall.w, wall.h, TEX.wall).setDepth(-4);
        }
    }

    private renderFountain(scene: Scene, town: TownDef) {
        scene.add.image(town.fountainBase.x, town.fountainBase.y, TEX.fountainBase).setDepth(town.fountainBase.y - 30);
        scene.add
            .sprite(town.fountainWater.x, town.fountainWater.y, TEX.fountainWater)
            .setDepth(town.fountainBase.y - 10)
            .play('fountain-water');
    }
}
