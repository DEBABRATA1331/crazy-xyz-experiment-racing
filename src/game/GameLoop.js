// ─────────────────────────────────────────────────────────
//  GameLoop.js  –  Master orchestrator + all drawing
//  Supports Sprint mode (30s) and Marathon mode (2 min)
// ─────────────────────────────────────────────────────────
import { CHARACTERS, getPortraitSrc } from '../data/characters.js';
import { ZONES, WORLD_W, WORLD_H }  from '../data/zones.js';
import { Player }           from './Player.js';
import { AIAgent }          from './AIAgent.js';
import { ExperimentSystem } from './ExperimentSystem.js';
import { ChaosEngine }      from './ChaosEngine.js';
import { PowerUpSystem }    from './PowerUps.js';

const WIN_SCORE    = 99;   // Only used as fallback
const SPRINT_TIME  = 30;   // seconds
const MARATHON_TIME = 120;  // seconds
const COMBO_WINDOW = 16;    // seconds to get a combo

export class GameLoop {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {object}  playerChar
   * @param {'classic'|'blitz'} mode
   * @param {Function} onEnd
   */
  constructor(canvas, playerChar, mode = 'marathon', onEnd) {
    this.canvas    = canvas;
    this.ctx       = canvas.getContext('2d');
    this.onEnd     = onEnd;
    this.mode      = mode;
    this.running   = false;
    this._t        = 0;
    const timerDuration = mode === 'sprint' ? SPRINT_TIME : MARATHON_TIME;
    this._timerRemaining = timerDuration;

    // Combo state
    this._lastScoreTime = -99;
    this._comboCount    = 0;
    this._comboPopTimer = 0;
    this._comboPopText  = '';

    // Shake
    this._shakeTimer = 0;
    this._shakeMag   = 0;

    // Camera
    this.camX = WORLD_W / 2;
    this.camY = WORLD_H / 2;
    this.particles = [];

    // Individual portrait images cache (one <img> per character)
    this._portraitImgs = {};
    for (const ch of CHARACTERS) {
      const img = new Image();
      img.src = getPortraitSrc(ch.id);
      this._portraitImgs[ch.id] = img;
    }

    // Portrait canvas cache for clipped circles
    this._portraitCache = {};

    // Player
    this.player = new Player(playerChar, 380, 480);

    // AI — remaining chars
    const aiChars = CHARACTERS.filter(c => c.id !== playerChar.id).slice(0, 5);
    this.aiAgents = aiChars.map((c, i) =>
      new AIAgent(c, 280 + i * 140, 480 + (i % 2) * 90, i)
    );
    this.allEntities = [this.player, ...this.aiAgents];

    // Systems
    this.expSys   = new ExperimentSystem();
    this.chaos    = new ChaosEngine(this._onChaosEvent.bind(this), mode);
    this.powerUps = new PowerUpSystem(ZONES, mode);
    this.powerUps.setTriggerPositions(this.expSys.triggers);

    // Scores
    this.scores = {};
    for (const e of this.allEntities) this.scores[e.char.id] = 0;

    // Ability event hooks
    window.addEventListener('ability:chaos_magnet', () => {
      this.chaos.forceEvent(this.allEntities, this.expSys, this._spawnParticles.bind(this));
      this._shake(8, 0.4);
    });
    window.addEventListener('ability:cancel_chaos', () => {
      this.chaos.cancelActive(this.allEntities);
    });

    this._touch = { active: false, id: null, startX: 0, startY: 0, dx: 0, dy: 0 };
    this._attachTouch();

    this._resize();
    this._resizeHandler = () => this._resize();
    window.addEventListener('resize', this._resizeHandler);
  }

  _resize() {
    this.canvas.width  = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  // ── Portrait cache ──────────────────────────────────────

  _getPortraitCanvas(charId, size) {
    const key = `${charId}_${size}`;
    if (this._portraitCache[key]) return this._portraitCache[key];
    const img = this._portraitImgs[charId];
    if (!img || !img.complete || img.naturalWidth === 0) return null;

    const c = document.createElement('canvas');
    c.width  = size;
    c.height = size;
    const ctx = c.getContext('2d');
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 1, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, 0, 0, size, size);
    this._portraitCache[key] = c;
    return c;
  }

