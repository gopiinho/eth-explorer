import { type GameObjects, Scene, Scenes } from 'phaser';
import { EventBus } from '../core/EventBus';
import { getSystems } from '../core/Game';

const FONT = 'monospace';

export class UIScene extends Scene {
    private prompt!: GameObjects.Text;
    private dialogueBox!: GameObjects.Rectangle;
    private dialogueText!: GameObjects.Text;
    private clockText!: GameObjects.Text;
    private districtText!: GameObjects.Text;
    private noticeText!: GameObjects.Text;
    private noticeUntil = 0;

    constructor() {
        super('UI');
    }

    create() {
        this.clockText = this.add
            .text(16, 56, '', { fontFamily: FONT, fontSize: '14px', color: '#e2e8f0' })
            .setScrollFactor(0)
            .setDepth(50);
        this.districtText = this.add
            .text(16, 76, '', { fontFamily: FONT, fontSize: '12px', color: '#94a3b8' })
            .setScrollFactor(0)
            .setDepth(50);

        this.noticeText = this.add
            .text(0, 44, '', { fontFamily: FONT, fontSize: '13px', color: '#f0abfc', align: 'center' })
            .setOrigin(0.5)
            .setScrollFactor(0)
            .setDepth(60)
            .setVisible(false);

        this.prompt = this.add
            .text(0, 0, '', { fontFamily: FONT, fontSize: '15px', color: '#94a3b8' })
            .setOrigin(0.5)
            .setScrollFactor(0)
            .setDepth(100)
            .setVisible(false);

        this.dialogueBox = this.add
            .rectangle(0, 0, 0, 0, 0x000000, 0.85)
            .setOrigin(0.5)
            .setScrollFactor(0)
            .setDepth(1000)
            .setVisible(false);
        this.dialogueText = this.add
            .text(0, 0, '', {
                fontFamily: FONT,
                fontSize: '16px',
                color: '#e2e8f0',
                align: 'center',
                wordWrap: { width: 680 },
            })
            .setOrigin(0.5)
            .setScrollFactor(0)
            .setDepth(1001)
            .setVisible(false);

        EventBus.on('interaction-prompt', this.onPrompt, this);
        EventBus.on('dialogue-show', this.onDialogueShow, this);
        EventBus.on('dialogue-advance', this.onDialogueAdvance, this);
        EventBus.on('dialogue-hide', this.onDialogueHide, this);
        EventBus.on('time-tick', this.onTimeTick, this);
        EventBus.on('district-changed', this.onDistrictChanged, this);
        EventBus.on('world-notice', this.onWorldNotice, this);
        EventBus.on('tx-confirmed', this.onTxConfirmed, this);
        EventBus.on('tx-failed', this.onTxFailed, this);

        const cleanup = () => {
            EventBus.off('interaction-prompt', this.onPrompt, this);
            EventBus.off('dialogue-show', this.onDialogueShow, this);
            EventBus.off('dialogue-advance', this.onDialogueAdvance, this);
            EventBus.off('dialogue-hide', this.onDialogueHide, this);
            EventBus.off('time-tick', this.onTimeTick, this);
            EventBus.off('district-changed', this.onDistrictChanged, this);
            EventBus.off('world-notice', this.onWorldNotice, this);
            EventBus.off('tx-confirmed', this.onTxConfirmed, this);
            EventBus.off('tx-failed', this.onTxFailed, this);
        };
        this.events.once(Scenes.Events.SHUTDOWN, cleanup);
        this.events.once(Scenes.Events.DESTROY, cleanup);
    }

    update(_time: number, delta: number) {
        const systems = getSystems();
        const deltaSeconds = Math.min(delta / 1000, 0.05);
        systems.time.update(deltaSeconds);
        systems.save.update(deltaSeconds);
        systems.protocol.update(delta);

        const width = this.scale.width;
        const height = this.scale.height;
        this.prompt.setPosition(width / 2, height - 36);
        this.noticeText.setPosition(width / 2, 44);

        if (this.noticeText.visible && this.time.now >= this.noticeUntil) {
            this.noticeText.setVisible(false);
        }

        if (this.dialogueBox.visible) {
            const x = width / 2;
            const y = height - 134;
            this.dialogueBox.setPosition(x, y);
            this.dialogueText.setPosition(x, y);
        }
    }

    private onPrompt(prompt: string | null) {
        if (prompt === null) {
            this.prompt.setVisible(false);
            return;
        }
        if (this.prompt.text !== prompt) {
            this.prompt.setText(prompt);
        }
        this.prompt.setVisible(true);
    }

    private onDialogueShow({ lines }: { lines: string[] }) {
        this.dialogueText.setText(lines[0]);
        this.dialogueBox.setVisible(true);
        this.dialogueText.setVisible(true);
    }

    private onDialogueAdvance({ line, index, total }: { line: string; index: number; total: number }) {
        this.dialogueText.setText(index < total - 1 ? `${line} …` : line);
    }

    private onDialogueHide() {
        this.dialogueBox.setVisible(false);
        this.dialogueText.setVisible(false);
    }

    private onTimeTick({ day, hours, minutes }: { day: number; hours: number; minutes: number }) {
        const hh = String(hours).padStart(2, '0');
        const mm = String(minutes).padStart(2, '0');
        this.clockText.setText(`DAY ${day} · ${hh}:${mm}`);
    }

    private onDistrictChanged({ district }: { district: string }) {
        this.districtText.setText(`DISTRICT: ${district}`);
    }

    private onWorldNotice(text: string) {
        this.noticeText.setText(text).setVisible(true);
        this.noticeUntil = this.time.now + 4500;
    }

    private onTxConfirmed({ label }: { label: string }) {
        this.onWorldNotice(`TRANSACTION CONFIRMED · ${label.toUpperCase()}`);
    }

    private onTxFailed() {
        this.onWorldNotice('TRANSACTION FAILED');
    }
}
