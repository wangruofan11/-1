import * as THREE from 'three';
import { CONFIG } from '../constants';

export interface PointData {
  treePos: THREE.Vector3;
  scatterPos: THREE.Vector3;
  scale: number;
  rotation: THREE.Euler;
  color: THREE.Color;
  type: 'foliage' | 'ball' | 'gift' | 'star';
  speedOffset: number;
}

// Helper to get a point on a cone surface (spiral distribution)
const getConePoint = (h: number, r: number, t: number, total: number) => {
  const y = (t / total) * h; // 0 to h
  const radiusAtY = r * (1 - y / h);
  const angle = t * 0.5; // Spiral tightness
  const x = Math.cos(angle) * radiusAtY;
  const z = Math.sin(angle) * radiusAtY;
  // Center the tree vertically
  return new THREE.Vector3(x, y - h / 2, z);
};

// Helper to get random point in sphere
const getSpherePoint = (r: number) => {
  const u = Math.random();
  const v = Math.random();
  const theta = 2 * Math.PI * u;
  const phi = Math.acos(2 * v - 1);
  const radius = Math.cbrt(Math.random()) * r;
  const x = radius * Math.sin(phi) * Math.cos(theta);
  const y = radius * Math.sin(phi) * Math.sin(theta);
  const z = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
};

export const generateFoliageData = (count: number) => {
  const positions: number[] = [];
  const targetPositions: number[] = [];
  const randoms: number[] = [];

  for (let i = 0; i < count; i++) {
    // Tree Position (Cone)
    // Add some noise to radius so it's not a perfect surface
    const yNorm = i / count;
    const h = CONFIG.treeHeight;
    const rBase = CONFIG.treeRadius;
    const rAtY = rBase * (1 - yNorm);
    const theta = i * 0.137 * Math.PI * 20; // Golden angle approx
    
    // Volume filling logic: Random radius within the cone slice
    const rRandom = Math.sqrt(Math.random()) * rAtY; 
    
    const tx = Math.cos(theta) * rRandom;
    const tz = Math.sin(theta) * rRandom;
    const ty = (yNorm * h) - (h / 2);

    // Scatter Position (Sphere)
    const scatter = getSpherePoint(CONFIG.scatterRadius);

    positions.push(scatter.x, scatter.y, scatter.z);
    targetPositions.push(tx, ty, tz);
    randoms.push(Math.random());
  }

  return {
    positions: new Float32Array(positions),
    targetPositions: new Float32Array(targetPositions),
    randoms: new Float32Array(randoms)
  };
};

export const generateOrnamentData = (count: number): PointData[] => {
  const data: PointData[] = [];
  const h = CONFIG.treeHeight;
  const rBase = CONFIG.treeRadius;

  for (let i = 0; i < count; i++) {
    // Distribute ornaments more on the surface
    const yNorm = Math.random();
    const rAtY = rBase * (1 - yNorm);
    const theta = Math.random() * Math.PI * 2;
    
    // Push slightly out or in
    const rOffset = rAtY * (0.8 + Math.random() * 0.3); 
    
    const tx = Math.cos(theta) * rOffset;
    const tz = Math.sin(theta) * rOffset;
    const ty = (yNorm * h) - (h / 2);

    const treePos = new THREE.Vector3(tx, ty, tz);
    const scatterPos = getSpherePoint(CONFIG.scatterRadius * 1.2);

    const typeRoll = Math.random();
    let type: PointData['type'] = 'ball';
    let scale = 1;
    
    if (typeRoll > 0.85) {
      type = 'gift';
      scale = 0.5 + Math.random() * 0.5;
    } else if (typeRoll > 0.95) {
      type = 'star';
      scale = 0.8;
    } else {
      type = 'ball';
      scale = 0.3 + Math.random() * 0.4;
    }

    data.push({
      treePos,
      scatterPos,
      scale,
      rotation: new THREE.Euler(Math.random() * Math.PI, Math.random() * Math.PI, 0),
      color: new THREE.Color(), // Will set in component based on type
      type,
      speedOffset: Math.random()
    });
  }
  return data;
};