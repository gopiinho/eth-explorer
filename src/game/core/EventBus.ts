import { Events } from 'phaser';

// Used to emit events between components, HTML, Phaser scenes and game systems
export const EventBus = new Events.EventEmitter();
