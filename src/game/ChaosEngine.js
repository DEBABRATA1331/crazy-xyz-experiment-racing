// ─────────────────────────────────────────────────────────
//  ChaosEngine.js  –  with Classic vs Blitz timing
// ─────────────────────────────────────────────────────────
import { CHAOS_EVENTS } from '../data/chaosEvents.js';
import { ZONES }        from '../data/zones.js';

// Blitz mode fires events much more frequently
const INTERVALS = {
  classic: { min: 14, max: 24 },
  blitz:   { min: 8,  max: 14 },
};

export class ChaosEngine {
  /**
   * @param {Function} onEvent  (event, 'start'|'end')
   * @param {'classic'|'blitz'} mode
   */
  constructor(onEvent, mode = 'classic') {
    this.onEvent = onEvent;
    this.mode    = mode;
    this.active  = null;
    this.timer   = 0;
    this.nextIn  = mode === 'blitz' ? 5 : 8;

    this.flashAlpha  = 0;
    this.bannerTimer = 0;

    // Rogue vehicle
    this.vehicleX      = -200;
    this.vehicleY      = 750;
    this.vehicleActive = false;
    this._vDx = 0;
    this._vDy = 0;
  }

  // ── Update ──────────────────────────────────────────────

  update(dt, entities, experimentSys, spawnParticles) {
    if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2);
    if (this.bannerTimer > 0) this.bannerTimer -= dt;

    // Rogue vehicle movement
    if (this.vehicleActive) {
      this.vehicleX += this._vDx * dt;
      this.vehicleY += this._vDy * dt;
      for (const e of entities) {
        if (Math.hypot(e.x - this.vehicleX, e.y - this.vehicleY) < 35) {
          const nx = (e.x - this.vehicleX) / 35 || 1;
          const ny = (e.y - this.vehicleY) / 35 || 0;
          e.applyKnockback(nx, ny, 300);
        }
      }
      if (this.vehicleX > 1750 || this.vehicleX < -120) this.vehicleActive = false;
    }

    if (this.active) {
      this._applyOngoing(dt, entities, experimentSys);
      this.timer -= dt;
      if (this.timer <= 0) this._endEvent(entities, experimentSys);
      return;
    }

