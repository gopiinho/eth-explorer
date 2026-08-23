import { Actions, Input, Scene } from 'phaser';
import { EventBus } from '../core/EventBus';
import { getSystems } from '../core/Game';
import type { AaveRate, LidoRate } from '../core/web3';
import { INTERIOR_NPCS } from '../data/npcs';
import { NPC } from '../entities/NPC';
import { Player, type PlayerInput } from '../entities/Player';
import { PALETTE } from '../visual/palette';
import { TEX } from '../visual/TextureFactory';

const ROOM_WIDTH = 760;
const ROOM_HEIGHT = 520;
const WALL_SIZE = 20;

const STAFF_TEXTURES: Record<string, string> = {
    bank: TEX.npcB,
    exchange: TEX.npcA,
};

interface InteriorData {
    buildingId: string;
    buildingName: string;
}

interface FurnitureDef {
    x: number;
    y: number;
    w: number;
    h: number;
}

const FURNITURE: Record<string, { defs: FurnitureDef[]; sign: string }> = {
    bank: {
        defs: [
            { x: ROOM_WIDTH / 2, y: 380, w: 260, h: 30 },
            { x: ROOM_WIDTH / 2 - 130, y: 300, w: 70, h: 70 },
            { x: ROOM_WIDTH / 2 + 130, y: 300, w: 70, h: 70 },
        ],
        sign: 'VAULT OF INTEREST',
    },
    exchange: {
        defs: [
            { x: ROOM_WIDTH / 2, y: 380, w: 280, h: 30 },
            { x: ROOM_WIDTH / 2 - 140, y: 300, w: 80, h: 80 },
            { x: ROOM_WIDTH / 2 + 140, y: 300, w: 80, h: 80 },
        ],
        sign: 'STAKING VAULT: ACTIVE',
    },
    home: {
        defs: [
            { x: ROOM_WIDTH / 2 - 150, y: 360, w: 90, h: 180 },
            { x: ROOM_WIDTH / 2 + 150, y: 360, w: 90, h: 180 },
        ],
        sign: 'YOUR SPACE. NOTHING IN IT YET.',
    },
    market: {
        defs: [
            { x: ROOM_WIDTH / 2 - 170, y: 380, w: 150, h: 30 },
            { x: ROOM_WIDTH / 2 + 170, y: 380, w: 150, h: 30 },
        ],
        sign: 'STALLS: EMPTY',
    },
};

export class InteriorScene extends Scene {
    private buildingId = '';
    private buildingName = '';
    private player!: Player;
    private npc: NPC | null = null;
    private keys!: Record<string, Input.Keyboard.Key>;
    private solids: Phaser.GameObjects.GameObject[] = [];

    constructor() {
        super('Interior');
    }

    init(data: InteriorData) {
        this.buildingId = data.buildingId;
        this.buildingName = data.buildingName;
    }

