import { AUTO, Game as PhaserGameClass, Scale, type Types } from 'phaser';
import { BootScene } from '../scenes/BootScene';
import { InteriorScene } from '../scenes/InteriorScene';
import { PreloadScene } from '../scenes/PreloadScene';
import { UIScene } from '../scenes/UIScene';
import { WorldScene } from '../scenes/WorldScene';
import { EconomySystem } from '../systems/EconomySystem';
import { InteractionSystem } from '../systems/InteractionSystem';
import { ProtocolSystem } from '../systems/ProtocolSystem';
import { SaveSystem } from '../systems/SaveSystem';
import { TimeSystem } from '../systems/TimeSystem';
import { GameState } from './GameState';

export interface GameSystems {
    state: GameState;
    save: SaveSystem;
    time: TimeSystem;
    economy: EconomySystem;
    interaction: InteractionSystem;
    protocol: ProtocolSystem;
}

const WORLD_SEED = 1337;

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
    backgroundColor: '#05010f',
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
    systems = {
        state,
        save,
        time: new TimeSystem(state),
        economy: new EconomySystem(state),
        interaction: new InteractionSystem(),
        protocol: new ProtocolSystem(),
    };
    const game = new PhaserGameClass({ ...config, parent });
    window.addEventListener('pagehide', () => save.save());
    return game;
};

export default StartGame;