    this.nextIn -= dt;
    if (this.nextIn <= 0) this._fireRandom(entities, experimentSys, spawnParticles);
  }

  _fireRandom(entities, expSys, spawnParticles) {
    const def = CHAOS_EVENTS[Math.floor(Math.random() * CHAOS_EVENTS.length)];
    this._startEvent(def, entities, expSys, spawnParticles);
  }

  forceEvent(entities, expSys, spawnParticles) {
    if (this.active) return; // don't stack
    const def = CHAOS_EVENTS[Math.floor(Math.random() * CHAOS_EVENTS.length)];
    this._startEvent(def, entities, expSys, spawnParticles);
  }

  _startEvent(def, entities, expSys, spawnParticles) {
    this.active      = def;
    this.timer       = def.duration;
    this.flashAlpha  = 0.5;
    this.bannerTimer = Math.min(def.duration, 3.5);

    this.onEvent(def, 'start');
    window.dispatchEvent(new CustomEvent('chaos:start', { detail: def }));

    switch (def.effect) {
      case 'knockback': {
        const outdoor = ZONES.find(z => z.id === 'outdoor');
        const cx = outdoor.x + outdoor.w / 2;
        const cy = outdoor.y + outdoor.h / 2;
        for (const e of entities) {
          if (e.y >= outdoor.y) {
            const dx = e.x - cx, dy = e.y - cy;
            const dist = Math.hypot(dx, dy) || 1;
            e.applyKnockback(dx / dist, dy / dist, 420);
          }
        }
        spawnParticles(cx, cy, '#f97316', 35);
        break;
      }
      case 'magnet_parts': {
        const randTrigger = expSys.triggers[Math.floor(Math.random() * expSys.triggers.length)];
        expSys.pullPartsToward(randTrigger.x, randTrigger.y, 0.82);
        break;
      }
      case 'slow_all':
        for (const e of entities) e.applySlow(def.duration);
        break;
      case 'vehicle':
        this.vehicleActive = true;
        this.vehicleX = -60;
        this.vehicleY = 700 + Math.random() * 300;
        this._vDx = 620 + Math.random() * 200;
        this._vDy = (Math.random() - 0.5) * 90;
        break;
      case 'double_score':
        expSys.doubleScore = true;
        break;
    }
  }

  _applyOngoing(dt, entities) {
    if (!this.active) return;
    if (this.active.effect === 'zone_slow') {
      const workshop = ZONES.find(z => z.id === 'workshop');
      for (const e of entities) {
        if (!e.immuneToChaos &&
            e.x >= workshop.x && e.x <= workshop.x + workshop.w &&
            e.y >= workshop.y && e.y <= workshop.y + workshop.h) {
          e.applySlow(0.2);
        }
      }
    }
  }

  _endEvent(entities, expSys) {
    const ev    = this.active;
    this.active = null;
    const ivals = INTERVALS[this.mode] || INTERVALS.classic;
    this.nextIn = ivals.min + Math.random() * (ivals.max - ivals.min);

    if (ev?.effect === 'double_score' && expSys) expSys.doubleScore = false;
    this.onEvent(ev, 'end');
    window.dispatchEvent(new CustomEvent('chaos:end', { detail: ev }));
  }

  cancelActive(entities) {
    if (!this.active) return;
    if (this.active.effect === 'slow_all') {
      for (const e of entities) { e.slowTimer = 0; e.speedMult = 1; }
    }
    this._endEvent(entities, null);
  }

  // ── Screen-space overlay ────────────────────────────────

  drawOverlay(ctx, canvasW, canvasH, t) {
    if (this.flashAlpha > 0) {
      ctx.fillStyle = (this.active?.bgColor || '#ff0000') + Math.round(this.flashAlpha * 160).toString(16).padStart(2, '0');
      ctx.fillRect(0, 0, canvasW, canvasH);
    }

    if (this.bannerTimer > 0 && this.active) {
      const ev = this.active;
      const bw = Math.min(canvasW - 40, 620), bh = 88;
      const bx = (canvasW - bw) / 2, by = 68; // below blitz timer

      ctx.fillStyle = ev.bgColor + 'ee';
      this._rr(ctx, bx, by, bw, bh, 12); ctx.fill();
      ctx.strokeStyle = ev.borderColor; ctx.lineWidth = 3;
      this._rr(ctx, bx, by, bw, bh, 12); ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = 'bold 20px Rajdhani, sans-serif';
      ctx.fillStyle = ev.textColor;
      ctx.fillText(ev.label, canvasW / 2, by + 30);
      ctx.font = '13px Inter, sans-serif';
      ctx.fillStyle = ev.textColor + 'bb';
      ctx.fillText(ev.desc, canvasW / 2, by + 54);

      const pct = this.timer / ev.duration;
      ctx.fillStyle = '#ffffff22'; ctx.fillRect(bx + 20, by + bh - 14, bw - 40, 6);
      ctx.fillStyle = ev.borderColor; ctx.fillRect(bx + 20, by + bh - 14, (bw - 40) * pct, 6);
    }

    // Electric shimmer
    if (this.active?.effect === 'slow_all') {
      const shimmer = 0.04 + 0.03 * Math.sin(t * 20);
      ctx.fillStyle = `rgba(167,139,250,${shimmer})`;
      ctx.fillRect(0, 0, canvasW, canvasH);
    }

    // Fire shimmer on workshop
    if (this.active?.effect === 'zone_slow') {
      const shimmer = 0.04 + 0.025 * Math.sin(t * 15);
      ctx.fillStyle = `rgba(249,115,22,${shimmer})`;
      ctx.fillRect(0, 0, canvasW, canvasH);
    }
  }

  // World-space rogue vehicle
  drawWorld(ctx) {
    if (!this.vehicleActive) return;
    ctx.save();
    ctx.translate(this.vehicleX, this.vehicleY);
    ctx.rotate(Math.atan2(this._vDy, this._vDx));
    ctx.fillStyle = '#fbbf24'; ctx.fillRect(-32, -15, 64, 30);
    ctx.fillStyle = '#92400e'; ctx.fillRect(-20, -11, 40, 22);
    ctx.fillStyle = '#0f172a';
    for (const [wx, wy] of [[-23, -15], [13, -15], [-23, 7], [13, 7]]) {
      ctx.fillRect(wx, wy, 11, 8);
    }
    // Exhaust cloud
    const ec = 0.5 + 0.5 * Math.random();
    ctx.beginPath(); ctx.arc(-38, 0, 10 * ec, 0, Math.PI*2);
    ctx.fillStyle = `rgba(200,200,200,${ec * 0.4})`; ctx.fill();
    ctx.restore();
  }

  _rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  get isActive()    { return !!this.active; }
  get nextEventIn() { return this.nextIn; }
}
