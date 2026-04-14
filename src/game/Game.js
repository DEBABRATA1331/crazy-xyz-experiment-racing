// ────────────────────────────────────────────────────────
//  Game.js  –  Main Scene + Game Loop
// ────────────────────────────────────────────────────────
import * as THREE from 'three';
import { Track } from './Track.js';
import { ObstacleManager } from './ObstacleManager.js';
import { PlayerCar } from './PlayerCar.js';
import { AICar } from './AICar.js';
import { PhysicsWorld } from './Physics.js';
import { ExperimentEvents } from './ExperimentEvents.js';
import { WAYPOINTS } from '../data/trackWaypoints.js';
import { PERSONAS } from '../data/personas.js';

const TOTAL_LAPS = 3;
const AI_COUNT = 5;

// Start grid positions along first few waypoints
const START_POSITIONS = [
  WAYPOINTS[0].clone().add(new THREE.Vector3(3, 0, 0)),
  WAYPOINTS[0].clone().add(new THREE.Vector3(-3, 0, 0)),
  WAYPOINTS[1].clone().add(new THREE.Vector3(3, 0, 0)),
  WAYPOINTS[1].clone().add(new THREE.Vector3(-3, 0, 0)),
  WAYPOINTS[2].clone().add(new THREE.Vector3(3, 0, 0)),
  WAYPOINTS[2].clone().add(new THREE.Vector3(-3, 0, 0)),
];

