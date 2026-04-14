// ─────────────────────────────────────────────────────────
//  Player.js  –  Human-controlled entity
// ─────────────────────────────────────────────────────────
import { pointInZone } from '../data/zones.js';

const BASE_SPEED = 190; // px / s at stat 5

export class Player {
  /**
   * @param {object} char - character definition from characters.js
   * @param {number} x - start world x
   * @param {number} y - start world y
   */
  constructor(char, x, y) {
    this.char = char;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = 22;
    this.isHuman = true;
    this.spawnX = x;
    this.spawnY = y;
    this.weaponActive = false;
    this.weaponTimer = 0;

    // Scoring
    this.piecesHeld = 0;
    this.score = 0;

    // Speed derived from char stat (speed stat 1-10, maps to 0.5x–1.5x)
    this.basePx = BASE_SPEED * (0.5 + char.stats.speed * 0.1);

    // Effect modifiers
    this.speedMult = 1;          // set by chaos/ability effects
    this.immuneToChaos = false;
    this.slowTimer = 0;
    this.immuneTimer = 0;
    this.dangerTimer = 0;        // kartar's Danger Zone
    this.multitaskLeft = 0;      // ankit's Multitask (# of extra pickups)
    this.highlightPart = false;  // amit's Direction Call
    this.highlightTimer = 0;
    this.predictActive = false;  // mohit's Predict

    // Bounce / knockback
    this.bounceVx = 0;
    this.bounceVy = 0;
    this.bounceTimer = 0;

    // Ability
    this.abilityCooldown = 0;
    this.abilityActive = false;
    this.abilityTimer = 0;

    // Visual
    this.angle = 0;          // facing direction (radians)
    this.collectFlash = 0;   // seconds remaining on collect anim
    this.scoreFlash = 0;
    this.trail = [];         // array of {x,y,age}

    // Keyboard state
    this._keys = {};
    this._attachInput();
  }

  _attachInput() {
    this._down = e => {
      this._keys[e.code] = true;
      if (e.code === 'Space') { e.preventDefault(); this._tryAbility(); }
    };
    this._up = e => { this._keys[e.code] = false; };
    window.addEventListener('keydown', this._down);
    window.addEventListener('keyup',   this._up);
  }

  detachInput() {
    window.removeEventListener('keydown', this._down);
    window.removeEventListener('keyup',   this._up);
  }

  // ── Public API ──────────────────────────────────────────

  eliminate() {
    this.x = this.spawnX;
    this.y = this.spawnY + (Math.random() - 0.5) * 40;
    this.piecesHeld = 0;
    this.weaponActive = false;
    this.weaponTimer = 0;
    this.slowTimer = 2; 
    this.immuneTimer = 2; 
  }

  applyKnockback(dx, dy, strength) {
    this.bounceVx = dx * strength;
    this.bounceVy = dy * strength;
    this.bounceTimer = 0.5;
  }

  applySlow(seconds) {
    if (this.immuneToChaos) return;
    this.slowTimer = Math.max(this.slowTimer, seconds);
  }

  applyImmunity(seconds) {
    this.immuneTimer = Math.max(this.immuneTimer, seconds);
    this.immuneToChaos = true;
  }

  /** Called when ability key pressed */
  _tryAbility() {
    if (this.abilityCooldown > 0 || this.abilityActive) return;
    this.abilityActive = true;
    const dur = this.char.ability.duration || 5;
    this.abilityTimer = dur;
    this.abilityCooldown = this.char.ability.cooldown;

    switch (this.char.id) {
      case 'amit':
        this.highlightPart = true;
        this.highlightTimer = dur;
        break;
      case 'bablu':
        this.abilityActive = false; // instant—GameLoop handles the event fire
        window.dispatchEvent(new CustomEvent('ability:chaos_magnet'));
        break;
      case 'kartar':
        this.dangerTimer = dur;
        this.immuneToChaos = true;
        break;
      case 'sashi':
        window.dispatchEvent(new CustomEvent('ability:cancel_chaos'));
        break;
      case 'ankit':
        this.multitaskLeft = 3;
        break;
      case 'mohit':
        this.predictActive = true;
        window.dispatchEvent(new CustomEvent('ability:predict'));
        break;
    }
    window.dispatchEvent(new CustomEvent('player:ability', { detail: { char: this.char } }));
  }

  // ── Update ──────────────────────────────────────────────

