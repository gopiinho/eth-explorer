import { AUTO, Game as PhaserGameClass, Scale, type Types } from 'phaser';
import { BootScene } from '../scenes/BootScene';
import { InteriorScene } from '../scenes/InteriorScene';
import { PreloadScene } from '../scenes/PreloadScene';
import { UIScene } from '../scenes/UIScene';
import { WorldScene } from '../scenes/WorldScene';
import { InteractionSystem } from '../systems/InteractionSystem';
import { ProtocolSystem } from '../systems/ProtocolSystem';
import { SaveSystem } from '../systems/SaveSystem';
import { WORLD_SEED } from '../world/constants';
import { GameState } from './GameState';

export interface GameSystems {
    state: GameState;
    save: SaveSystem;
    interaction: InteractionSystem;
    protocol: ProtocolSystem;
}

let systems: GameSystems | null = null;

export function getSystems(): GameSystems {
    if (!systems) {
        throw new Error('game systems not initialised');
    }
    return systems;
}

const config: Types.Core.GameConfig = {
    type: AUTO,
    parent: 'game-container',
    backgroundColor: '#8ec5e8',
    pixelArt: true,
    scale: {
        mode: Scale.RESIZE,
        autoCenter: Scale.CENTER_BOTH,
        width: '100%',
        height: '100%',
    },
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { x: 0, y: 0 },
        },
    },
    scene: [BootScene, PreloadScene, WorldScene, InteriorScene, UIScene],
};

const StartGame = (parent: string) => {
    const state = new GameState(WORLD_SEED);
    const save = new SaveSystem(state);
    save.load();
    state.seed = WORLD_SEED;
    const gameSystems: GameSystems = {
        state,
        save,
        interaction: new InteractionSystem(),
        protocol: new ProtocolSystem(state),
    };
    systems = gameSystems;

    const onPageHide = () => save.save();
    window.addEventListener('pagehide', onPageHide);

    const dispose = () => {
        window.removeEventListener('pagehide', onPageHide);
        gameSystems.protocol.destroy();
        gameSystems.interaction.clear();
        if (systems === gameSystems) {
            systems = null;
        }
    };

    let game: InstanceType<typeof PhaserGameClass>;
    try {
        game = new PhaserGameClass({ ...config, parent });
    } catch (error) {
        dispose();
        throw error;
    }
    game.events.once('destroy', dispose);
    return game;
};

export default StartGame;
