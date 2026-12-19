import { type GameObjects, Input, Scene } from 'phaser';
import { EventBus } from '../core/EventBus';
import { getSystems } from '../core/Game';
import { STREET_LINES } from '../data/npcs';
import { NPC } from '../entities/NPC';
import { Player, type PlayerInput } from '../entities/Player';
import { Vehicle } from '../entities/Vehicle';
import { TEX } from '../visual/TextureFactory';
import { BuildingManager, leavePosition } from '../world/BuildingManager';
import { DistrictManager } from '../world/DistrictManager';
import { MapManager } from '../world/MapManager';
import { TileRenderer } from '../world/TileRenderer';
import type { TownBuilding } from '../world/TownGenerator';

const NPC_TEXTURES = [TEX.npcA, TEX.npcB, TEX.npcC];

export class WorldScene extends Scene {
    private district!: DistrictManager;
    private map!: MapManager;
    private buildings!: BuildingManager;
    private player!: Player;
    private npcs: NPC[] = [];
    private vehicles: Vehicle[] = [];
    private solids: GameObjects.GameObject[] = [];
    private keys: Record<string, Input.Keyboard.Key> | null = null;
    private currentDistrict = '';

    constructor() {
        super('World');
    }

    create() {
        const systems = getSystems();
        this.npcs = [];
        this.vehicles = [];
        this.solids = [];
        this.district = new DistrictManager(systems.state.seed);
        const town = this.district.town;

        new TileRenderer(this, town);
        this.map = new MapManager(this, town);
        this.buildings = new BuildingManager(this, town, {
            onEnter: (building) => this.enterBuilding(building),
            interaction: systems.interaction,
        });
        this.solids.push(...this.map.walls, ...this.buildings.solidBodies);

        for (const spot of town.vehicleSpots) {
            const vehicle = new Vehicle(this, spot);
            this.vehicles.push(vehicle);
            this.solids.push(vehicle.sprite);
        }

        const npcSolids = this.npcs.map((npc) => npc.sprite);
        for (const spawn of town.npcSpawns) {
            const npc = new NPC(this, spawn.x, spawn.y, {
                lines: STREET_LINES[this.npcs.length % STREET_LINES.length],
                texture: NPC_TEXTURES[this.npcs.length % NPC_TEXTURES.length],
                worldWidth: town.worldWidth,
                worldHeight: town.worldHeight,
            });
            this.npcs.push(npc);
            npcSolids.push(npc.sprite);
        }

        for (let i = 0; i < this.npcs.length; i++) {
            const npc = this.npcs[i];
            systems.interaction.register({
                id: `npc-${i}`,
                kind: 'npc',
                label: 'TALK',
                pos: npc.pos,
                onInteract: () => systems.interaction.showDialogue(npc.lines, npc.pos),
            });
        }

        const spawnX = systems.state.spawnX ?? town.playerSpawn.x;
        const spawnY = systems.state.spawnY ?? town.playerSpawn.y;
        this.player = new Player(this, spawnX, spawnY);
        systems.state.spawnX = this.player.x;
        systems.state.spawnY = this.player.y;

        const physics = this.physics;
        physics.world.setBounds(0, 0, town.worldWidth, town.worldHeight);
        physics.add.collider(this.player.sprite, this.solids);
        physics.add.collider(this.player.sprite, npcSolids);
        physics.add.collider(npcSolids, npcSolids);
        physics.add.collider(npcSolids, this.solids);

        const camera = this.cameras.main;
        camera.setBounds(0, 0, town.worldWidth, town.worldHeight);
        camera.setZoom(1.5);
        camera.roundPixels = true;
        camera.startFollow(this.player.sprite, true, 0.12, 0.12);
        camera.setDeadzone(140, 100);

        const keyboard = this.input.keyboard;
        this.keys = keyboard
            ? (keyboard.addKeys('W,A,S,D,UP,LEFT,DOWN,RIGHT,E,SPACE') as Record<string, Input.Keyboard.Key>)
            : null;

        this.events.once('shutdown', this.onSceneShutdown, this);
        this.events.once('destroy', this.onSceneShutdown, this);

        this.currentDistrict = '';
        EventBus.emit('district-changed', {
            district: this.district.labelFor(this.district.getDistrictOf(this.player.x, this.player.y)),
        });

        EventBus.emit('current-scene-ready', this);
    }

    update(_time: number, _delta: number) {
        const systems = getSystems();
        const input = this.readInput(systems.state.inputLocked);
        this.player.update(input);
        for (const npc of this.npcs) {
            npc.update();
        }
        systems.interaction.update(this.player.x, this.player.y, input.interact);
        this.updateDistrict();
    }

    private onSceneShutdown() {
        this.events.off('shutdown', this.onSceneShutdown, this);
        this.events.off('destroy', this.onSceneShutdown, this);
        getSystems().interaction.clear();
    }

    private readInput(locked: boolean): PlayerInput & { interact: boolean } {
        if (locked) {
            return { dx: 0, dy: 0, interact: false };
        }
        const keys = this.keys;
        if (!keys) {
            return { dx: 0, dy: 0, interact: false };
        }
        let dx = 0;
        let dy = 0;
        if (keys.A.isDown || keys.LEFT.isDown) dx -= 1;
        if (keys.D.isDown || keys.RIGHT.isDown) dx += 1;
        if (keys.W.isDown || keys.UP.isDown) dy -= 1;
        if (keys.S.isDown || keys.DOWN.isDown) dy += 1;
        const interact = Input.Keyboard.JustDown(keys.E) || Input.Keyboard.JustDown(keys.SPACE);
        return { dx, dy, interact };
    }

    private updateDistrict() {
        const district = this.district.getDistrictOf(this.player.x, this.player.y);
        if (district !== this.currentDistrict) {
            this.currentDistrict = district;
            EventBus.emit('district-changed', { district: this.district.labelFor(district) });
        }
    }

    private enterBuilding(building: TownBuilding) {
        if (!building.door) {
            return;
        }
        const systems = getSystems();
        const pos = leavePosition(building.door, 70);
        systems.state.spawnX = pos.x;
        systems.state.spawnY = pos.y;
        this.scene.start('Interior', {
            buildingId: building.interiorId ?? 'unknown',
            buildingName: building.label ?? 'BUILDING',
        });
    }
}
