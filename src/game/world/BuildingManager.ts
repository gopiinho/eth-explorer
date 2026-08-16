import type { GameObjects, Scene } from 'phaser';
import { getSystems } from '../core/Game';
import type { Door, TownBuilding, TownDef } from './TownGenerator';

const COLORS = {
    door: 0x1e1e2b,
    label: '#f1f5f9',
};

const OUTLINE = 0x2f3a4d;

export interface DoorState {
    rect: GameObjects.Rectangle;
    x: number;
    y: number;
    building: TownBuilding;
    door: Door;
}

export interface BuildingManagerOptions {
    onEnter: (building: TownBuilding) => void;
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
    readonly solidBodies: GameObjects.Rectangle[] = [];
    readonly doors: DoorState[] = [];

    constructor(scene: Scene, town: TownDef, opts: BuildingManagerOptions) {
        const physics = scene.physics;
        let doorIndex = 0;

        for (const building of town.buildings) {
            const rect = scene.add
                .rectangle(building.x, building.y, building.w, building.h, building.color)
                .setStrokeStyle(2, OUTLINE)
                .setDepth(0);
            physics.add.existing(rect, true);
            this.solidBodies.push(rect);

            if (building.roof !== null) {
                scene.add
                    .rectangle(building.x, building.y, building.w - 12, building.h - 12, building.roof)
                    .setDepth(1);
            }

            if (building.label !== null) {
                scene.add
                    .text(building.x, building.y, building.label, {
                        fontFamily: 'monospace',
                        fontSize: '16px',
                        color: COLORS.label,
                    })
                    .setOrigin(0.5)
                    .setDepth(10);
            }

            if (building.door !== null) {
                const pos = doorPosition(building.door);
                const horizontal = building.door.side === 'E' || building.door.side === 'W';
                const door = scene.add
                    .rectangle(pos.x, pos.y, horizontal ? 40 : 26, horizontal ? 26 : 40, COLORS.door)
                    .setDepth(5);
                scene.tweens.add({ targets: door, alpha: 0.45, duration: 600, yoyo: true, repeat: -1 });
                this.doors.push({
                    rect: door,
                    x: building.door.x,
                    y: building.door.y,
                    building,
                    door: building.door,
                });
                getSystems().interaction.register({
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
