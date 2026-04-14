// ─────────────────────────────────────────────────────────
//  ExperimentSystem.js
//  Manages experiment parts (collectibles) and triggers.
//  Rule: Collect 3 parts → step into any trigger → +1 score
// ─────────────────────────────────────────────────────────
import { ZONES } from '../data/zones.js';

const PART_RADIUS    = 15;
const TRIGGER_RADIUS = 45;
const RESPAWN_DELAY  = 4;   // seconds before a collected part respawns
const PULSE_SPEED    = 2.5; // radians / second (trigger pulse animation)

export class ExperimentSystem {
  constructor() {
    this.parts    = [];  // { id, x, y, zoneId, collected, respawnTimer, pulsePhase }
    this.triggers = [];  // { id, zoneId, x, y }
    this.doubleScore = false;

    this._buildParts();
    this._buildTriggers();

    this._t = 0; // global time for animations
  }

  _buildParts() {
    let id = 0;
    for (const z of ZONES) {
      for (const sp of z.partSpawns) {
        this.parts.push({
          id: id++,
          x: sp.x, y: sp.y,
          zoneId: z.id,
          collected: false,
          respawnTimer: 0,
          pulsePhase: Math.random() * Math.PI * 2,
          zone: z,
        });
      }
    }
  }

  _buildTriggers() {
    for (const z of ZONES) {
      this.triggers.push({
        id: z.id,
        zoneId: z.id,
        x: z.triggerX, y: z.triggerY,
        zone: z,
      });
    }
  }

  // ── Update ──────────────────────────────────────────────

  /**
   * @param {number} dt
   * @param {Array} entities - all entities (player + AI)
   * @param {Function} onScore - (entity, points) called when experiment completes
   * @param {Function} spawnParticles - (x,y,color) callback
   */
  update(dt, entities, onScore, spawnParticles) {
    this._t += dt;

    // Respawn timer
    for (const p of this.parts) {
      if (p.collected) {
        p.respawnTimer -= dt;
        if (p.respawnTimer <= 0) {
          p.collected = false;
          p.pulsePhase = Math.random() * Math.PI * 2;
        }
      }
    }

    // Animate pulsePhase
    for (const p of this.parts) {
      if (!p.collected) p.pulsePhase += dt * PULSE_SPEED;
    }

    // Check entity ↔ part collision
    for (const e of entities) {
      for (const p of this.parts) {
        if (p.collected) continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < PART_RADIUS + e.radius) {
          p.collected = true;
          p.respawnTimer = RESPAWN_DELAY;

          // Ankit multitask
          const bonus = (e.isHuman && e.multitaskLeft > 0) ? 2 : 1;
          if (e.isHuman && e.multitaskLeft > 0) e.multitaskLeft--;

          e.piecesHeld += bonus;
          e.collectFlash = 0.35;
          spawnParticles(p.x, p.y, p.zone.accentColor, 6);
        }
      }
    }

    // Check entity ↔ trigger collision
    for (const e of entities) {
      if (e.piecesHeld < 3) continue;
      for (const tr of this.triggers) {
        const d = Math.hypot(e.x - tr.x, e.y - tr.y);
        if (d < TRIGGER_RADIUS + e.radius * 0.5) {
          // Trigger experiment!
          e.piecesHeld -= 3;
          const pts = this.doubleScore ? 2 : 1;
          e.score += pts;
          e.scoreFlash = 0.6;
          this.doubleScore = false;
          spawnParticles(tr.x, tr.y, tr.zone.accentColor, 20);
          onScore(e, pts);
          break; // only one trigger per frame per entity
        }
      }
    }
  }

  // ── Draw (world-space) ──────────────────────────────────

  draw(ctx, highlightedPartId = -1) {
    const t = this._t;

    // Triggers
    for (const tr of this.triggers) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 2);
      const r1 = TRIGGER_RADIUS;
      const r2 = TRIGGER_RADIUS + 10 + pulse * 8;

      // Outer pulse ring
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, r2, 0, Math.PI * 2);
      ctx.strokeStyle = tr.zone.accentColor + '55';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Inner fill
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, r1, 0, Math.PI * 2);
      const grd = ctx.createRadialGradient(tr.x, tr.y, 0, tr.x, tr.y, r1);
      grd.addColorStop(0, tr.zone.accentColor + '60');
      grd.addColorStop(1, tr.zone.accentColor + '20');
      ctx.fillStyle = grd;
      ctx.fill();
      ctx.strokeStyle = tr.zone.accentColor;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Icon
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '22px serif';
      ctx.fillText('🧪', tr.x, tr.y - 6);
      ctx.font = 'bold 9px Inter, sans-serif';
      ctx.fillStyle = tr.zone.labelColor || '#fff';
      ctx.fillText('EXPERIMENT', tr.x, tr.y + 14);
    }

    // Parts
    for (const p of this.parts) {
      if (p.collected) continue;
      const pulse = 0.5 + 0.5 * Math.sin(p.pulsePhase);
      const r = PART_RADIUS * (0.85 + pulse * 0.3);

      // Glow
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 2.2, 0, Math.PI * 2);
      const grd = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 2.2);
      grd.addColorStop(0, p.zone.accentColor + '50');
      grd.addColorStop(1, p.zone.accentColor + '00');
      ctx.fillStyle = grd;
      ctx.fill();

      // Body
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = p.zone.accentColor;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Icon
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '11px serif';
      ctx.fillText(p.zone.id === 'outdoor' ? '💥' : p.zone.id === 'lab' ? '⚗️' : p.zone.id === 'workshop' ? '🔩' : p.zone.id === 'substudio' ? '🎬' : '📦', p.x, p.y);

      // Highlight ring (amit's ability)
      if (highlightedPartId === p.id) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 8, 0, Math.PI * 2);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  getNearestPart(x, y) {
    let best = null, bestD = Infinity;
    for (const p of this.parts) {
      if (p.collected) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  /** For magnet chaos event — pull all parts toward a target position */
  pullPartsToward(tx, ty, strength) {
    for (const p of this.parts) {
      if (p.collected) continue;
      const dx = tx - p.x;
      const dy = ty - p.y;
      p.x += dx * strength;
      p.y += dy * strength;
    }
  }
}
