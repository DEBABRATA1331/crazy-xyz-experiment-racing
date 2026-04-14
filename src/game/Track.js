import * as THREE from 'three';
import { WAYPOINTS } from '../data/trackWaypoints.js';

const TRACK_WIDTH = 14;

export class Track {
  /** @param {THREE.Scene} scene */
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);
    this._build();
  }

  _build() {
    this._buildGround();
    this._buildTrackSurface();
    this._buildBarriers();
    this._buildEnvironment();
    this._buildLighting();
  }

  _buildGround() {
    // Far-reaching grass ground plane
    const geo = new THREE.PlaneGeometry(600, 600);
    const mat = new THREE.MeshLambertMaterial({ color: 0x2d6a2d });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.receiveShadow = true;
    this.group.add(mesh);
  }

  _buildTrackSurface() {
    // Build a ribbon/tube of quads connecting consecutive waypoints
    const pts = [...WAYPOINTS, WAYPOINTS[0]]; // close the loop
    const curve = new THREE.CatmullRomCurve3(pts, true);
    const points = curve.getPoints(200);

    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i < points.length; i++) {
      const curr = points[i];
      const next = points[(i + 1) % points.length];
      const dir = new THREE.Vector3().subVectors(next, curr).normalize();
      const right = new THREE.Vector3(-dir.z, 0, dir.x);

      const l = curr.clone().addScaledVector(right, -TRACK_WIDTH);
      const r = curr.clone().addScaledVector(right, TRACK_WIDTH);

      positions.push(l.x, 0.05, l.z, r.x, 0.05, r.z);
      uvs.push(i / points.length, 0, i / points.length, 1);
    }

    for (let i = 0; i < points.length - 1; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, b, c, b, d, c);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mat = new THREE.MeshLambertMaterial({ color: 0x1a1a1a });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    this.group.add(mesh);

    // White dashed centre line
    const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff, opacity: 0.6, transparent: true });
    const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
    this.group.add(new THREE.Line(lineGeo, lineMat));
  }

  _buildBarriers() {
    const pts = [...WAYPOINTS, WAYPOINTS[0]];
    const curve = new THREE.CatmullRomCurve3(pts, true);
    const points = curve.getPoints(200);
    const barrierMat = new THREE.MeshLambertMaterial({ color: 0xe11d48 });

    for (let i = 0; i < points.length; i++) {
      const curr = points[i];
      const next = points[(i + 1) % points.length];
      const dir = new THREE.Vector3().subVectors(next, curr).normalize();
      const right = new THREE.Vector3(-dir.z, 0, dir.x);

      for (const side of [-1, 1]) {
        if (i % 5 !== 0) continue; // sparse barriers for perf
        const pos = curr.clone().addScaledVector(right, side * (TRACK_WIDTH + 1));
        const geo = new THREE.BoxGeometry(1.5, 1.2, 3);
        const mesh = new THREE.Mesh(geo, barrierMat);
        mesh.position.copy(pos);
        mesh.position.y = 0.6;
        mesh.castShadow = true;
        this.group.add(mesh);
      }
    }
  }

  _buildEnvironment() {
    // Trees scattered around the edges
    const treeTrunkMat = new THREE.MeshLambertMaterial({ color: 0x5c3d1e });
    const treeTopMat = new THREE.MeshLambertMaterial({ color: 0x16a34a });
    const rng = mulberry32(12345);

    for (let i = 0; i < 120; i++) {
      const angle = rng() * Math.PI * 2;
      const radius = 110 + rng() * 80;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 4), treeTrunkMat);
      trunk.position.set(x, 2, z);
      trunk.castShadow = true;
      this.group.add(trunk);

      const top = new THREE.Mesh(new THREE.ConeGeometry(2.5 + rng() * 1.5, 6 + rng() * 3), treeTopMat);
      top.position.set(x, 7 + rng() * 2, z);
      top.castShadow = true;
      this.group.add(top);
    }

    // Grandstand bleachers (simple box)
    const standMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(20, 6, 6), standMat);
      s.position.set(-30 + i * 25, 3, -100);
      s.castShadow = true;
      this.group.add(s);
    }
  }

  _buildLighting() {
    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xfffbe6, 1.4);
    sun.position.set(60, 100, 60);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 400;
    sun.shadow.camera.left = -150;
    sun.shadow.camera.right = 150;
    sun.shadow.camera.top = 150;
    sun.shadow.camera.bottom = -150;
    this.scene.add(sun);
  }
}

// Simple seeded RNG (Mulberry32)
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
