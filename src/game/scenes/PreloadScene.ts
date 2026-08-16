import { Scene } from 'phaser';

export class PreloadScene extends Scene {
    constructor() {
        super('Preload');
    }

    create() {
        this.scene.start('World');
    }
}
