import { CHARACTERS, getPortraitSrc } from '../data/characters.js';

export class CharacterSelect {
  constructor(onSelect) {
    this.onSelect = onSelect;
    this.selected = CHARACTERS[0];
    this.el = null;
  }

  mount(container) {
    this.el = document.createElement('div');
    this.el.id = 'char-select';
    this.el.innerHTML = `
      <div class="cs-wrap">
        <div class="cs-header">
          <div class="cs-brand">Crazy XYZ — Alwar, Rajasthan</div>
          <h1 class="cs-title">PICK YOUR CREW MEMBER</h1>
          <p class="cs-sub">Real team members, unique abilities. Choose wisely.</p>
        </div>

        <div class="cs-body">
          <div class="cs-grid" id="cs-grid"></div>
          <div class="cs-detail" id="cs-detail"></div>
        </div>

        <div class="cs-footer">
          <button id="cs-back" class="btn-secondary">← Back</button>
          <button id="cs-go"   class="btn-primary btn-glow">Choose Mode →</button>
        </div>
      </div>
    `;
    container.appendChild(this.el);

    this._buildGrid();
    this._renderDetail(this.selected);

    document.getElementById('cs-back').addEventListener('click', () => {
      this.el.classList.add('fade-out');
      setTimeout(() => window.dispatchEvent(new CustomEvent('nav:home')), 350);
    });
    document.getElementById('cs-go').addEventListener('click', () => {
      this.el.classList.add('fade-out');
      setTimeout(() => this.onSelect(this.selected), 350);
    });
  }

  _buildGrid() {
    const grid = document.getElementById('cs-grid');
    for (const ch of CHARACTERS) {
      const card = document.createElement('div');
      card.className = 'cs-card' + (ch.id === this.selected.id ? ' active' : '');
      card.dataset.id = ch.id;

      card.innerHTML = `
        <div class="cs-card-top" style="border-top:3px solid ${ch.color}">
          <div class="cs-portrait-wrap" style="border-color:${ch.color}; box-shadow:0 0 12px ${ch.color}55">
            <img
              class="cs-portrait-img"
              src="${getPortraitSrc(ch.id)}"
              alt="${ch.name}"
              onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"
            />
            <div class="cs-portrait-fallback" style="display:none;background:${ch.color}22;color:${ch.color}">${ch.name[0]}</div>
          </div>
          <span class="cs-card-name">${ch.name.split(' ')[0]}</span>
          <span class="cs-card-role" style="color:${ch.color}">${ch.shortRole}</span>
        </div>
        <div class="cs-card-ability">${ch.ability.name}</div>
        <div class="cs-card-bars">
          ${this._bar('SPD', ch.stats.speed,  ch.color)}
          ${this._bar('LCK', ch.stats.luck,   ch.color)}
          ${this._bar('CHO', ch.stats.chaos,  ch.color)}
        </div>
      `;
      card.addEventListener('click', () => {
        document.querySelectorAll('.cs-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        this.selected = ch;
        this._renderDetail(ch);
      });
      grid.appendChild(card);
    }
  }

  _bar(label, val, color) {
    return `
      <div class="bar-row">
        <span class="bar-label">${label}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${val*10}%;background:${color}"></div></div>
        <span class="bar-num">${val}</span>
      </div>`;
  }

  _renderDetail(ch) {
    const det = document.getElementById('cs-detail');
    det.innerHTML = `
      <div class="det-portrait-wrap" style="border-color:${ch.color}; box-shadow:0 0 30px ${ch.color}44">
        <img
          class="det-portrait-img"
          src="${getPortraitSrc(ch.id)}"
          alt="${ch.name}"
          onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"
        />
        <div class="det-portrait-fallback" style="display:none;background:${ch.color}22;color:${ch.color}">${ch.name[0]}</div>
      </div>
      <div class="det-info">
        <div class="det-name" style="color:${ch.accentColor}">${ch.name}</div>
        <div class="det-role">${ch.role}</div>
        <p class="det-bio">${ch.bio}</p>
        <div class="det-ability" style="border-color:${ch.color}">
          <div class="det-ability-name">${ch.ability.icon} ${ch.ability.name}</div>
          <div class="det-ability-desc">${ch.ability.desc}</div>
          <div class="det-ability-cd">${ch.ability.cooldown}s cooldown · SPACE to activate</div>
        </div>
        <div class="det-stats">
          ${this._detBar('Speed', ch.stats.speed, ch.color)}
          ${this._detBar('Luck', ch.stats.luck, ch.color)}
          ${this._detBar('Chaos', ch.stats.chaos, ch.color)}
        </div>
      </div>
    `;
  }

  _detBar(label, val, color) {
    return `
      <div class="det-bar-row">
        <span class="det-bar-label">${label}</span>
        <div class="det-bar-track"><div class="det-bar-fill" style="width:${val * 10}%;background:${color}"></div></div>
        <span class="det-bar-num">${val}</span>
      </div>`;
  }

  unmount() { this.el?.remove(); this.el = null; }
}
