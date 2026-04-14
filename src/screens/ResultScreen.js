import { getPortraitSrc } from '../data/characters.js';

export class ResultScreen {
  /**
   * @param {object} result
   * @param {object} playerChar
   * @param {Function} onRestart   - same mode
   * @param {Function} onHome
   * @param {Function} onChangeMode
   */
  constructor(result, playerChar, onRestart, onHome, onChangeMode) {
    this.result      = result;
    this.char        = playerChar;
    this.onRestart   = onRestart;
    this.onHome      = onHome;
    this.onChangeMode = onChangeMode;
    this.el = null;
  }

  mount(container) {
    const { playerPosition, playerScore, leaderboard, time, winner, mode } = this.result;
    const isWin    = playerPosition === 1;
    const medal    = ['1st','2nd','3rd'][playerPosition - 1] || `#${playerPosition}`;
    const headline = isWin ? 'EXPERIMENT SUCCESS!' : playerPosition <= 3 ? 'PODIUM FINISH!' : 'EXPERIMENT DONE!';
    const timeStr  = this._fmt(time);
    const modeLabel = mode === 'sprint' ? 'SPRINT 30s' : 'MARATHON 2min';

    this.el = document.createElement('div');
    this.el.id = 'result-screen';
    this.el.innerHTML = `
      <div class="res-bg" style="--acc:${this.char.color}">
        <div class="res-particles" id="res-particles"></div>
        <div class="res-card">
          <div class="res-header-row">
            <div class="res-brand">🎬 Crazy XYZ Studio, Alwar</div>
            <div class="res-mode-pill">${modeLabel}</div>
          </div>

          <div class="res-portrait-row">
            <div class="res-portrait-wrap" style="border-color:${this.char.color}; box-shadow:0 0 30px ${this.char.color}55">
              <img
                id="res-portrait"
                src="${getPortraitSrc(this.char.id)}"
                alt="${this.char.name}"
                style="width:100%;height:100%;object-fit:cover;border-radius:50%;"
                onerror="this.style.display='none'"
              />
            </div>
            <div class="res-title-block">
              <div class="res-medal">${medal}</div>
              <h1 class="res-headline ${isWin ? 'win-glow' : ''}">${headline}</h1>
              <div class="res-racer" style="color:${this.char.accentColor}">
                ${this.char.emoji} ${this.char.name} · ${this.char.role}
              </div>
            </div>
          </div>

          <div class="res-stats">
            <div class="res-stat">
              <div class="res-val">${playerPosition}<sup>${this._ord(playerPosition)}</sup></div>
              <div class="res-lbl">PLACE</div>
            </div>
            <div class="res-stat">
              <div class="res-val">${playerScore}</div>
              <div class="res-lbl">EXPERIMENTS</div>
            </div>
            <div class="res-stat">
              <div class="res-val">${timeStr}</div>
              <div class="res-lbl">${mode === 'blitz' ? 'SURVIVED' : 'TOTAL TIME'}</div>
            </div>
          </div>

          <!-- Leaderboard with portrait thumbnails -->
          <div class="res-leaderboard">
            <div class="res-lb-title">CREW LEADERBOARD</div>
            <div id="res-lb-rows">
              ${leaderboard.map((r, i) => `
                <div class="res-lb-row ${r.char.id === this.char.id ? 'lb-me' : ''}" data-charid="${r.char.id}">
                  <span class="lb-pos">${['1','2','3'][i] || i + 1}</span>
                  <img
                    class="lb-portrait"
                    src="${getPortraitSrc(r.char.id)}"
                    alt="${r.char.name}"
                    width="28" height="28"
                    style="border-radius:50%;object-fit:cover;flex-shrink:0;"
                    onerror="this.style.display='none'"
                  />
                  <span class="lb-name" style="color:${r.char.color}">${r.char.name.split(' ')[0]}</span>
                  <span class="lb-score">${r.score} exp</span>
                  ${r.char.id === winner.id ? '<span class="lb-winner-tag">WINNER</span>' : ''}
                </div>
              `).join('')}
            </div>
          </div>

          <div class="res-quote">"${this.char.bio}"</div>

          <div class="res-actions">
            <button id="res-again"    class="btn-primary btn-glow">🔄 Play Again</button>
            <button id="res-mode"     class="btn-secondary">⚡ Change Mode</button>
            <button id="res-crew"     class="btn-secondary">👥 Change Character</button>
            <button id="res-home"     class="btn-secondary">🏠 Main Menu</button>
          </div>
        </div>
      </div>
    `;
    container.appendChild(this.el);

    if (isWin) this._confetti();

    document.getElementById('res-again').addEventListener('click', () => { this._leave(() => this.onRestart()); });
    document.getElementById('res-mode').addEventListener('click',  () => { this._leave(() => this.onChangeMode()); });
    document.getElementById('res-crew').addEventListener('click',  () => { this._leave(() => window.dispatchEvent(new CustomEvent('nav:charselect'))); });
    document.getElementById('res-home').addEventListener('click',  () => { this._leave(() => this.onHome()); });
  }


  _leave(cb) {
    this.el.classList.add('fade-out');
    setTimeout(cb, 350);
  }

  _fmt(secs) {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  _ord(n) {
    const s = ['th','st','nd','rd'], v = n % 100;
    return s[(v - 20) % 10] || s[v] || s[0];
  }

  _confetti() {
    const c = document.getElementById('res-particles');
    const cols = ['#f59e0b','#ec4899','#dc2626','#0891b2','#7c3aed','#059669','#4ade80','#fbbf24'];
    for (let i = 0; i < 80; i++) {
      const el = document.createElement('div');
      el.className = 'confetti-piece';
      el.style.cssText = `
        left:${Math.random()*100}%;
        background:${cols[Math.floor(Math.random()*cols.length)]};
        animation-delay:${Math.random()*1.5}s;
        animation-duration:${1.2+Math.random()*1.5}s;
        width:${5+Math.random()*8}px; height:${5+Math.random()*8}px;
        border-radius:${Math.random()>0.5?'50%':'2px'};
      `;
      c.appendChild(el);
    }
  }

  unmount() { this.el?.remove(); this.el = null; }
}
