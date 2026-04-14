// ─────────────────────────────────────────────────────────
//  Power-ups system (Blitz mode + occasional Classic)
// ─────────────────────────────────────────────────────────

const POWERUP_TYPES = [
  { id: 'speed',   emoji: '🚀', label: 'SPEED BOOST',   color: '#fbbf24', desc: 'Double speed for 5s',         duration: 5  },
  { id: 'shield',  emoji: '🛡️', label: 'CHAOS SHIELD',  color: '#60a5fa', desc: 'Immune to chaos for 8s',      duration: 8  },
  { id: 'double',  emoji: '💎', label: 'DOUBLE POINTS', color: '#a78bfa', desc: 'Next experiment = 2pts',       duration: 0  },
  { id: 'magnet',  emoji: '🧲', label: 'PART MAGNET',   color: '#2dd4bf', desc: 'Auto-pulls parts toward you', duration: 6  },
  { id: 'warp',    emoji: '🌀', label: 'WARP',          color: '#f97316', desc: 'Teleport to a trigger!',      duration: 0  },
  { id: 'weapon',  emoji: '🩴', label: 'CHAPPAL HIT',   color: '#ef4444', desc: 'Hit others to eliminate!',    duration: 8  },
];

const SPAWN_INTERVAL_BLITZ  = 10;  // seconds
const SPAWN_INTERVAL_CLASSIC = 35;

export class PowerUpSystem {
  /**
   * @param {string} mode 'classic' | 'blitz'
   */
  constructor(zones, mode = 'classic') {
    this.zones  = zones;
    this.mode   = mode;
    this.items  = [];   // { id, type, x, y, collected, pulse }
    this._nextId = 0;
    this._timer  = 5;   // first spawn at 5s
    this._interval = mode === 'blitz' ? SPAWN_INTERVAL_BLITZ : SPAWN_INTERVAL_CLASSIC;
    this._t = 0;
  }

  // ── Update ──────────────────────────────────────────────

  update(dt, entities, onCollect, spawnParticles) {
    this._t += dt;

    // Spawn timer
    this._timer -= dt;
    if (this._timer <= 0) {
      this._spawnRandom();
      this._timer = this._interval * (0.8 + Math.random() * 0.4);
    }

    // Animate pulses
    for (const item of this.items) {
      item.pulse = (item.pulse + dt * 3) % (Math.PI * 2);
    }

    // Check entity collision
    for (const e of entities) {
      for (const item of this.items) {
        if (item.collected) continue;
        const d = Math.hypot(e.x - item.x, e.y - item.y);
        if (d < 22 + e.radius) {
          item.collected = true;
          this._applyEffect(item.type, e, spawnParticles, item);
          onCollect(e, item.type);
        }
      }
    }

    // Remove old collected
    this.items = this.items.filter(i => !i.collected);
  }

  _spawnRandom() {
    const type = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
    // Pick a position somewhere in the world (avoid zone corners)
    const x = 80 + Math.random() * 1540;
    const y = 80 + Math.random() * 960;
    this.items.push({
      id: this._nextId++,
      type,
      x, y,
      collected: false,
      pulse: Math.random() * Math.PI * 2,
      spawnTime: this._t,
    });
  }

  _applyEffect(type, entity, spawnParticles, item) {
    spawnParticles(item.x, item.y, type.color, 16);

    switch (type.id) {
      case 'speed':
        entity.speedMult = 2;
        if (entity.isHuman) {
          setTimeout(() => { entity.speedMult = 1; }, type.duration * 1000);
        } else {
          entity.speedMult = 1.6;
          setTimeout(() => { entity.speedMult = 1; }, type.duration * 1000);
        }
        break;
      case 'shield':
        entity.applyImmunity?.(type.duration) || (entity.immuneToChaos = true);
        setTimeout(() => { entity.immuneToChaos = false; }, type.duration * 1000);
        break;
      case 'double':
        if (entity.isHuman) {
          entity.nextDoubleScore = true;
        }
        break;
      case 'magnet':
        entity.magnetTimer = (entity.magnetTimer || 0) + type.duration;
        break;
      case 'warp':
        // Teleport to a random trigger position
        const triggers = this._triggerPositions;
        if (triggers && triggers.length) {
          const dest = triggers[Math.floor(Math.random() * triggers.length)];
          entity.x = dest.x + (Math.random() - 0.5) * 40;
          entity.y = dest.y + (Math.random() - 0.5) * 40;
        }
        break;
      case 'weapon':
        entity.weaponActive = true;
        entity.weaponTimer = type.duration;
        break;
    }
  }

  setTriggerPositions(triggers) {
    this._triggerPositions = triggers;
  }

  // ── Draw ────────────────────────────────────────────────

  draw(ctx) {
    for (const item of this.items) {
      if (item.collected) continue;
      const pulse = 0.5 + 0.5 * Math.sin(item.pulse);
      const r = 18 * (0.88 + pulse * 0.2);

      // Outer glow
      ctx.beginPath();
      ctx.arc(item.x, item.y, r * 2.4, 0, Math.PI * 2);
      const grd = ctx.createRadialGradient(item.x, item.y, 0, item.x, item.y, r * 2.4);
      grd.addColorStop(0, item.type.color + '55');
      grd.addColorStop(1, item.type.color + '00');
      ctx.fillStyle = grd;
      ctx.fill();

      // Spinning border ring
      ctx.beginPath();
      ctx.arc(item.x, item.y, r + 5, 0, Math.PI * 2);
      ctx.strokeStyle = item.type.color;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.lineDashOffset = -item.pulse * 8;
      ctx.stroke();
      ctx.setLineDash([]);

      // Body
      ctx.beginPath();
      ctx.arc(item.x, item.y, r, 0, Math.PI * 2);
      ctx.fillStyle = item.type.color + 'cc';
      ctx.fill();

      // Emoji
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${14 + pulse * 2}px serif`;
      ctx.fillText(item.type.emoji, item.x, item.y - 2);

      // Label
      ctx.font = '7px Inter, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(item.type.label, item.x, item.y + r + 10);
    }
  }
}