  // ── Lifecycle ───────────────────────────────────────────

  start() {
    this.running = true;
    this._lastTs = performance.now();
    this._raf    = requestAnimationFrame(this._loop.bind(this));
  }

  stop() {
    this.running = false;
    if (this._raf) cancelAnimationFrame(this._raf);
    this.player.detachInput();
    window.removeEventListener('resize', this._resizeHandler);
  }

  _shake(mag = 6, dur = 0.3) {
    this._shakeMag   = mag;
    this._shakeTimer = dur;
  }

  // ── Main loop ───────────────────────────────────────────

  _loop(ts) {
    const dt = Math.min((ts - this._lastTs) / 1000, 0.05);
    this._lastTs = ts;
    this._t      += dt;
    this._update(dt);
    this._render();
    if (this.running) this._raf = requestAnimationFrame(this._loop.bind(this));
  }

  _update(dt) {
    const W = WORLD_W, H = WORLD_H;

    // Inject touch
    if (this._touch.active) {
      const k = this.player._keys;
      k['ArrowLeft']  = this._touch.dx < -0.25;
      k['ArrowRight'] = this._touch.dx >  0.25;
      k['ArrowUp']    = this._touch.dy < -0.25;
      k['ArrowDown']  = this._touch.dy >  0.25;
    }

    this.player.update(dt, W, H);

    // Magnet power-up: pull parts toward player
    if (this.player.magnetTimer > 0) {
      this.player.magnetTimer -= dt;
      this.expSys.pullPartsToward(this.player.x, this.player.y, 0.04);
    }

    // Amit highlight
    let highlightedPartId = -1;
    if (this.player.highlightPart) {
      const np = this.expSys.getNearestPart(this.player.x, this.player.y);
      if (np) highlightedPartId = np.id;
    }
    this._highlightedPartId = highlightedPartId;

    for (const ai of this.aiAgents) ai.update(dt, this.expSys.parts, this.expSys.triggers, W, H);

    this.expSys.update(dt, this.allEntities,
      (entity, pts) => this._onScore(entity, pts),
      this._spawnParticles.bind(this)
    );

    this.powerUps.update(dt, this.allEntities,
      (entity, type) => this._onPowerUp(entity, type),
      this._spawnParticles.bind(this)
    );

    this.chaos.update(dt, this.allEntities, this.expSys, this._spawnParticles.bind(this));

    // Inter-entity collisions for weapons
    for (let i = 0; i < this.allEntities.length; i++) {
      const e1 = this.allEntities[i];
      if (!e1.weaponActive) continue;
      for (let j = 0; j < this.allEntities.length; j++) {
        if (i === j) continue;
        const e2 = this.allEntities[j];
        if (e2.immuneToChaos || (e2.immuneTimer && e2.immuneTimer > 0)) continue;
        const dist = Math.hypot(e1.x - e2.x, e1.y - e2.y);
        if (dist < e1.radius + e2.radius + 8) { 
          e2.eliminate();
          this._spawnParticles(e2.x, e2.y, '#ef4444', 30);
          if (e1.isHuman || e2.isHuman) this._shake(8, 0.3);
        }
      }
    }

    // Particles
    for (const p of this.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += 80 * dt; p.life -= dt;
    }
    this.particles = this.particles.filter(p => p.life > 0);

    // Shake
    if (this._shakeTimer > 0) this._shakeTimer -= dt;

    // Combo pop timer
    if (this._comboPopTimer > 0) this._comboPopTimer -= dt;

    // Timer countdown (both modes are timed)
    this._timerRemaining -= dt;
    if (this._timerRemaining <= 0) {
      this._timerRemaining = 0;
      this._endBlitz();
    }

    // Player next-double-score powerup
    if (this.player.nextDoubleScore && this.player.piecesHeld >= 3) {
      this.expSys.doubleScore = true;
      this.player.nextDoubleScore = false;
    }

    // Camera
    this.camX += (this.player.x - this.camX) * Math.min(1, dt * 5);
    this.camY += (this.player.y - this.camY) * Math.min(1, dt * 5);
    const hw = this.canvas.width / 2, hh = this.canvas.height / 2;
    this.camX = Math.max(hw, Math.min(W - hw, this.camX));
    this.camY = Math.max(hh, Math.min(H - hh, this.camY));

    this._dispatchHUD();
  }

