import { CHARACTERS, getPortraitSrc } from '../data/characters.js';

export class HomeScreen {
  constructor(onPlay) {
    this.onPlay = onPlay;
    this.el = null;
  }

  mount(container) {
    this.el = document.createElement('div');
    this.el.id = 'home-screen';

    // Tools used by Crazy XYZ
    const tools = [
      { name: 'GoPro Hero 12', desc: 'Action Camera' },
      { name: 'DJI Mini 4 Pro', desc: 'Drone' },
      { name: 'Sony ZV-E10', desc: 'Vlog Camera' },
      { name: 'RODE Wireless GO', desc: 'Mic' },
      { name: 'DJI OM 6', desc: 'Gimbal' },
      { name: 'Aputure 600d', desc: 'Studio Light' },
    ];

    this.el.innerHTML = `
      <div class="home-bg">
        <div class="home-atmospheric"></div>

        <div class="home-content">
          <!-- Brand Header -->
          <div class="brand-tag">Crazy XYZ presents</div>
          <div class="game-logo">
            <div class="logo-top">EXPERIMENT</div>
            <div class="logo-bottom">CHAOS</div>
            <div class="logo-sub">A Top-Down Studio Madness Game · Alwar, Rajasthan</div>
          </div>

          <!-- CTA -->
          <div class="home-cta">
            <button id="btn-play" class="btn-primary btn-xl btn-glow" aria-label="Start Game">
              Start Experiment
            </button>
            <div class="controls-hint">
              <span class="hint-chip">WASD / Arrow Keys to Move</span>
              <span class="hint-chip">SPACE for Special Ability</span>
              <span class="hint-chip">Mobile: Swipe to Move</span>
            </div>
          </div>

          <!-- Crew row -->
          <div class="crew-section">
            <div class="crew-label">THE CREW</div>
            <div class="crew-row" id="crew-row-portraits">
              ${CHARACTERS.map(ch => `
                <div class="crew-avatar" title="${ch.name} — ${ch.role}">
                  <img
                    class="crew-avatar-img"
                    src="${getPortraitSrc(ch.id)}"
                    alt="${ch.name}"
                    style="border-color:${ch.color}"
                    onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"
                  />
                  <div class="crew-avatar-fallback" style="display:none;background:${ch.color};border-color:${ch.color}">${ch.name[0]}</div>
                  <div class="crew-avatar-name">${ch.name.split(' ')[0]}</div>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Studio zones -->
          <div class="zones-preview">
            <div class="zone-chip" style="--z:#f59e0b">House</div>
            <div class="zone-chip" style="--z:#a78bfa">Sub Studio</div>
            <div class="zone-chip" style="--z:#fb923c">Workshop</div>
            <div class="zone-chip" style="--z:#2dd4bf">Indoor Lab</div>
            <div class="zone-chip" style="--z:#4ade80">Outdoor Ground</div>
          </div>

          <!-- Tools used -->
          <div class="tools-section">
            <div class="tools-label">TOOLS FEATURED IN THIS GAME</div>
            <div class="tools-row">
              ${tools.map(t => `
                <div class="tool-chip">
                  <span class="tool-name">${t.name}</span>
                  <span class="tool-desc">${t.desc}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
    container.appendChild(this.el);

    document.getElementById('btn-play').addEventListener('click', () => {
      this.el.classList.add('fade-out');
      setTimeout(() => this.onPlay(), 380);
    });
  }

  unmount() { this.el?.remove(); this.el = null; }
}
