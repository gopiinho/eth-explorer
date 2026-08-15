import { Scene } from 'phaser';
import { EventBus } from '../EventBus';

export class Game extends Scene {
    constructor() {
        super('Game');
    }

    create() {
        const { width, height } = this.scale;

        this.add
            .text(width / 2, height * 0.42, 'ETHEREUM TOWN', {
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
            .text(width / 2, height * 0.55, 'district under construction', {
                fontFamily: 'monospace',
                fontSize: 20,
                color: '#ff2ec4',
                align: 'center',
            })
            .setOrigin(0.5)
            .setDepth(100);

        this.add
            .text(width / 2, height * 0.92, 'connect your wallet to join the grid', {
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
