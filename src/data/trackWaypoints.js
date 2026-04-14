import * as THREE from 'three';

// 32 waypoints forming a figure-8 / oval hybrid race course
// XZ plane, Y=0 (ground level). Scale: 1 unit ≈ 1 metre.
export const WAYPOINTS = [
  [0, 0, -80],
  [20, 0, -78],
  [40, 0, -72],
  [58, 0, -60],
  [70, 0, -44],
  [76, 0, -24],
  [76, 0, 0],
  [72, 0, 20],
  [62, 0, 38],
  [46, 0, 52],
  [26, 0, 58],
  [4, 0, 56],
  [-14, 0, 46],
  [-20, 0, 28],
  [-10, 0, 10],
  [6, 0, 2],
  [10, 0, -10],
  [4, 0, -26],
  [-12, 0, -36],
  [-30, 0, -38],
  [-46, 0, -30],
  [-52, 0, -14],
  [-46, 0, 4],
  [-34, 0, 18],
  [-18, 0, 24],
  [-6, 0, 30],
  [-6, 0, 50],
  [-20, 0, 64],
  [-40, 0, 70],
  [-60, 0, 66],
  [-74, 0, 50],
  [-76, 0, 26],
].map(([x, y, z]) => new THREE.Vector3(x, y, z));

export const TOTAL_WAYPOINTS = WAYPOINTS.length;
