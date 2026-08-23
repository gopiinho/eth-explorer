import { Scene } from 'phaser';
import { EventBus } from '../core/EventBus';
import { createAnims, generateAllTextures } from '../visual/TextureFactory';

export class PreloadScene extends Scene {
    constructor() {
        super('Preload');
    }

    create() {
        generateAllTextures(this);
        createAnims(this);
        EventBus.emit('textures-ready');
        this.scene.start('World');
    }
}
