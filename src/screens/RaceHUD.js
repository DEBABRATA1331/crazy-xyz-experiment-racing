import { getPortraitSrc } from '../data/characters.js';

export class RaceHUD {
  constructor(playerChar, mode = 'classic') {
    this.char  = playerChar;
    this.mode  = mode;
    this.el    = null;
    this._onHUD     = this._handleHUD.bind(this);
    this._onScore   = this._handleScore.bind(this);
    this._onPowerup = this._handlePowerUp.bind(this);
    this._lastScore = -1;
    this._puTimer   = null;
  }

  mount(container) {
    const isSprint = this.mode === 'sprint';
    this.el = document.createElement('div');
    this.el.id = 'race-hud';
    this.el.innerHTML = `
      <!-- Top strip -->
      <div class="hud-top">
        <div class="hud-zone" id="hud-zone">— Between Zones —</div>
        <div class="hud-center">
          ${isSprint
            ? `<div class="hud-mode-badge sprint-mode-badge">SPRINT — 30s</div>`
            : `<div class="hud-mode-badge marathon-mode-badge">MARATHON — 2min</div>`
          }
          <div class="hud-score-row" id="hud-score-row"></div>
        </div>
        <div class="hud-timer-wrap">
          <div class="hud-timer-label">TIME LEFT</div>
          <div class="hud-timer" id="hud-timer">0:00</div>
        </div>
      </div>

      <!-- Leaderboard -->
      <div class="hud-board" id="hud-board"></div>

      <!-- Bottom-left: parts + ability -->
      <div class="hud-bottom-left">
        <!-- Character portrait + info -->
        <div class="hud-char-badge" style="border-color:${this.char.color}; background:${this.char.color}18">
          <img
            class="hud-portrait-img"
            src="${getPortraitSrc(this.char.id)}"
            alt="${this.char.name}"
            onerror="this.style.display='none'"
          />
          <div class="hud-char-info">
            <div class="hud-char-name" style="color:${this.char.accentColor}">${this.char.name.split(' ')[0]}</div>
            <div class="hud-char-role">${this.char.shortRole}</div>
            ${isSprint ? '<div class="hud-combo" id="hud-combo"></div>' : '<div class="hud-combo" id="hud-combo"></div>'}
          </div>
        </div>

        <!-- Parts held -->
        <div class="hud-parts">
          <div class="hud-parts-label">PARTS HELD</div>
          <div class="hud-parts-icons">
            <span class="part-dot empty" id="pd-0"></span>
            <span class="part-dot empty" id="pd-1"></span>
            <span class="part-dot empty" id="pd-2"></span>
          </div>
          <div class="hud-parts-hint" id="hud-parts-hint">Collect 3 then reach 🧪</div>
        </div>

        <!-- Ability ring -->
        <div class="hud-ability-wrap">
          <div class="hud-ability-ring" id="ability-ring">
            <svg width="56" height="56" viewBox="0 0 56 56">
              <circle cx="28" cy="28" r="24" fill="none" stroke="#ffffff18" stroke-width="4"/>
              <circle cx="28" cy="28" r="24" fill="none" stroke="${this.char.color}" stroke-width="4"
                stroke-dasharray="151" stroke-dashoffset="151" id="ability-arc"
                stroke-linecap="round" transform="rotate(-90 28 28)"/>
            </svg>
            <span class="ability-emoji">${this.char.ability.icon}</span>
          </div>
          <div class="hud-ability-info">
            <div class="hud-ability-name">${this.char.ability.name}</div>
            <div class="hud-ability-hint" id="ability-hint">SPACE</div>
          </div>
        </div>
      </div>

      <!-- Active status badges (top-right below board) -->
      <div class="hud-status-col" id="hud-status-col"></div>

      <!-- Power-up toast -->
      <div class="pu-toast hidden" id="pu-toast"></div>

      <!-- Score flash -->
      <div class="score-pop hidden" id="score-pop">+1 🧪</div>

      <!-- Double-score badge -->
      <div class="double-badge hidden" id="double-badge">🎥 2× POINTS ACTIVE!</div>
    `;
    container.appendChild(this.el);

    window.addEventListener('game:hud',     this._onHUD);
    window.addEventListener('game:score',   this._onScore);
    window.addEventListener('game:powerup', this._onPowerup);
  }