  // ── Render ──────────────────────────────────────────────

  _render() {
    const ctx = this.ctx;
    const cw = this.canvas.width, ch = this.canvas.height;

    ctx.fillStyle = '#0a0f1e';
    ctx.fillRect(0, 0, cw, ch);

    // Camera + optional shake
    let sx = 0, sy = 0;
    if (this._shakeTimer > 0) {
      sx = (Math.random() - 0.5) * this._shakeMag * 2;
      sy = (Math.random() - 0.5) * this._shakeMag * 2;
    }
    ctx.save();
    ctx.translate(Math.round(cw / 2 - this.camX + sx), Math.round(ch / 2 - this.camY + sy));

    this._drawWorld(ctx);
    this.expSys.draw(ctx, this._highlightedPartId);
    this.powerUps.draw(ctx);
    this.chaos.drawWorld(ctx);

    for (const ai of this.aiAgents) {
      ai.draw(ctx);
      this._drawPortraitOnEntity(ctx, ai);
    }
    this.player.draw(ctx);
    this._drawPortraitOnEntity(ctx, this.player);

    this._drawParticles(ctx);
    ctx.restore();

    // Screen-space overlays
    this.chaos.drawOverlay(ctx, cw, ch, this._t);
    this._drawMinimap(ctx, cw, ch);
    this._drawBlitzTimer(ctx, cw, ch);
    this._drawComboPopup(ctx, cw, ch);
    this._drawTouchControls(ctx, cw, ch);
  }

  // ── Portrait on entity (world-space) ───────────────────

  _drawPortraitOnEntity(ctx, entity) {
    const size = entity.isHuman ? 36 : 28;
    const pc = this._getPortraitCanvas(entity.char.id, size);
    if (!pc) return;

    // Draw above character
    const px = entity.x - size / 2;
    const py = entity.y - entity.radius - size - 4;

    // Border ring
    ctx.beginPath();
    ctx.arc(entity.x, py + size / 2, size / 2 + 3, 0, Math.PI * 2);
    ctx.fillStyle = entity.char.color;
    ctx.fill();

    ctx.drawImage(pc, px, py, size, size);
  }

  // ── World Drawing ───────────────────────────────────────

  _drawWorld(ctx) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    // Background dot texture
    ctx.fillStyle = '#1e2d3d';
    for (let gx = 20; gx < WORLD_W; gx += 40) {
      for (let gy = 20; gy < WORLD_H; gy += 40) {
        ctx.fillRect(gx, gy, 2, 8);
        ctx.fillRect(gx + 20, gy + 20, 8, 2);
      }
    }

