import * as THREE from 'three';
import { PhysicsBody } from './Physics.js';
import { WAYPOINTS } from '../data/trackWaypoints.js';

const AI_SPEED_BASE = 0.28;
const LOOKAHEAD = 3; // waypoints ahead to steer toward

export class AICar {
  /**
   * @param {THREE.Scene} scene
   * @param {import('../data/personas.js').PERSONAS[0]} persona
   * @param {THREE.Vector3} startPos
   * @param {number} startWaypoint
   */
  constructor(scene, persona, startPos, startWaypoint = 0) {
    this.scene = scene;
    this.persona = persona;
    this.group = new THREE.Group();
    scene.add(this.group);

    this.body = new PhysicsBody({
      mass: 1,
      position: startPos,
      maxSpeed: 20 + persona.stats.speed * 0.5,
    });

    this.currentWaypoint = startWaypoint;
    this.lap = 0;
    this.frozen = false;     // for Glitch ability
    this.blinded = false;    // for Solaris ability
    this.waypointIndex = startWaypoint;

    this._buildMesh(persona);
  }

  _buildMesh(persona) {
    const color = new THREE.Color(persona.color);
    const accent = new THREE.Color(persona.accentColor);

    const bodyGeo = new THREE.BoxGeometry(2.2, 0.65, 4);
    const bodyMat = new THREE.MeshPhongMaterial({ color, shininess: 60 });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.6;
    body.castShadow = true;
    this.group.add(body);

    const cabinGeo = new THREE.BoxGeometry(1.4, 0.5, 2);
    const cabinMat = new THREE.MeshPhongMaterial({ color: accent, transparent: true, opacity: 0.7 });
    const cabin = new THREE.Mesh(cabinGeo, cabinMat);
    cabin.position.set(0, 1.05, -0.2);
    this.group.add(cabin);

    // Nameplate number on roof
    // (placeholder: a tiny coloured cube)
    const numGeo = new THREE.BoxGeometry(0.5, 0.15, 0.5);
    const numMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const numMesh = new THREE.Mesh(numGeo, numMat);
    numMesh.position.set(0, 1.4, 0);
    this.group.add(numMesh);

    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.38, 10);
    const wheelMat = new THREE.MeshLambertMaterial({ color: 0x111111 });
    for (const [x, y, z] of [[1.2, 0.48, 1.3], [-1.2, 0.48, 1.3], [1.2, 0.48, -1.3], [-1.2, 0.48, -1.3]]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(x, y, z);
      this.group.add(w);
    }
  }

  /** @param {number} dt */
  update(dt) {
    if (this.frozen) return;

    const target = WAYPOINTS[(this.currentWaypoint + LOOKAHEAD) % WAYPOINTS.length];
    const toTarget = new THREE.Vector3().subVectors(target, this.body.position);
    const dist = toTarget.length();

    // Advance waypoint
    if (dist < 12) {
      this.currentWaypoint = (this.currentWaypoint + 1) % WAYPOINTS.length;
      if (this.currentWaypoint === 0) this.lap++;
    }

    // Steering — compute desired heading
    const desiredAngle = Math.atan2(toTarget.x, toTarget.z);
    let headingDiff = desiredAngle - this.body.heading;
    // Normalise to [-π, π]
    while (headingDiff > Math.PI) headingDiff -= 2 * Math.PI;
    while (headingDiff < -Math.PI) headingDiff += 2 * Math.PI;

    this.body.angularVelocity += headingDiff * 3 * dt;

    // Throttle — slight random variance per car (personality)
    const speedVariance = 0.85 + (this.persona.stats.speed / 10) * 0.3;
    const randomJitter = this.blinded ? 0.4 : 1;
    this.body.applyAcceleration(-AI_SPEED_BASE * speedVariance * randomJitter);

    this.body.integrate(dt);

    this.group.position.copy(this.body.position);
    this.group.rotation.y = this.body.heading;

    // Spin wheels
    const spd = this.body.velocity.length();
    this.group.children.forEach(c => {
      if (c.geometry && c.geometry.type === 'CylinderGeometry') {
        c.rotation.x -= spd * dt * 1.4;
      }
    });
  }

  freeze(duration) {
    this.frozen = true;
    setTimeout(() => { this.frozen = false; }, duration * 1000);
  }

  blind(duration) {
    this.blinded = true;
    setTimeout(() => { this.blinded = false; }, duration * 1000);
  }

  get position() { return this.body.position; }
  get speed() { return this.body.velocity.length(); }

  dispose() {
    this.scene.remove(this.group);
  }
}
