// ───────────────────────────────────────────────────────────
//  ExperimentEvents  –  Chaos Event System
//  Fires random events every N seconds that modify gameplay
// ───────────────────────────────────────────────────────────

import * as THREE from 'three';

const EVENTS = [
  {
    id: 'gravity_flip',
    label: '🌀 Gravity Inversion',
    description: 'All cars reverse controls for 5 seconds!',
    duration: 5,
    color: '#7c3aed',
  },
  {
    id: 'speed_surge',
    label: '⚡ Speed Surge',
    description: 'Track speed limit removed — everything goes faster!',
    duration: 6,
    color: '#0891b2',
  },
  {
    id: 'oil_storm',
    label: '🛢️ Oil Storm',
    description: 'All surfaces become slippery!',
    duration: 7,
    color: '#1e293b',
  },
  {
    id: 'ghost_traffic',
    label: '👻 Ghost Traffic',
    description: 'Phantom cars materialise on the track!',
    duration: 8,
    color: '#475569',
  },
  {
    id: 'nitro_rain',
    label: '🔥 Nitro Rain',
    description: 'Free nitro boost for everyone!',
    duration: 5,
    color: '#d97706',
  },
  {
    id: 'freeze_frame',
    label: '🧊 Freeze Frame',
    description: 'All AI cars are frozen!',
    duration: 4,
    color: '#0284c7',
  },
];

export class ExperimentEvents {
  /**
   * @param {(event: object) => void} onEvent callback when a new event fires
   */
  constructor(onEvent) {
    this.onEvent = onEvent;
    this.activeEvent = null;
    this.timer = 0;
    this.nextEventIn = 12 + Math.random() * 8; // first event after 12–20s
  }

  /** @param {number} dt */
  update(dt) {
    if (this.activeEvent) {
      this.activeEvent.remaining -= dt;
      if (this.activeEvent.remaining <= 0) {
        this._dispatchEnd(this.activeEvent);
        this.activeEvent = null;
        this.nextEventIn = 10 + Math.random() * 10;
      }
      return;
    }

    this.nextEventIn -= dt;
    if (this.nextEventIn <= 0) {
      this._fireRandom();
    }
  }

  _fireRandom() {
    const def = EVENTS[Math.floor(Math.random() * EVENTS.length)];
    const event = { ...def, remaining: def.duration };
    this.activeEvent = event;
    this.onEvent({ type: 'start', event });
    window.dispatchEvent(new CustomEvent('experiment:event', {
      detail: { type: 'start', event },
    }));
  }

  _dispatchEnd(event) {
    this.onEvent({ type: 'end', event });
    window.dispatchEvent(new CustomEvent('experiment:event', {
      detail: { type: 'end', event },
    }));
  }

  isActive(id) {
    return this.activeEvent?.id === id;
  }

  get activeEventProgress() {
    if (!this.activeEvent) return 0;
    return 1 - this.activeEvent.remaining / this.activeEvent.duration;
  }
}
