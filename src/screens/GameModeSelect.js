export class GameModeSelect {
  /**
   * @param {object} playerChar
   * @param {(mode: 'sprint'|'marathon') => void} onSelect
   */
  constructor(playerChar, onSelect) {
    this.char = playerChar;
    this.onSelect = onSelect;
    this.el = null;
  }

  mount(container) {
    this.el = document.createElement('div');
    this.el.id = 'mode-select';
    this.el.innerHTML = `
      <div class="mode-bg">
        <div class="mode-header">
          <div class="mode-brand">Crazy XYZ Studio — Alwar, Rajasthan</div>
          <h1 class="mode-title">CHOOSE GAME MODE</h1>
          <div class="mode-crew-badge" style="border-color:${this.char.color}; color:${this.char.accentColor}">
            Playing as ${this.char.name}
          </div>
        </div>

        <div class="mode-cards">
          <!-- Sprint Mode (30s) -->
          <div class="mode-card" id="mode-sprint">
            <div class="mode-card-icon mode-icon-sprint">30s</div>
            <div class="mode-card-title">SPRINT</div>
            <div class="mode-card-sub">30 Seconds — Highest Score Wins</div>
            <div class="mode-card-details">
              <div class="mode-detail"><span class="mode-detail-dot"></span>Ultra fast-paced action</div>
              <div class="mode-detail"><span class="mode-detail-dot"></span>Collect 3 parts, trigger experiment</div>
              <div class="mode-detail"><span class="mode-detail-dot"></span>Chaos events every 5–10s</div>
              <div class="mode-detail"><span class="mode-detail-dot"></span>Most experiments in 30s wins</div>
            </div>
            <div class="mode-card-badge sprint-badge">QUICK MATCH</div>
            <button class="btn-primary btn-glow mode-btn" id="btn-sprint">
              Play Sprint — 30s
            </button>
          </div>

          <!-- Marathon Mode (2 min) -->
          <div class="mode-card marathon-card" id="mode-marathon">
            <div class="mode-card-icon mode-icon-marathon">2:00</div>
            <div class="mode-card-title">MARATHON</div>
            <div class="mode-card-sub">2 Minutes — Most Experiments Wins</div>
            <div class="mode-card-details">
              <div class="mode-detail"><span class="mode-detail-dot marathon-dot"></span>Full experiment chaos experience</div>
              <div class="mode-detail"><span class="mode-detail-dot marathon-dot"></span>Power-ups spawn on the map</div>
              <div class="mode-detail"><span class="mode-detail-dot marathon-dot"></span>Combos give bonus points</div>
              <div class="mode-detail"><span class="mode-detail-dot marathon-dot"></span>All 5 studio zones active</div>
            </div>
            <div class="mode-card-badge marathon-badge">RECOMMENDED</div>
            <button class="btn-primary marathon-btn mode-btn" id="btn-marathon">
              Play Marathon — 2min
            </button>
          </div>
        </div>

        <!-- Rules Panel -->
        <div class="mode-rules">
          <div class="mode-rules-title">HOW TO PLAY</div>
          <div class="mode-rules-grid">
            <div class="rule-item">
              <div class="rule-num">1</div>
              <div class="rule-text">Collect <strong>3 experiment parts</strong> scattered across the studio zones</div>
            </div>
            <div class="rule-item">
              <div class="rule-num">2</div>
              <div class="rule-text">Walk into any <strong>glowing trigger circle</strong> to start the experiment and score +1</div>
            </div>
            <div class="rule-item">
              <div class="rule-num">3</div>
              <div class="rule-text">Avoid <strong>chaos events</strong> — explosions, electric fields, magnets!</div>
            </div>
            <div class="rule-item">
              <div class="rule-num">4</div>
              <div class="rule-text">Press <strong>SPACE</strong> (or tap right side on mobile) to activate your special ability</div>
            </div>
            <div class="rule-item" style="border-left-color: #ef4444;">
              <div class="rule-num" style="background:#ef4444; color:#fff;">5</div>
              <div class="rule-text">Collect power-ups like <strong>🩴 Chappal Hit</strong> to attack rivals and send them to spawn!</div>
            </div>
          </div>
        </div>

        <button id="mode-back" class="btn-secondary mode-back-btn">← Change Character</button>
      </div>
    `;
    container.appendChild(this.el);
    this.el.classList.add('fade-in-screen');

    document.getElementById('btn-sprint').addEventListener('click', () => {
      this._pick('sprint');
    });
    document.getElementById('btn-marathon').addEventListener('click', () => {
      this._pick('marathon');
    });
    document.getElementById('mode-back').addEventListener('click', () => {
      this.el.classList.add('fade-out');
      setTimeout(() => window.dispatchEvent(new CustomEvent('nav:charselect')), 350);
    });
  }

  _pick(mode) {
    this.el.classList.add('fade-out');
    setTimeout(() => this.onSelect(mode), 350);
  }

  unmount() { this.el?.remove(); this.el = null; }
}
