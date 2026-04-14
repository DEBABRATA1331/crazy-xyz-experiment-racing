import * as THREE from 'three';
import { PhysicsBody } from './Physics.js';

const STEER_SPEED = 1.8;
const ACCEL_FORCE = 0.45;
const BRAKE_FORCE = 0.25;
const BOOST_MULTIPLIER = 3;
const ABILITY_DURATION = { phase: 3, ram: 1, afterburner: 3, hack: 4, flare: 3, ghost: 5 };

export class PlayerCar {
  /**
   * @param {THREE.Scene} scene
   * @param {import('../data/personas.js').PERSONAS[0]} persona
   * @param {THREE.Vector3} startPos
   */
  constructor(scene, persona, startPos) {
    this.scene = scene;
    this.persona = persona;
    this.group = new THREE.Group();
    scene.add(this.group);

    this.body = new PhysicsBody({
      mass: 1,
      position: startPos,
      maxSpeed: 24 + persona.stats.speed * 0.6,
    });

    this.lap = 0;
    this.waypointIndex = 0;
    this.lastWaypointIndex = -1;

    // Ability state
    this.abilityCooldownRemaining = 0;
    this.abilityActive = false;
    this.abilityTimer = 0;

    // Keyboard input state
    this.keys = { up: false, down: false, left: false, right: false, boost: false };

    // Build mesh
    this._buildMesh(persona);
    this._attachInputListeners();
  }

  _buildMesh(persona) {
    const color = new THREE.Color(persona.color);
    const accent = new THREE.Color(persona.accentColor);

    // Car body
    const bodyGeo = new THREE.BoxGeometry(2.4, 0.7, 4.2);
    const bodyMat = new THREE.MeshPhongMaterial({ color, shininess: 80 });
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.position.y = 0.6;
    bodyMesh.castShadow = true;
    this.group.add(bodyMesh);

    // Cabin
    const cabinGeo = new THREE.BoxGeometry(1.6, 0.55, 2.2);
    const cabinMat = new THREE.MeshPhongMaterial({ color: accent, shininess: 120, transparent: true, opacity: 0.85 });
    const cabin = new THREE.Mesh(cabinGeo, cabinMat);
    cabin.position.set(0, 1.1, -0.3);
    cabin.castShadow = true;
    this.group.add(cabin);

    // Wheels (4)
    const wheelGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.4, 12);
    const wheelMat = new THREE.MeshLambertMaterial({ color: 0x1a1a1a });
    const wheelPositions = [
      [1.3, 0.5, 1.4], [-1.3, 0.5, 1.4],
      [1.3, 0.5, -1.4], [-1.3, 0.5, -1.4],
    ];
    this.wheels = [];
    for (const [x, y, z] of wheelPositions) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(x, y, z);
      w.castShadow = true;
      this.group.add(w);
      this.wheels.push(w);
    }

    // Exhaust glow point light
    this.exhaustLight = new THREE.PointLight(color, 1.2, 5);
    this.exhaustLight.position.set(0, 0.5, 2.4);
    this.group.add(this.exhaustLight);
  }

  _attachInputListeners() {
    const k = this.keys;
    window.addEventListener('keydown', e => {
      if (e.code === 'ArrowUp'    || e.code === 'KeyW') k.up    = true;
      if (e.code === 'ArrowDown'  || e.code === 'KeyS') k.down  = true;
      if (e.code === 'ArrowLeft'  || e.code === 'KeyA') k.left  = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') k.right = true;
      if (e.code === 'ShiftLeft'  || e.code === 'ShiftRight') k.boost = true;
      if (e.code === 'Space') this.activateAbility();
    });
    window.addEventListener('keyup', e => {
      if (e.code === 'ArrowUp'    || e.code === 'KeyW') k.up    = false;
      if (e.code === 'ArrowDown'  || e.code === 'KeyS') k.down  = false;
      if (e.code === 'ArrowLeft'  || e.code === 'KeyA') k.left  = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') k.right = false;
      if (e.code === 'ShiftLeft'  || e.code === 'ShiftRight') k.boost = false;
    });
  }

  activateAbility() {
    if (this.abilityCooldownRemaining > 0 || this.abilityActive) return;
    this.abilityActive = true;
    const abilityKey = this.persona.ability.name.toLowerCase().split(' ')[0];
    const dur = ABILITY_DURATION[abilityKey] || 3;
    this.abilityTimer = dur;
    this.abilityCooldownRemaining = this.persona.ability.cooldown;
    window.dispatchEvent(new CustomEvent('player:ability', {
      detail: { persona: this.persona, duration: dur },
    }));
  }

  /** @param {number} dt delta time in seconds */
  update(dt, obstacles) {
    const { body, keys } = this;
    const steerFactor = 1 - body.velocity.length() / (body.maxSpeed * 2.5);

    if (keys.up) {
      const force = keys.boost
        ? ACCEL_FORCE * BOOST_MULTIPLIER * (1 + this.persona.stats.boost * 0.05)
        : ACCEL_FORCE * (1 + this.persona.stats.speed * 0.03);
      body.applyAcceleration(-force);
    }
    if (keys.down) body.applyAcceleration(BRAKE_FORCE * 0.6);
    if (keys.left) body.applyYaw(-STEER_SPEED * dt * (0.5 + steerFactor * 0.5) * (1 + this.persona.stats.handling * 0.04));
    if (keys.right) body.applyYaw(STEER_SPEED * dt * (0.5 + steerFactor * 0.5) * (1 + this.persona.stats.handling * 0.04));

    // Ability timer
    if (this.abilityActive) {
      this.abilityTimer -= dt;
      if (this.abilityTimer <= 0) this.abilityActive = false;
    }
    if (this.abilityCooldownRemaining > 0) this.abilityCooldownRemaining -= dt;

    body.integrate(dt);

    // Sync mesh to physics
    this.group.position.copy(body.position);
    this.group.rotation.y = body.heading;

    // Spin wheels
    const spd = body.velocity.length();
    for (const w of this.wheels) w.rotation.x -= spd * dt * 1.4;

    // Exhaust glow pulses with speed
    this.exhaustLight.intensity = 0.5 + spd * 0.08;
  }

  get position() { return this.body.position; }
  get speed() { return this.body.velocity.length(); }
  get heading() { return this.body.heading; }
  get cooldownPct() {
    const cd = this.persona.ability.cooldown;
    return Math.max(0, 1 - this.abilityCooldownRemaining / cd);
  }

  dispose() {
    this.scene.remove(this.group);
  }
}
