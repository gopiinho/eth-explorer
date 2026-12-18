'use client';

import { forwardRef, useEffect, useLayoutEffect, useRef } from 'react';
import { EventBus } from './game/core/EventBus';
import StartGame from './game/core/Game';

export interface IRefPhaserGame {
    game: Phaser.Game | null;
    scene: Phaser.Scene | null;
}

interface IProps {
    currentActiveScene?: (scene_instance: Phaser.Scene) => void;
}

function assignRef(
    ref: React.ForwardedRef<IRefPhaserGame>,
    value: { game: Phaser.Game | null; scene: Phaser.Scene | null } | null,
) {
    if (typeof ref === 'function') {
        ref(value);
    } else if (ref) {
        ref.current = value;
    }
}

export const PhaserGame = forwardRef<IRefPhaserGame, IProps>(function PhaserGame({ currentActiveScene }, ref) {
    const game = useRef<Phaser.Game | null>(null);

    useLayoutEffect(() => {
        if (game.current === null) {
            const instance = StartGame('game-container');
            game.current = instance;
            assignRef(ref, { game: instance, scene: null });
        }

        return () => {
            const instance = game.current;
            game.current = null;
            if (instance) {
                instance.destroy(true);
            }
            assignRef(ref, null);
        };
    }, [ref]);

    useEffect(() => {
        const handleSceneReady = (scene_instance: Phaser.Scene) => {
            if (currentActiveScene && typeof currentActiveScene === 'function') {
                currentActiveScene(scene_instance);
            }
            assignRef(ref, game.current ? { game: game.current, scene: scene_instance } : null);
        };
        EventBus.on('current-scene-ready', handleSceneReady);
        return () => {
            EventBus.off('current-scene-ready', handleSceneReady);
        };
    }, [currentActiveScene, ref]);

    return <div id="game-container" className="h-full w-full"></div>;
});

export default PhaserGame;
