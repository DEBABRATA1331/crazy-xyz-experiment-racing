// ────────────────────────────────────────────────────────────
//  main.js  –  Screen router + bootstrap
// ────────────────────────────────────────────────────────────
import './style.css';
import { HomeScreen }       from './screens/HomeScreen.js';
import { CharacterSelect }  from './screens/CharacterSelect.js';
import { GameModeSelect }   from './screens/GameModeSelect.js';
import { RaceHUD }          from './screens/RaceHUD.js';
import { ResultScreen }     from './screens/ResultScreen.js';
import { GameLoop }         from './game/GameLoop.js';
import { AudioManager }     from './audio/AudioManager.js';

const root  = document.getElementById('app');
const audio = new AudioManager();

let selectedChar = null;
let selectedMode = 'marathon';
let currentScreen = null;
let currentHUD    = null;
let currentGame   = null;

function clearRoot() {
  currentScreen?.unmount?.();
  currentHUD?.unmount?.();
  currentGame?.stop?.();
  currentScreen = currentHUD = currentGame = null;
  while (root.firstChild) root.removeChild(root.firstChild);
}

// ── Screens ─────────────────────────────────────────────────

function showHome() {
  clearRoot();
  const s = new HomeScreen(() => showCharSelect());
  s.mount(root);
  currentScreen = s;
}

function showCharSelect() {
  clearRoot();
  const s = new CharacterSelect((ch) => {
    selectedChar = ch;
    showModeSelect(ch);
  });
  s.mount(root);
  currentScreen = s;
}

function showModeSelect(char) {
  clearRoot();
  const s = new GameModeSelect(char, (mode) => {
    selectedMode = mode;
    startGame(char, mode);
  });
  s.mount(root);
  currentScreen = s;
}

function startGame(char, mode) {
  clearRoot();
  audio._getCtx?.();

  // Canvas
  const canvas = document.createElement('canvas');
  canvas.id = 'game-canvas';
  canvas.style.cssText = 'position:fixed;top:0;left:0;display:block;';
  root.appendChild(canvas);

  // HUD overlay
  const hudWrap = document.createElement('div');
  hudWrap.id = 'hud-wrap';
  hudWrap.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:10;';
  root.appendChild(hudWrap);

  const hud = new RaceHUD(char, mode);
  hud.mount(hudWrap);
  currentHUD = hud;

  // Mute btn
  const muteBtn = document.createElement('button');
  muteBtn.className = 'btn-mute';
  muteBtn.textContent = '🔊';
  muteBtn.style.pointerEvents = 'all';
  muteBtn.addEventListener('click', () => { muteBtn.textContent = audio.toggleMute() ? '🔇' : '🔊'; });
  hudWrap.appendChild(muteBtn);

  // Countdown
  let count = 3;
  const countEl = document.createElement('div');
  countEl.className = 'countdown-overlay';
  hudWrap.appendChild(countEl);

  const tick = () => {
    if (count > 0) {
      countEl.textContent = count;
      countEl.classList.add('count-pop');
      setTimeout(() => countEl.classList.remove('count-pop'), 350);
      audio.countdownBeep?.(false);
      count--;
      setTimeout(tick, 1000);
    } else {
      countEl.textContent = mode === 'sprint' ? 'GO!' : 'GO!';
      countEl.classList.add('count-pop');
      audio.countdownBeep?.(true);
      setTimeout(() => countEl.remove(), 900);

      const game = new GameLoop(canvas, char, mode, (result) => showResult(result, char));
      game.start();
      audio.startEngine?.();
      currentGame = game;

      window.addEventListener('game:hud',     (e) => audio.updateEngine?.(e.detail.piecesHeld / 3));
      window.addEventListener('game:score',   (e) => { if (e.detail.entity.isHuman) audio.lapComplete?.(); });
      window.addEventListener('player:ability', () => audio.abilityActivate?.());
      window.addEventListener('chaos:start',  (e) => audio.beep?.(e.detail.soundFreq, 0.25, 'square', 0.3));
      window.addEventListener('game:powerup', () => audio.beep?.(880, 0.15, 'sine', 0.18));
    }
  };
  tick();
}

function showResult(result, char) {
  clearRoot();
  audio.stopEngine?.();
  audio.raceFinish?.();

  const s = new ResultScreen(
    result,
    char,
    () => startGame(selectedChar, selectedMode),
    () => showHome(),
    () => showModeSelect(selectedChar),
  );
  s.mount(root);
  currentScreen = s;
}

// ── Nav events ───────────────────────────────────────────────
window.addEventListener('nav:home',       showHome);
window.addEventListener('nav:charselect', showCharSelect);

// ── Boot ─────────────────────────────────────────────────────
showHome();
