import * as THREE from 'three';

export const COLORS = {
  bg: '#000805', // Very dark emerald/black
  emerald: '#004225', // Classic rich emerald
  gold: '#FFD700', // Standard Gold
  champagne: '#F7E7CE', // Champagne Gold
  glow: '#4fffb0', // Cyber/Magic Green glow
  giftRed: '#8a0000', // Deep luxury red
  giftGreen: '#013220', // Dark green
};

export const CONFIG = {
  foliageCount: 18000,
  ornamentCount: 250,
  treeHeight: 12,
  treeRadius: 5,
  scatterRadius: 18,
};

// Shader snippet for simplex noise (simplified for brevity if needed, but we'll use a direct math approach in shaders)
export const VERTEX_SHADER_CHUNK = `
  vec3 curlNoise(vec3 p) {
    // Placeholder for more complex motion if needed
    return vec3(sin(p.y), cos(p.z), sin(p.x));
  }
`;