    create() {
        const systems = getSystems();
        const physics = this.physics;
        this.solids = [];
        this.npc = null;
        physics.world.setBounds(0, 0, ROOM_WIDTH, ROOM_HEIGHT);

        this.add.tileSprite(ROOM_WIDTH / 2, ROOM_HEIGHT / 2, ROOM_WIDTH, ROOM_HEIGHT, TEX.floor).setDepth(-10);
        this.add
            .text(ROOM_WIDTH / 2, 60, this.buildingName, {
                fontFamily: 'monospace',
                fontSize: '22px',
                color: PALETTE.textBright,
            })
            .setOrigin(0.5)
            .setDepth(3000);

        const gap = 80;
        this.solids.push(
            this.makeWall(ROOM_WIDTH / 2, WALL_SIZE / 2, ROOM_WIDTH, WALL_SIZE),
            this.makeWall(WALL_SIZE / 2, ROOM_HEIGHT / 2, WALL_SIZE, ROOM_HEIGHT),
            this.makeWall(ROOM_WIDTH - WALL_SIZE / 2, ROOM_HEIGHT / 2, WALL_SIZE, ROOM_HEIGHT),
            this.makeWall((ROOM_WIDTH - gap) / 4, ROOM_HEIGHT - WALL_SIZE / 2, (ROOM_WIDTH - gap) / 2, WALL_SIZE),
            this.makeWall(
                ROOM_WIDTH - (ROOM_WIDTH - gap) / 4,
                ROOM_HEIGHT - WALL_SIZE / 2,
                (ROOM_WIDTH - gap) / 2,
                WALL_SIZE,
            ),
        );

        const exitDoor = this.add
            .rectangle(ROOM_WIDTH / 2, ROOM_HEIGHT - WALL_SIZE / 2, 56, WALL_SIZE + 6, PALETTE.door)
            .setStrokeStyle(2, PALETTE.doorEdge)
            .setDepth(5);
        this.tweens.add({ targets: exitDoor, alpha: 0.35, duration: 350, yoyo: true, repeat: -1 });

        const furniture = FURNITURE[this.buildingId] ?? { defs: [], sign: 'COMING SOON' };
        for (const def of furniture.defs) {
            this.makeFurniture(def.x, def.y, def.w, def.h);
        }
        this.add
            .text(ROOM_WIDTH / 2, 220, furniture.sign, {
                fontFamily: 'monospace',
                fontSize: '14px',
                color: PALETTE.textDim,
            })
            .setOrigin(0.5)
            .setDepth(5);

        const staff = INTERIOR_NPCS[this.buildingId];
        if (staff) {
            this.npc = new NPC(this, ROOM_WIDTH / 2, 260, {
                lines: staff.lines,
                texture: STAFF_TEXTURES[this.buildingId] ?? TEX.npcC,
                isStatic: true,
                worldWidth: ROOM_WIDTH,
                worldHeight: ROOM_HEIGHT,
            });
            this.add
                .text(ROOM_WIDTH / 2, 300, 'STAFF', {
                    fontFamily: 'monospace',
                    fontSize: '12px',
                    color: PALETTE.textDim,
                })
                .setOrigin(0.5)
                .setDepth(16);
            const npc = this.npc;
            systems.interaction.register({
                id: 'interior-staff',
                kind: 'npc',
                label: 'TALK',
                pos: npc.pos,
                onInteract: () => {
                    systems.interaction.showDialogue(npc.lines, npc.pos);
                    this.fireStaffProtocolRead();
                },
            });
        }

        const exitPos = { x: ROOM_WIDTH / 2, y: ROOM_HEIGHT - WALL_SIZE / 2 - 6 };
        systems.interaction.register({
            id: 'interior-exit',
            kind: 'door',
            label: 'LEAVE',
            pos: exitPos,
            onInteract: () => this.scene.start('World'),
        });

        this.player = new Player(this, ROOM_WIDTH / 2, ROOM_HEIGHT - 110);

        physics.add.collider(this.player.sprite, this.solids);
        if (this.npc) {
            physics.add.collider(this.player.sprite, this.npc.sprite);
        }

        const camera = this.cameras.main;
        camera.setBounds(0, 0, ROOM_WIDTH, ROOM_HEIGHT);
        camera.setZoom(2);
        camera.roundPixels = true;
        camera.startFollow(this.player.sprite, true, 0.12, 0.12);
        Actions.AddEffectBloom(camera, {
            threshold: 0.55,
            blurRadius: 3,
            blurSteps: 3,
            blurQuality: 0,
            blendAmount: 0.55,
        });
        camera.filters.external.addVignette(0.5, 0.5, 0.85, 0.45);

        const keyboard = this.input.keyboard;
        this.keys = keyboard
            ? (keyboard.addKeys('W,A,S,D,UP,LEFT,DOWN,RIGHT,E,SPACE') as Record<string, Input.Keyboard.Key>)
            : {};

        this.events.once('shutdown', this.onSceneShutdown, this);

        EventBus.emit('current-scene-ready', this);
        EventBus.emit('current-scene-ready', this);
    }

    update(_time: number, _delta: number) {
        const systems = getSystems();
        const input = this.readInput();
        this.player.update(input);
        if (this.npc) {
            this.npc.update();
        }
        systems.interaction.update(this.player.x, this.player.y, input.interact);
    }

    private onSceneShutdown() {
        getSystems().interaction.clear();
    }

    private fireStaffProtocolRead() {
        const systems = getSystems();
        if (this.buildingId === 'bank') {
            systems.protocol.request<AaveRate>('aave:read-rate', {}, { kind: 'read' }).then(
                (rate) => EventBus.emit('world-notice', `AAVE RATE · SUPPLY ${rate.supplyApy.toFixed(2)}%`),
                () => EventBus.emit('world-notice', 'AAVE RATE UNAVAILABLE'),
            );
        } else if (this.buildingId === 'exchange') {
            systems.protocol.request<LidoRate>('lido:read-rate', {}, { kind: 'read' }).then(
                (rate) => EventBus.emit('world-notice', `LIDO RATE · 1 stETH = ${rate.ethPerStEth.toFixed(4)} ETH`),
                () => EventBus.emit('world-notice', 'LIDO RATE UNAVAILABLE'),
            );
        }
    }

    private readInput(): PlayerInput & { interact: boolean } {
        const keys = this.keys;
        let dx = 0;
        let dy = 0;
        if (keys.A.isDown || keys.LEFT.isDown) dx -= 1;
        if (keys.D.isDown || keys.RIGHT.isDown) dx += 1;
        if (keys.W.isDown || keys.UP.isDown) dy -= 1;
        if (keys.S.isDown || keys.DOWN.isDown) dy += 1;
        const interact = Input.Keyboard.JustDown(this.keys.E) || Input.Keyboard.JustDown(this.keys.SPACE);
        return { dx, dy, interact };
    }

    private makeWall(x: number, y: number, w: number, h: number): Phaser.GameObjects.TileSprite {
        const tile = this.add.tileSprite(x, y, w, h, TEX.interiorWall).setDepth(0);
        this.physics.add.existing(tile, true);
        return tile;
    }

    private makeFurniture(x: number, y: number, w: number, h: number) {
        const tile = this.add.tileSprite(x, y, w, h, TEX.furniture).setDepth(y + 8);
        this.physics.add.existing(tile, true);
        this.solids.push(tile);
    }
}
