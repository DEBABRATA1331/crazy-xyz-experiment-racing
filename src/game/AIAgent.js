// ─────────────────────────────────────────────────────────
//  AIAgent.js  –  NPC crew member with personality
// ─────────────────────────────────────────────────────────
import { ZONES, pointInZone } from '../data/zones.js';

const BASE_SPEED = 190;

// AI states
const STATE = { ROAM: 'roam', SEEK_PART: 'seek_part', GO_TRIGGER: 'go_trigger', CHAOS_FLEE: 'chaos_flee' };

export class AIAgent {
  /**
   * @param {object} char  - character definition
   * @param {number} x
   * @param {number} y
   * @param {number} idx   - agent index (0-4)
   */
  constructor(char, x, y, idx) {
    this.char   = char;
    this.x      = x;
    this.y      = y;
    this.radius = 20;
    this.isHuman = false;
    this.idx    = idx;
    this.spawnX = x;
    this.spawnY = y;
    this.weaponActive = false;
    this.weaponTimer = 0;

    this.piecesHeld = 0;
    this.score      = 0;

    this.basePx = BASE_SPEED * (0.45 + char.stats.speed * 0.08);
    this.speedMult  = 1;
    this.slowTimer  = 0;
    this.slowMult   = 1;
    this.immuneToChaos = false;

    // Knockback
    this.bounceVx  = 0;
    this.bounceVy  = 0;
    this.bounceTimer = 0;

    this.angle  = Math.random() * Math.PI * 2;
    this.state  = STATE.ROAM;
    this.target = { x: this._rX(), y: this._rY() };
    this.stateTimer = 0;

    this.collectFlash = 0;
    this.scoreFlash   = 0;

    // trail
    this.trail = [];
  }

  // ── Helpers ─────────────────────────────────────────────

  _rX() { return 50 + Math.random() * 1600; }
  _rY() { return 50 + Math.random() * 1000; }

  eliminate() {
    this.x = this.spawnX;
    this.y = this.spawnY + (Math.random() - 0.5) * 40;
    this.piecesHeld = 0;
    this.weaponActive = false;
    this.weaponTimer = 0;
    this.slowTimer = 2;
    this.immuneTimer = 2;
    this.stateTimer = 2;
  }

  applyKnockback(dx, dy, str) {
    this.bounceVx = dx * str; this.bounceVy = dy * str; this.bounceTimer = 0.5;
  }

  applySlow(secs) {
    if (!this.immuneToChaos) this.slowTimer = Math.max(this.slowTimer, secs);
  }

  // ── AI Decision ─────────────────────────────────────────

  _decideTarget(parts, triggers) {
    const p = this.char.aiPersonality;

    if (this.piecesHeld >= 3) {
      // Go trigger — pick the one with fewest competitors around it
      const t = triggers.reduce((best, tr) => {
        const d = Math.hypot(tr.x - this.x, tr.y - this.y);
        return d < Math.hypot(best.x - this.x, best.y - this.y) ? tr : best;
      }, triggers[0]);
      this.state = STATE.GO_TRIGGER;
      this.target = { x: t.x, y: t.y };
      return;
    }

    // Personality-based part seeking
    const available = parts.filter(pa => !pa.collected);
    if (available.length === 0) {
      this.state = STATE.ROAM;
      this.target = { x: this._rX(), y: this._rY() };
      return;
    }

    let pick;
    if (p === 'chaotic') {
      // Bablu: picks a random available part (chaotic)
      pick = available[Math.floor(Math.random() * available.length)];
    } else if (p === 'bold') {
      // Kartar: prefers outdoor parts
      const outdoor = available.filter(pa => {
        const z = pointInZone(pa.x, pa.y);
        return z?.id === 'outdoor';
      });
      pick = outdoor.length ? outdoor[Math.floor(Math.random() * outdoor.length)] : available[0];
    } else if (p === 'support') {
      // Sashi: nearest part
      pick = available.reduce((n, pa) =>
        Math.hypot(pa.x - this.x, pa.y - this.y) < Math.hypot(n.x - this.x, n.y - this.y) ? pa : n
      , available[0]);
    } else if (p === 'smart') {
      // Mohit: picks part in the zone where trigger is closest to being used
      pick = available.reduce((n, pa) =>
        Math.hypot(pa.x - this.x, pa.y - this.y) < Math.hypot(n.x - this.x, n.y - this.y) ? pa : n
      , available[0]);
    } else {
      // leader, balanced: nearest part
      pick = available.reduce((n, pa) =>
        Math.hypot(pa.x - this.x, pa.y - this.y) < Math.hypot(n.x - this.x, n.y - this.y) ? pa : n
      , available[0]);
    }

    this.state = STATE.SEEK_PART;
    this.target = { x: pick.x, y: pick.y };
  }

