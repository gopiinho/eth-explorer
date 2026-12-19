import type { GameObjects, Scene } from 'phaser';
import type { InteractionSystem } from '../systems/InteractionSystem';
import { PALETTE } from '../visual/palette';
import type { Door, TownBuilding, TownDef } from './TownGenerator';

const LABEL_DEPTH = 3000;

export interface DoorState {
    rect: GameObjects.Rectangle;
    x: number;
    y: number;
    building: TownBuilding;
    door: Door;
}

export interface BuildingManagerOptions {
    onEnter: (building: TownBuilding) => void;
    interaction: InteractionSystem;
}

export function doorPosition(door: Door): { x: number; y: number } {
    switch (door.side) {
        case 'N':
            return { x: door.x, y: door.y - 2 };
        case 'S':
            return { x: door.x, y: door.y + 2 };
        case 'E':
            return { x: door.x + 2, y: door.y };
        case 'W':
            return { x: door.x - 2, y: door.y };
    }
}

export function leavePosition(door: Door, distance: number): { x: number; y: number } {
    switch (door.side) {
        case 'N':
            return { x: door.x, y: door.y - distance };
        case 'S':
            return { x: door.x, y: door.y + distance };
        case 'E':
            return { x: door.x + distance, y: door.y };
        case 'W':
            return { x: door.x - distance, y: door.y };
    }
}

export class BuildingManager {
    readonly solidBodies: GameObjects.Image[] = [];
    readonly doors: DoorState[] = [];

    constructor(scene: Scene, town: TownDef, opts: BuildingManagerOptions) {
        const physics = scene.physics;
        let doorIndex = 0;

        for (const building of town.buildings) {
            const frontDepth = building.y + building.h / 2 + 2;
            const facadeKey = `facade-${building.id}`;
            const body = scene.add.image(building.x, building.y, facadeKey).setDepth(frontDepth);
            physics.add.existing(body, true);
            this.solidBodies.push(body);

            if (building.label !== null) {
                scene.add
                    .text(building.x, building.y - building.h / 2 - 28, building.label, {
                        fontFamily: 'monospace',
                        fontSize: '14px',
                        color: PALETTE.textLabel,
                        backgroundColor: PALETTE.signBg,
                        padding: { left: 8, right: 8, top: 4, bottom: 4 },
                    })
                    .setOrigin(0.5)
                    .setDepth(LABEL_DEPTH);
            }

            if (building.door !== null) {
                const pos = doorPosition(building.door);
                const horizontal = building.door.side === 'E' || building.door.side === 'W';
                const door = scene.add
                    .rectangle(pos.x, pos.y, horizontal ? 40 : 26, horizontal ? 26 : 40, PALETTE.doorMarker)
                    .setStrokeStyle(2, PALETTE.doorMarkerEdge)
                    .setAlpha(0.3)
                    .setDepth(frontDepth + 2);
                scene.tweens.add({ targets: door, alpha: 0.55, duration: 1000, yoyo: true, repeat: -1 });
                this.doors.push({
                    rect: door,
                    x: building.door.x,
                    y: building.door.y,
                    building,
                    door: building.door,
                });
                opts.interaction.register({
                    id: `door-${doorIndex}`,
                    kind: 'door',
                    label: `ENTER ${building.label ?? 'BUILDING'}`,
                    pos: { x: building.door.x, y: building.door.y },
                    onInteract: () => opts.onEnter(building),
                });
                doorIndex += 1;
            }
        }
    }
}
