import { Math as PhaserMath } from 'phaser';
import { EventBus } from '../core/EventBus';

const INTERACT_DISTANCE = 52;
const DIALOGUE_CLOSE_DISTANCE = 100;

export type InteractableKind = 'door' | 'npc';

export interface Interactable {
    id: string;
    kind: InteractableKind;
    label: string;
    pos: { x: number; y: number };
    onInteract: () => void;
}

export class InteractionSystem {
    private targets = new Map<string, Interactable>();
    private current: Interactable | null = null;
    private lastPrompt: string | null | undefined = undefined;
    private dialogueLines: string[] = [];
    private dialogueIndex = 0;
    private dialogueSource: { x: number; y: number } | null = null;

    register(target: Interactable) {
        this.targets.set(target.id, target);
    }

    unregister(id: string) {
        this.targets.delete(id);
        if (this.current?.id === id) {
            this.current = null;
        }
    }

    clear() {
        this.targets.clear();
        this.current = null;
        this.lastPrompt = undefined;
        this.dialogueLines = [];
        this.dialogueIndex = 0;
        this.dialogueSource = null;
        EventBus.emit('interaction-prompt', null);
        EventBus.emit('dialogue-hide');
    }

    isDialogueOpen(): boolean {
        return this.dialogueLines.length > 0;
    }

    update(playerX: number, playerY: number, interactPressed: boolean) {
        if (this.isDialogueOpen()) {
            if (this.dialogueSource) {
                const distance = PhaserMath.Distance.Between(
                    playerX,
                    playerY,
                    this.dialogueSource.x,
                    this.dialogueSource.y,
                );
                if (distance > DIALOGUE_CLOSE_DISTANCE) {
                    this.hideDialogue();
                    return;
                }
            }
            if (interactPressed) {
                this.advanceDialogue();
            }
            return;
        }

        let nearest: Interactable | null = null;
        let nearestDistance = INTERACT_DISTANCE;
        for (const target of this.targets.values()) {
            const distance = PhaserMath.Distance.Between(playerX, playerY, target.pos.x, target.pos.y);
            if (distance < nearestDistance) {
                nearest = target;
                nearestDistance = distance;
            }
        }

        this.current = nearest;
        const prompt = nearest ? `[E] ${nearest.label}` : null;
        if (prompt !== this.lastPrompt) {
            this.lastPrompt = prompt;
            EventBus.emit('interaction-prompt', prompt);
        }

        if (interactPressed && this.current) {
            this.current.onInteract();
        }
    }

    showDialogue(lines: string[], source: { x: number; y: number }) {
        this.dialogueLines = lines;
        this.dialogueIndex = 0;
        this.dialogueSource = source;
        this.lastPrompt = undefined;
        EventBus.emit('interaction-prompt', null);
        EventBus.emit('dialogue-show', { lines });
    }

    advanceDialogue() {
        if (this.dialogueIndex < this.dialogueLines.length - 1) {
            this.dialogueIndex += 1;
            EventBus.emit('dialogue-advance', {
                line: this.dialogueLines[this.dialogueIndex],
                index: this.dialogueIndex,
                total: this.dialogueLines.length,
            });
        } else {
            this.hideDialogue();
        }
    }

    hideDialogue() {
        this.dialogueLines = [];
        this.dialogueIndex = 0;
        this.dialogueSource = null;
        this.lastPrompt = undefined;
        EventBus.emit('dialogue-hide');
    }
}
