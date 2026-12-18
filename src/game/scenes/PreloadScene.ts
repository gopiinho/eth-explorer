import { Scene } from 'phaser';
import { createAnims, generateAllTextures } from '../visual/TextureFactory';

export class PreloadScene extends Scene {
    constructor() {
        super('Preload');
    }

    create() {
        generateAllTextures(this);
        createAnims(this);
        this.scene.start('World');
    }
}
