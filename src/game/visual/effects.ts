import type { GameObjects, Scene } from 'phaser';

export function flicker(scene: Scene, target: GameObjects.GameObject, minAlpha = 0.55, maxAlpha = 1) {
    scene.tweens.add({
        targets: target,
        alpha: { from: minAlpha, to: maxAlpha },
        duration: 90 + Math.random() * 150,
        yoyo: true,
        repeat: -1,
        repeatDelay: 320 + Math.random() * 550,
    });
}