  _handleHUD(e) {
    const d = e.detail;

    // Zone
    const zEl = document.getElementById('hud-zone');
    if (zEl) zEl.textContent = d.currentZone?.name || '— Between Zones —';

    // Timer
    const tEl = document.getElementById('hud-timer');
    if (tEl) {
      const rem = Math.max(0, Math.ceil(d.blitzRemaining || 0));
      tEl.textContent = this._fmt(rem);
      tEl.style.color = rem <= (this.mode === 'sprint' ? 10 : 20) ? '#f87171' : '#22d3ee';
    }

    // Parts
    for (let i = 0; i < 3; i++) {
      const dot = document.getElementById(`pd-${i}`);
      if (!dot) continue;
      dot.classList.toggle('filled', i < d.piecesHeld);
      dot.classList.toggle('empty',  i >= d.piecesHeld);
      dot.classList.toggle('ready',  d.piecesHeld >= 3);
    }
    const hint = document.getElementById('hud-parts-hint');
    if (hint) hint.textContent = d.piecesHeld >= 3 ? '✅ Go to 🧪 trigger now!' : `Need ${3 - d.piecesHeld} more part(s)`;

    // Score pips (classic)
    const sl = document.getElementById('hud-score-row');
    if (sl && d.playerScore !== this._lastScore) {
      this._lastScore = d.playerScore;
      sl.innerHTML = '';
      for (let i = 0; i < d.winScore; i++) {
        const pip = document.createElement('div');
        pip.className = 'score-pip' + (i < d.playerScore ? ' done' : '');
        pip.style.setProperty('--c', this.char.color);
        sl.appendChild(pip);
      }
    }

    // Leaderboard
    const board = document.getElementById('hud-board');
    if (board && d.scores) {
      const sorted = [...d.scores].sort((a, b) => b.score - a.score);
      board.innerHTML = sorted.map((s, i) => `
        <div class="board-row ${s.char.id === this.char.id ? 'board-me' : ''}">
          <span class="board-pos">${i + 1}</span>
          <span class="board-emoji">${s.char.emoji}</span>
          <span class="board-name">${s.char.name.split(' ')[0]}</span>
          <span class="board-score" style="color:${s.char.color}">${s.score}</span>
        </div>
      `).join('');
    }

    // Ability arc
    const arc = document.getElementById('ability-arc');
    if (arc) arc.setAttribute('stroke-dashoffset', (151 - d.cooldownPct * 151).toFixed(1));
    const aHint = document.getElementById('ability-hint');
    if (aHint) aHint.textContent = d.cooldownRemain > 0 ? `${Math.ceil(d.cooldownRemain)}s` : 'SPACE';

    // Double score
    const db = document.getElementById('double-badge');
    if (db) db.classList.toggle('hidden', !d.doubleScore);

    // Combo (blitz)
    const combo = document.getElementById('hud-combo');
    if (combo) {
      combo.textContent = d.comboCount >= 2 ? `🔥 COMBO x${d.comboCount}` : '';
      combo.style.display = d.comboCount >= 2 ? 'block' : 'none';
    }

    // Status badges
    const sc = document.getElementById('hud-status-col');
    if (sc) {
      const badges = [];
      if (d.magnetActive)  badges.push(`<div class="status-badge magnet-badge">🧲 MAGNET</div>`);
      if (d.shieldActive)  badges.push(`<div class="status-badge shield-badge">🛡️ SHIELD</div>`);
      if (d.doubleScore)   badges.push(`<div class="status-badge double-badge-sm">💎 2×</div>`);
      sc.innerHTML = badges.join('');
    }
  }

  _handleScore(e) {
    const { entity, pts } = e.detail;
    if (entity.isHuman) {
      const pop = document.getElementById('score-pop');
      if (pop) {
        pop.textContent = pts === 2 ? '+2 🧪 DOUBLE!' : '+1 🧪';
        pop.classList.remove('hidden', 'pop-anim');
        void pop.offsetWidth;
        pop.classList.add('pop-anim');
        setTimeout(() => pop.classList.add('hidden'), 1600);
      }
    }
  }

  _handlePowerUp(e) {
    const { type } = e.detail;
    const toast = document.getElementById('pu-toast');
    if (!toast) return;
    clearTimeout(this._puTimer);
    toast.innerHTML = `${type.emoji} <strong>${type.label}</strong> — ${type.desc}`;
    toast.className = 'pu-toast show';
    this._puTimer = setTimeout(() => { toast.className = 'pu-toast hidden'; }, 2800);
  }

  _fmt(secs) {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  unmount() {
    window.removeEventListener('game:hud',     this._onHUD);
    window.removeEventListener('game:score',   this._onScore);
    window.removeEventListener('game:powerup', this._onPowerup);
    this.el?.remove(); this.el = null;
  }
}
