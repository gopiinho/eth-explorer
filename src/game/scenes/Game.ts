import { Scene } from 'phaser';
import { EventBus } from '../EventBus';

export class Game extends Scene {
    constructor() {
        super('Game');
    }

    create() {
        this.add.rectangle(512, 384, 1024, 768, 0x05010f);

        this.add
            .text(512, 340, 'ETHEREUM TOWN', {
                fontFamily: 'monospace',
                fontSize: 48,
                color: '#00fff9',
                stroke: '#ff2ec4',
                strokeThickness: 4,
                align: 'center',
            })
            .setOrigin(0.5)
            .setDepth(100);

        this.add
            .text(512, 420, 'district under construction', {
                fontFamily: 'monospace',
                fontSize: 20,
                color: '#ff2ec4',
                align: 'center',
            })
            .setOrigin(0.5)
            .setDepth(100);

        this.add
            .text(512, 700, 'connect your wallet to join the grid', {
                fontFamily: 'monospace',
                fontSize: 14,
                color: '#7dd3fc',
                align: 'center',
            })
            .setOrigin(0.5)
            .setDepth(100);

        EventBus.emit('current-scene-ready', this);
    }
}
