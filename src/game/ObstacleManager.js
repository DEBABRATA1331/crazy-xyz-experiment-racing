import * as THREE from 'three';
import { WAYPOINTS } from '../data/trackWaypoints.js';

const rng = mulberry32(99887);

export class ObstacleManager {
  /** @param {THREE.Scene} scene */
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.obstacles = [];   // { mesh, position, radius }
    this.hazardZones = []; // { center, radius, type }
    this._build();
  }

  _build() {
    this._buildRamps();
    this._buildOilSlicks();
    this._buildSpeedBoostPads();
    this._buildRoadCones();
  }

  _buildRamps() {
    const rampMat = new THREE.MeshLambertMaterial({ color: 0xd97706 });
    // Place 4 ramps at quarter positions on the track
    const indices = [4, 12, 20, 28];
    for (const idx of indices) {
      const pos = WAYPOINTS[idx % WAYPOINTS.length];
      const geo = new THREE.BoxGeometry(8, 0.6, 5);
      const mesh = new THREE.Mesh(geo, rampMat);
      mesh.position.set(pos.x, 0.3, pos.z);
      mesh.castShadow = true;
      this.group.add(mesh);
      this.obstacles.push({ mesh, position: pos.clone(), radius: 5 });
    }
  }

  _buildOilSlicks() {
    const mat = new THREE.MeshLambertMaterial({
      color: 0x1e293b,
      transparent: true,
      opacity: 0.7,
    });
    const indices = [7, 17, 25];
    for (const idx of indices) {
      const pos = WAYPOINTS[idx % WAYPOINTS.length];
      const geo = new THREE.CircleGeometry(5, 16);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(pos.x, 0.06, pos.z);
      this.group.add(mesh);
      this.hazardZones.push({ center: pos.clone(), radius: 5, type: 'oil' });
    }
  }

  _buildSpeedBoostPads() {
    const mat = new THREE.MeshLambertMaterial({ color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 0.6 });
    const indices = [2, 10, 18, 26];
    for (const idx of indices) {
      const pos = WAYPOINTS[idx % WAYPOINTS.length];
      const geo = new THREE.BoxGeometry(6, 0.08, 3);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pos.x, 0.04, pos.z);
      this.group.add(mesh);
      this.hazardZones.push({ center: pos.clone(), radius: 4, type: 'boost' });
    }
  }

  _buildRoadCones() {
    const mat = new THREE.MeshLambertMaterial({ color: 0xf97316 });
    for (let i = 0; i < 24; i++) {
      const wpIdx = Math.floor(rng() * WAYPOINTS.length);
      const wp = WAYPOINTS[wpIdx];
      const offset = (rng() - 0.5) * 20;
      const geo = new THREE.ConeGeometry(0.4, 1.4, 6);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(wp.x + offset, 0.7, wp.z + offset * 0.5);
      mesh.castShadow = true;
      this.group.add(mesh);
      this.obstacles.push({ mesh, position: mesh.position.clone(), radius: 1 });
    }
  }

  /**
   * Check if a point is inside a hazard zone.
   * @returns {{ type: string }|null}
   */
  getHazardAt(point) {
    for (const zone of this.hazardZones) {
      if (point.distanceTo(zone.center) < zone.radius) return zone;
    }
    return null;
  }

  /** Optional: animate boost pads */
  update(t) {
    this.group.children.forEach(child => {
      if (child.material && child.material.emissive) {
        child.material.emissiveIntensity = 0.4 + Math.sin(t * 3) * 0.3;
      }
    });
  }
}

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