  // ── Update ──────────────────────────────────────────────

  update(dt, parts, triggers, worldW, worldH) {
    this.stateTimer -= dt;
    if (this.weaponTimer > 0) { this.weaponTimer -= dt; if (this.weaponTimer <= 0) this.weaponActive = false; }
    if (this.slowTimer  > 0) { this.slowTimer  -= dt; if (this.slowTimer  <= 0) this.slowMult  = 1; }
    if (this.collectFlash > 0) this.collectFlash -= dt;
    if (this.scoreFlash   > 0) this.scoreFlash   -= dt;

    // Re-evaluate target every 1.5s or when close enough
    const dToTarget = Math.hypot(this.target.x - this.x, this.target.y - this.y);
    if (this.stateTimer <= 0 || dToTarget < 15) {
      this._decideTarget(parts, triggers);
      this.stateTimer = 1.2 + Math.random() * 0.8;
    }

    // Move toward target
    const tdx = this.target.x - this.x;
    const tdy = this.target.y - this.y;
    const dist = Math.hypot(tdx, tdy) || 1;
    const ndx = tdx / dist;
    const ndy = tdy / dist;

    if (dist > 8) {
      this.angle = Math.atan2(ndy, ndx);
    }

    let spd = this.basePx;
    if (this.slowTimer > 0 && !this.immuneToChaos) spd *= 0.45;
    if (this.speedMult !== 1) spd *= this.speedMult;

    // Add a tiny wander jitter so they don't all stack
    const jitter = (Math.random() - 0.5) * 0.1;
    this.x += (ndx + jitter) * spd * dt;
    this.y += (ndy + jitter * 0.5) * spd * dt;

    // Knockback
    if (this.bounceTimer > 0) {
      this.bounceTimer -= dt;
      this.x += this.bounceVx * dt;
      this.y += this.bounceVy * dt;
    }

    // Clamp
    this.x = Math.max(this.radius, Math.min(worldW - this.radius, this.x));
    this.y = Math.max(this.radius, Math.min(worldH - this.radius, this.y));

    // Trail
    this.trail.push({ x: this.x, y: this.y, age: 0 });
    for (const t of this.trail) t.age += dt;
    this.trail = this.trail.filter(t => t.age < 0.2).slice(-8);
  }

  // ── Draw ────────────────────────────────────────────────

  draw(ctx) {
    // trail
    for (let i = 0; i < this.trail.length; i++) {
      const t  = this.trail[i];
      const al = (1 - t.age / 0.2) * 0.15;
      ctx.beginPath();
      ctx.arc(t.x, t.y, this.radius * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = this.char.color + Math.round(al * 255).toString(16).padStart(2, '0');
      ctx.fill();
    }

    // Body
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.char.color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Direction dot
    const px = this.x + Math.cos(this.angle) * (this.radius - 5);
    const py = this.y + Math.sin(this.angle) * (this.radius - 5);
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fill();

    // Parts badge
    if (this.piecesHeld > 0) {
      ctx.beginPath();
      ctx.arc(this.x + this.radius * 0.7, this.y - this.radius * 0.7, 9, 0, Math.PI * 2);
      ctx.fillStyle = this.piecesHeld >= 3 ? '#4ade80' : '#fbbf24';
      ctx.fill();
      ctx.fillStyle = '#000';
      ctx.font = 'bold 10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.piecesHeld, this.x + this.radius * 0.7, this.y - this.radius * 0.7);
    }

    // Removed undefined emoji text overlay

    // Name
    ctx.font = '10px Inter, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(this.char.name.split(' ')[0], this.x, this.y + this.radius + 12);

    // Weapon glow
    if (this.weaponActive) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 10, 0, Math.PI * 2);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '14px serif';
      ctx.fillText('🩴', this.x, this.y - this.radius - 10);
    }

    // Collect flash
    if (this.collectFlash > 0) {
      const pct = this.collectFlash / 0.3;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius * (1.4 + pct * 0.6), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(250,204,21,${pct * 0.7})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  get currentZone() {
    return pointInZone(this.x, this.y);
  }
}