export class Game {
  /** @param {string} canvasId  @param {object} playerPersona */
  constructor(canvasId, playerPersona, onRaceEnd) {
    this.canvas = document.getElementById(canvasId);
    this.playerPersona = playerPersona;
    this.onRaceEnd = onRaceEnd;

    this._initRenderer();
    this._initScene();
    this._initCamera();
    this._initObjects(playerPersona);
    this._initEvents();

    this.clock = new THREE.Clock();
    this.running = false;
    this.finished = false;
    this.startTime = 0;

    window.addEventListener('resize', () => this._onResize());
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(0x87ceeb); // sky blue
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x87ceeb, 120, 300);
  }

  _initCamera() {
    this.camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 500);
    this.cameraOffset = new THREE.Vector3(0, 8, 18);
    this.cameraSmoothPos = new THREE.Vector3();
    this.cameraSmoothLook = new THREE.Vector3();
  }

  _initObjects(playerPersona) {
    this.physics = new PhysicsWorld();
    this.track = new Track(this.scene);
    this.obstacles = new ObstacleManager(this.scene);

    // Player car
    this.player = new PlayerCar(this.scene, playerPersona, START_POSITIONS[0].clone());
    this.physics.addBody(this.player.body);

    // AI cars — pick 5 different personas (not player's)
    const aiPersonas = PERSONAS.filter(p => p.id !== playerPersona.id).slice(0, AI_COUNT);
    this.aiCars = aiPersonas.map((p, i) =>
      new AICar(this.scene, p, START_POSITIONS[i + 1].clone(), i)
    );
    for (const ai of this.aiCars) this.physics.addBody(ai.body);

    // Experiment Events
    this.events = new ExperimentEvents(this._handleGameEvent.bind(this));

    // Skybox via gradient background (no cubemap needed)
    const skyGeo = new THREE.SphereGeometry(400, 32, 16);
    const skyMat = new THREE.MeshBasicMaterial({
      color: 0x87ceeb,
      side: THREE.BackSide,
    });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));
  }

  _initEvents() {
    window.addEventListener('player:ability', e => {
      const { persona } = e.detail;
      if (persona.ability.name === 'Ram Charge') {
        this.aiCars.forEach(ai => {
          if (ai.position.distanceTo(this.player.position) < 15) {
            ai.body.velocity.multiplyScalar(-1.5);
          }
        });
      }
      if (persona.ability.name === 'Reality Hack') {
        this.aiCars.forEach(ai => ai.freeze(4));
      }
      if (persona.ability.name === 'Solar Flare') {
        this.aiCars.forEach(ai => {
          if (ai.position.distanceTo(this.player.position) < 20) ai.blind(3);
        });
      }
    });
  }

  _handleGameEvent({ type, event }) {
    if (type === 'start') {
      if (event.id === 'speed_surge') {
        this.player.body.maxSpeed *= 1.6;
        this.aiCars.forEach(ai => (ai.body.maxSpeed *= 1.5));
      }
      if (event.id === 'freeze_frame') {
        this.aiCars.forEach(ai => ai.freeze(event.duration));
      }
      if (event.id === 'oil_storm') {
        this.player.body.drag = 0.99;
      }
    }
    if (type === 'end') {
      if (event.id === 'speed_surge') {
        this.player.body.maxSpeed = 24 + this.playerPersona.stats.speed * 0.6;
        this.aiCars.forEach(ai => (ai.body.maxSpeed = 20 + ai.persona.stats.speed * 0.5));
      }
      if (event.id === 'oil_storm') {
        this.player.body.drag = 0.96;
      }
    }
  }

  // ── PUBLIC API ──────────────────────────────────────────

  start() {
    this.running = true;
    this.startTime = performance.now();
    this._loop();
  }

  stop() {
    this.running = false;
    this.renderer.setAnimationLoop(null);
  }

  dispose() {
    this.stop();
    this.player.dispose();
    this.aiCars.forEach(ai => ai.dispose());
    this.renderer.dispose();
    window.removeEventListener('resize', this._onResize);
  }

  // ── GAME LOOP ───────────────────────────────────────────

  _loop() {
    this.renderer.setAnimationLoop(() => this._tick());
  }

  _tick() {
    if (!this.running) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.getElapsedTime();

    this._update(dt, t);
    this._updateCamera();
    this._checkLapProgress();
    this._checkFinish();

    this.renderer.render(this.scene, this.camera);

    // Dispatch HUD update
    window.dispatchEvent(new CustomEvent('game:hud', {
      detail: {
        speed: Math.round(this.player.speed * 12),
        lap: this.player.lap + 1,
        totalLaps: TOTAL_LAPS,
        position: this._getPlayerPosition(),
        totalRacers: AI_COUNT + 1,
        cooldownPct: this.player.cooldownPct,
        activeEvent: this.events.activeEvent,
        elapsedMs: performance.now() - this.startTime,
      },
    }));
  }

  _update(dt, t) {
    this.player.update(dt, this.obstacles.obstacles);
    for (const ai of this.aiCars) ai.update(dt);
    this.obstacles.update(t);
    this.events.update(dt);

    // Hazard zone effects on player
    const hz = this.obstacles.getHazardAt(this.player.position);
    if (hz?.type === 'oil') {
      this.player.body.drag = Math.min(this.player.body.drag, 0.99);
    } else {
      if (this.player.body.drag !== 0.99) this.player.body.drag = 0.96;
    }
    if (hz?.type === 'boost') {
      this.player.body.velocity.multiplyScalar(1.02);
    }
  }

  _updateCamera() {
    const heading = this.player.body.heading;
    const sinH = Math.sin(heading);
    const cosH = Math.cos(heading);

    const desiredPos = this.player.position.clone().add(
      new THREE.Vector3(
        sinH * this.cameraOffset.z,
        this.cameraOffset.y,
        cosH * this.cameraOffset.z
      )
    );
    this.cameraSmoothPos.lerp(desiredPos, 0.1);
    this.camera.position.copy(this.cameraSmoothPos);

    const lookAt = this.player.position.clone().add(new THREE.Vector3(0, 1.5, 0));
    this.cameraSmoothLook.lerp(lookAt, 0.12);
    this.camera.lookAt(this.cameraSmoothLook);
  }

  _checkLapProgress() {
    const wp = WAYPOINTS[this.player.waypointIndex];
    if (this.player.position.distanceTo(wp) < 14) {
      this.player.waypointIndex = (this.player.waypointIndex + 1) % WAYPOINTS.length;
      if (this.player.waypointIndex === 0) {
        this.player.lap++;
        window.dispatchEvent(new CustomEvent('game:lap', { detail: { lap: this.player.lap } }));
      }
    }
  }

  _checkFinish() {
    if (this.finished) return;
    if (this.player.lap >= TOTAL_LAPS) {
      this.finished = true;
      const elapsedMs = performance.now() - this.startTime;
      setTimeout(() => {
        this.stop();
        this.onRaceEnd?.({
          position: this._getPlayerPosition(),
          time: elapsedMs,
          laps: TOTAL_LAPS,
        });
      }, 800);
    }
  }

  _getPlayerPosition() {
    const playerProgress = this.player.lap * WAYPOINTS.length + this.player.waypointIndex;
    let ahead = 0;
    for (const ai of this.aiCars) {
      const aiProgress = ai.lap * WAYPOINTS.length + ai.currentWaypoint;
      if (aiProgress > playerProgress) ahead++;
    }
    return ahead + 1;
  }

  _onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}