  update(dt, worldW, worldH) {
    // Timers
    if (this.slowTimer    > 0) { this.slowTimer    -= dt; if (this.slowTimer    <= 0) this.speedMult = 1; }
    if (this.immuneTimer  > 0) { this.immuneTimer  -= dt; if (this.immuneTimer  <= 0) this.immuneToChaos = false; }
    if (this.dangerTimer  > 0) { this.dangerTimer  -= dt; if (this.dangerTimer  <= 0) this.immuneToChaos = false; }
    if (this.abilityTimer > 0) { this.abilityTimer -= dt; if (this.abilityTimer <= 0) { this.abilityActive = false; this.highlightPart = false; this.predictActive = false; } }
    if (this.highlightTimer > 0) { this.highlightTimer -= dt; }
    if (this.abilityCooldown > 0) this.abilityCooldown -= dt;
    if (this.weaponTimer > 0) { this.weaponTimer -= dt; if (this.weaponTimer <= 0) this.weaponActive = false; }
    if (this.collectFlash > 0) this.collectFlash -= dt;
    if (this.scoreFlash   > 0) this.scoreFlash   -= dt;

    const k = this._keys;
    let dx = 0, dy = 0;
    if (k['ArrowLeft']  || k['KeyA']) dx -= 1;
    if (k['ArrowRight'] || k['KeyD']) dx += 1;
    if (k['ArrowUp']    || k['KeyW']) dy -= 1;
    if (k['ArrowDown']  || k['KeyS']) dy += 1;

    // Normalise diagonal
    if (dx !== 0 && dy !== 0) { dx *= 0.707; dy *= 0.707; }

    // Speed modifiers
    let spd = this.basePx;
    if (this.slowTimer > 0 && !this.immuneToChaos) spd *= 0.45;
    if (this.dangerTimer > 0) spd *= 2;
    if (this.speedMult !== 1 && !this.immuneToChaos) spd *= this.speedMult;

    // Facing direction
    if (dx !== 0 || dy !== 0) this.angle = Math.atan2(dy, dx);

    // Apply move
    this.x += dx * spd * dt;
    this.y += dy * spd * dt;

    // Bounce knockback
    if (this.bounceTimer > 0) {
      this.bounceTimer -= dt;
      this.x += this.bounceVx * dt;
      this.y += this.bounceVy * dt;
    }

    // Clamp to world
    this.x = Math.max(this.radius, Math.min(worldW - this.radius, this.x));
    this.y = Math.max(this.radius, Math.min(worldH - this.radius, this.y));

    // Trail
    this.trail.push({ x: this.x, y: this.y, age: 0 });
    for (const t of this.trail) t.age += dt;
    this.trail = this.trail.filter(t => t.age < 0.25).slice(-12);
  }

  // ── Draw (world-space) ──────────────────────────────────

  draw(ctx) {
    // Trail
    for (let i = 0; i < this.trail.length; i++) {
      const t  = this.trail[i];
      const al = (1 - t.age / 0.25) * 0.25;
      ctx.beginPath();
      ctx.arc(t.x, t.y, this.radius * (0.3 + i / this.trail.length * 0.4), 0, Math.PI * 2);
      ctx.fillStyle = this.char.color + Math.round(al * 255).toString(16).padStart(2, '0');
      ctx.fill();
    }

    // Glow ring (player is always highlighted)
    const grd = ctx.createRadialGradient(this.x, this.y, this.radius * 0.6, this.x, this.y, this.radius * 2);
    grd.addColorStop(0, this.char.color + '66');
    grd.addColorStop(1, this.char.color + '00');
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * 2, 0, Math.PI * 2);
    ctx.fillStyle = grd;
    ctx.fill();

    // Body circle
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.char.color;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fff';
    ctx.stroke();

    // Direction pointer
    const px = this.x + Math.cos(this.angle) * (this.radius - 4);
    const py = this.y + Math.sin(this.angle) * (this.radius - 4);
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();

    // Parts held badge
    if (this.piecesHeld > 0) {
      ctx.beginPath();
      ctx.arc(this.x + this.radius * 0.7, this.y - this.radius * 0.7, 10, 0, Math.PI * 2);
      ctx.fillStyle = this.piecesHeld >= 3 ? '#4ade80' : '#fbbf24';
      ctx.fill();
      ctx.fillStyle = '#000';
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.piecesHeld, this.x + this.radius * 0.7, this.y - this.radius * 0.7);
    }

    // Removed undefined emoji text overlay

    ctx.font = 'bold 11px Inter, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(this.char.name.split(' ')[0], this.x, this.y + this.radius + 12);

    // "YOU" label
    ctx.font = 'bold 9px Inter';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('YOU', this.x, this.y + this.radius + 23);

    // Collect flash ring
    if (this.collectFlash > 0) {
      const pct = this.collectFlash / 0.35;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius * (1.5 + pct * 0.8), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(250,204,21,${pct * 0.8})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Weapon glow
    if (this.weaponActive) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 14, 0, Math.PI * 2);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '16px serif';
      ctx.fillText('🩴', this.x, this.y - this.radius - 12);
    }

    // Ability glow
    if (this.abilityActive) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 6, 0, Math.PI * 2);
      ctx.strokeStyle = this.char.accentColor;
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Immune shield ring
    if (this.immuneToChaos) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 10, 0, Math.PI * 2);
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  get cooldownPct() {
    if (this.abilityActive) return 1;
    const total = this.char.ability.cooldown;
    return Math.max(0, 1 - this.abilityCooldown / total);
  }

  get currentZone() {
    return pointInZone(this.x, this.y);
  }
}