    for (const z of ZONES) this._drawZone(ctx, z);

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.strokeRect(1, 1, WORLD_W - 2, WORLD_H - 2);
  }

  _drawZone(ctx, z) {
    ctx.fillStyle = z.floorColor;
    ctx.fillRect(z.x, z.y, z.w, z.h);

    // Grid texture
    ctx.strokeStyle = z.borderColor + '40';
    ctx.lineWidth = 1;
    for (let gx = z.x; gx <= z.x + z.w; gx += 40) {
      ctx.beginPath(); ctx.moveTo(gx, z.y); ctx.lineTo(gx, z.y + z.h); ctx.stroke();
    }
    for (let gy = z.y; gy <= z.y + z.h; gy += 40) {
      ctx.beginPath(); ctx.moveTo(z.x, gy); ctx.lineTo(z.x + z.w, gy); ctx.stroke();
    }

    // Blitz zone bonus glow
    if (this.mode === 'blitz') {
      const pulse = 0.03 + 0.02 * Math.sin(this._t * 2.5);
      ctx.fillStyle = z.accentColor + Math.round(pulse * 255).toString(16).padStart(2, '0');
      ctx.fillRect(z.x, z.y, z.w, z.h);
    }

    ctx.strokeStyle = z.borderColor;
    ctx.lineWidth = 3;
    ctx.strokeRect(z.x, z.y, z.w, z.h);

    this._drawDecorations(ctx, z);

    // Zone name badge
    const nameLabel = z.shortName || z.name;
    ctx.font = 'bold 11px Rajdhani, sans-serif';
    const nameW = ctx.measureText(nameLabel).width + 16;
    ctx.fillStyle = '#00000075';
    ctx.fillRect(z.x + 8, z.y + 8, nameW, 22);
    ctx.fillStyle = z.labelColor || z.accentColor;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(nameLabel, z.x + 14, z.y + 19);
  }

  _drawDecorations(ctx, z) {
    if (!z.decorations) return;
    for (const d of z.decorations) {
      switch (d.type) {
        case 'sofa':
          ctx.fillStyle = '#78350f'; ctx.fillRect(d.x, d.y, d.w, d.h);
          ctx.fillStyle = '#92400e'; ctx.fillRect(d.x, d.y, d.w, 10); break;
        case 'tv':
          ctx.fillStyle = '#0f172a'; ctx.fillRect(d.x, d.y, d.w, d.h);
          ctx.fillStyle = '#1d4ed8'; ctx.fillRect(d.x + 4, d.y + 4, d.w - 8, d.h - 12); break;
        case 'plant':
          ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI*2);
          ctx.fillStyle = '#166534'; ctx.fill(); break;
        case 'camera':
          ctx.fillStyle = '#1e293b'; ctx.fillRect(d.x, d.y, d.w, d.h);
          ctx.beginPath(); ctx.arc(d.x + d.w/2, d.y + d.h*0.4, 8, 0, Math.PI*2);
          ctx.fillStyle = '#7c3aed'; ctx.fill(); break;
        case 'light':
          ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI*2);
          ctx.fillStyle = '#fef08a'; ctx.fill();
          ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 2; ctx.stroke(); break;
        case 'bench':
          ctx.fillStyle = '#7c2d12'; ctx.fillRect(d.x, d.y, d.w, d.h);
          ctx.fillStyle = '#9a3412'; ctx.fillRect(d.x, d.y, d.w, 6); break;
        case 'box':
          ctx.fillStyle = '#92400e'; ctx.fillRect(d.x, d.y, d.w, d.h);
          ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2; ctx.strokeRect(d.x, d.y, d.w, d.h); break;
        case 'table':
          ctx.fillStyle = '#134e4a'; ctx.fillRect(d.x, d.y, d.w, d.h);
          ctx.fillStyle = '#0d3b38'; ctx.fillRect(d.x, d.y, d.w, 5); break;
        case 'flask':
          ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI*2);
          ctx.fillStyle = '#2dd4bf'; ctx.globalAlpha = 0.7; ctx.fill(); ctx.globalAlpha = 1; break;
        case 'firepit':
          ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI*2);
          ctx.fillStyle = '#7f1d1d'; ctx.fill();
          ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.6, 0, Math.PI*2);
          ctx.fillStyle = '#f97316'; ctx.fill(); break;
        case 'cone':
          ctx.beginPath(); ctx.moveTo(d.x, d.y - d.r*2); ctx.lineTo(d.x - d.r, d.y + d.r); ctx.lineTo(d.x + d.r, d.y + d.r);
          ctx.closePath(); ctx.fillStyle = '#f97316'; ctx.fill(); break;
        case 'tyre':
          ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI*2);
          ctx.fillStyle = '#1e293b'; ctx.fill();
          ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.5, 0, Math.PI*2);
          ctx.fillStyle = '#334155'; ctx.fill(); break;
        case 'fawda':
          ctx.fillStyle = '#78350f';
          ctx.beginPath(); ctx.translate(d.x, d.y); ctx.rotate((d.angle || 0) * Math.PI / 180);
          ctx.fillRect(-2, -d.l / 2, 4, d.l);
          ctx.fillStyle = '#64748b';
          ctx.fillRect(-12, d.l / 2, 24, 12);
          ctx.rotate(-(d.angle || 0) * Math.PI / 180); ctx.translate(-d.x, -d.y); break;
        case 'karchi':
          ctx.fillStyle = '#9ca3af';
          ctx.beginPath(); ctx.translate(d.x, d.y); ctx.rotate((d.angle || 0) * Math.PI / 180);
          ctx.fillRect(-1.5, -d.l / 2, 3, d.l);
          ctx.beginPath(); ctx.arc(0, d.l / 2 + 6, 8, 0, Math.PI * 2);
          ctx.fillStyle = '#d1d5db'; ctx.fill();
          ctx.fillStyle = '#4b5563'; ctx.beginPath(); ctx.arc(0, d.l / 2 + 6, 5, 0, Math.PI * 2); ctx.fill();
          ctx.rotate(-(d.angle || 0) * Math.PI / 180); ctx.translate(-d.x, -d.y); break;
      }
    }
  }

  // ── Particles ───────────────────────────────────────────

  _spawnParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 200;
      this.particles.push({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 100,
        color, life: 0.4 + Math.random() * 0.5, maxLife: 0.9, r: 3 + Math.random() * 5,
      });
    }
  }

  _drawParticles(ctx) {
    for (const p of this.particles) {
      const al = p.life / p.maxLife;
      ctx.globalAlpha = al;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * al, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ── Minimap ─────────────────────────────────────────────

  _drawMinimap(ctx, cw, ch) {
    const mW = 160, mH = 110, mx = cw - mW - 12, my = ch - mH - 12;
    const sx = mW / WORLD_W, sy = mH / WORLD_H;

    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(mx, my, mW, mH);
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 1;
    ctx.strokeRect(mx, my, mW, mH);

    for (const z of ZONES) {
      ctx.fillStyle = z.floorColor + 'cc';
      ctx.fillRect(mx + z.x * sx, my + z.y * sy, z.w * sx, z.h * sy);
      ctx.strokeStyle = z.borderColor + '99'; ctx.lineWidth = 1;
      ctx.strokeRect(mx + z.x * sx, my + z.y * sy, z.w * sx, z.h * sy);
    }

    // Power-up dots on minimap
    for (const pu of this.powerUps.items) {
      ctx.beginPath();
      ctx.arc(mx + pu.x * sx, my + pu.y * sy, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = pu.type.color;
      ctx.fill();
    }

    for (const tr of this.expSys.triggers) {
      ctx.beginPath(); ctx.arc(mx + tr.x * sx, my + tr.y * sy, 3, 0, Math.PI * 2);
      ctx.fillStyle = tr.zone.accentColor; ctx.fill();
    }
    for (const ai of this.aiAgents) {
      // Draw portrait thumbnail on minimap
      const pc = this._getPortraitCanvas(ai.char.id, 10);
      if (pc) ctx.drawImage(pc, mx + ai.x * sx - 5, my + ai.y * sy - 5, 10, 10);
      else {
        ctx.beginPath(); ctx.arc(mx + ai.x * sx, my + ai.y * sy, 3, 0, Math.PI * 2);
        ctx.fillStyle = ai.char.color; ctx.fill();
      }
    }

    // Player dot (white ring)
    const pulse = 3 + Math.sin(this._t * 6) * 1;
    ctx.beginPath();
    ctx.arc(mx + this.player.x * sx, my + this.player.y * sy, pulse, 0, Math.PI * 2);
    ctx.fillStyle = '#fff'; ctx.fill();

    ctx.font = '8px Inter, sans-serif';
    ctx.fillStyle = '#64748b'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('STUDIO MAP', mx + 4, my + 2);
  }

  // ── Timer Display ─────────────────────────────────────

  _drawBlitzTimer(ctx, cw, ch) {
    const totalTime = this.mode === 'sprint' ? SPRINT_TIME : MARATHON_TIME;
    const remaining = Math.ceil(this._timerRemaining);
    const pct = this._timerRemaining / totalTime;
    const isUrgent = remaining <= (this.mode === 'sprint' ? 10 : 20);
    const modeLabel = this.mode === 'sprint' ? '30s' : '2min';

    const bw = 220, bh = 48;
    const bx = (cw - bw) / 2, by = 7;

    // Background
    ctx.fillStyle = isUrgent ? 'rgba(127,29,29,0.9)' : 'rgba(6,11,24,0.85)';
    this._rr(ctx, bx, by, bw, bh, 10);
    ctx.fill();
    ctx.strokeStyle = isUrgent ? '#ef4444' : '#334155'; ctx.lineWidth = 2;
    this._rr(ctx, bx, by, bw, bh, 10);
    ctx.stroke();

    // Bar
    ctx.fillStyle = isUrgent ? '#ef4444' : '#22d3ee';
    this._rr(ctx, bx + 4, by + bh - 10, Math.max(0, (bw - 8) * pct), 6, 3);
    ctx.fill();

    // Time text
    const m = Math.floor(remaining / 60);
    const s = (remaining % 60).toString().padStart(2, '0');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `bold ${isUrgent ? 24 : 20}px Rajdhani, sans-serif`;
    ctx.fillStyle = isUrgent ? '#fca5a5' : '#fff';
    if (isUrgent && Math.floor(this._t * 2) % 2 === 0) {
      ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 12;
    }
    ctx.fillText(`${modeLabel} — ${m}:${s}`, cw / 2, by + 22);
    ctx.shadowBlur = 0;
  }

  // ── Combo Popup ─────────────────────────────────────────

  _drawComboPopup(ctx, cw, ch) {
    if (this._comboPopTimer <= 0) return;
    const al = Math.min(1, this._comboPopTimer / 0.5);
    const y = ch * 0.38 - (1 - al) * 30;
    ctx.globalAlpha = al;
    ctx.textAlign = 'center';
    ctx.font = 'bold 38px Rajdhani, sans-serif';
    ctx.fillStyle = '#fbbf24';
    ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = 20;
    ctx.fillText(this._comboPopText, cw / 2, y);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  // ── Touch Controls ──────────────────────────────────────

  _attachTouch() {
    const c = this.canvas;
    c.addEventListener('touchstart', e => {
      const t = e.changedTouches[0];
      if (t.clientX < c.clientWidth * 0.5) {
        this._touch.active = true; this._touch.id = t.identifier;
        this._touch.startX = t.clientX; this._touch.startY = t.clientY;
        this._touch.dx = 0; this._touch.dy = 0;
      }
    }, { passive: true });
    c.addEventListener('touchmove', e => {
      for (const t of e.changedTouches) {
        if (t.identifier === this._touch.id) {
          const dx = t.clientX - this._touch.startX, dy = t.clientY - this._touch.startY;
          const len = Math.hypot(dx, dy) || 1;
          this._touch.dx = len > 12 ? dx / len : 0;
          this._touch.dy = len > 12 ? dy / len : 0;
        }
      }
    }, { passive: true });
    c.addEventListener('touchend', e => {
      for (const t of e.changedTouches) {
        if (t.identifier === this._touch.id) {
          this._touch.active = false; this._touch.dx = 0; this._touch.dy = 0;
          const k = this.player._keys;
          k['ArrowLeft'] = k['ArrowRight'] = k['ArrowUp'] = k['ArrowDown'] = false;
        }
      }
    }, { passive: true });
    c.addEventListener('touchstart', e => {
      if (e.changedTouches[0].clientX >= c.clientWidth * 0.6) this.player._tryAbility?.();
    }, { passive: true });
  }

  _drawTouchControls(ctx, cw, ch) {
    if (!('ontouchstart' in window)) return;
    const cx = 90, cy = ch - 90, r = 60;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI*2);
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 2; ctx.stroke();
    if (this._touch.active) {
      ctx.beginPath(); ctx.arc(cx + this._touch.dx * 25, cy + this._touch.dy * 25, 22, 0, Math.PI*2);
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(cx, cy, 22, 0, Math.PI*2);
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill();
    }
    const ax = cw - 80, ay = ch - 80;
    ctx.beginPath(); ctx.arc(ax, ay, 40, 0, Math.PI*2);
    ctx.fillStyle = this.player.abilityCooldown > 0 ? 'rgba(100,100,100,0.3)' : 'rgba(124,58,237,0.4)'; ctx.fill();
    ctx.strokeStyle = this.player.abilityCooldown > 0 ? '#4b5563' : '#a78bfa'; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '22px serif'; ctx.fillText(this.player.char.ability.icon, ax, ay - 4);
    ctx.font = '9px Inter'; ctx.fillStyle = '#a78bfa'; ctx.fillText('ABILITY', ax, ay + 18);
  }

  // ── Helpers ─────────────────────────────────────────────

  _rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  // ── Score / Events ──────────────────────────────────────

  _onScore(entity, pts) {
    this.scores[entity.char.id] = (this.scores[entity.char.id] || 0) + pts;

    // Combo system (player only)
    if (entity.isHuman) {
      const now = this._t;
      if (now - this._lastScoreTime < COMBO_WINDOW) {
        this._comboCount++;
        if (this._comboCount >= 3) {
          // 3-chain: bonus point
          entity.score++;
          this.scores[entity.char.id]++;
          this._comboPopText = `🔥 TRIPLE COMBO! +BONUS!`;
          this._shake(12, 0.5);
        } else {
          this._comboPopText = `✨ COMBO x${this._comboCount + 1}!`;
        }
        this._comboPopTimer = 2.0;
      } else {
        this._comboCount = 0;
      }
      this._lastScoreTime = now;
      this._shake(5, 0.25);
    }

    window.dispatchEvent(new CustomEvent('game:score', {
      detail: { entity, pts, scores: { ...this.scores } },
    }));

    // No win-score cap — both modes are purely timed
  }

  _onPowerUp(entity, type) {
    if (entity.isHuman) {
      window.dispatchEvent(new CustomEvent('game:powerup', { detail: { type } }));
      this._shake(4, 0.2);
    }
  }

  _onChaosEvent(event, type) {
    if (type === 'start') this._shake(10, 0.4);
    window.dispatchEvent(new CustomEvent('chaos:change', { detail: { event, type } }));
  }

  _endBlitz() {
    if (!this.running) return;
    const winner = [...this.allEntities].sort((a, b) => b.score - a.score)[0];
    this._endGame(winner);
  }

  _endGame(winner) {
    this.running = false;
    cancelAnimationFrame(this._raf);
    this.player.detachInput();

    const board = this.allEntities.map(e => ({ char: e.char, score: e.score })).sort((a, b) => b.score - a.score);
    const playerPos = board.findIndex(r => r.char.id === this.player.char.id) + 1;

    setTimeout(() => {
      this.onEnd({
        winner: winner.char,
        playerPosition: playerPos,
        playerScore: this.player.score,
        leaderboard: board,
        time: this._t,
        mode: this.mode,
      });
    }, 600);
  }

  _dispatchHUD() {
    window.dispatchEvent(new CustomEvent('game:hud', {
      detail: {
        playerScore:     this.player.score,
        piecesHeld:      this.player.piecesHeld,
        cooldownPct:     this.player.cooldownPct,
        winScore:        WIN_SCORE,
        elapsedS:        this._t,
        scores:          this.allEntities.map(e => ({ char: e.char, score: e.score })),
        activeEvent:     this.chaos.active,
        nextEventIn:     this.chaos.nextEventIn,
        currentZone:     this.player.currentZone,
        doubleScore:     this.expSys.doubleScore || this.player.nextDoubleScore,
        abilityActive:   this.player.abilityActive,
        cooldownRemain:  this.player.abilityCooldown,
        mode:            this.mode,
        blitzRemaining:  this._timerRemaining,
        comboCount:      this._comboCount,
        magnetActive:    (this.player.magnetTimer || 0) > 0,
        shieldActive:    this.player.immuneToChaos,
      },
    }));
  }
}
