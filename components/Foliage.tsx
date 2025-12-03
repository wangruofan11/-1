import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { generateFoliageData } from '../utils/geometry';
import { CONFIG, COLORS } from '../constants';

const FoliageMaterial = {
  uniforms: {
    uTime: { value: 0 },
    uProgress: { value: 0 }, // 0 = Scatter, 1 = Tree
    uColorBase: { value: new THREE.Color(COLORS.emerald) },
    uColorGlow: { value: new THREE.Color(COLORS.gold) },
  },
  vertexShader: `
    uniform float uTime;
    uniform float uProgress;
    attribute vec3 aTargetPos;
    attribute float aRandom;
    
    varying vec3 vColor;
    varying float vAlpha;

    // Cubic bezier for smoother transition
    float cubicBezier(float t, float p0, float p1, float p2, float p3) {
      float u = 1.0 - t;
      float tt = t * t;
      float uu = u * u;
      float uuu = uu * u;
      float ttt = tt * t;
      return uuu * p0 + 3.0 * uu * t * p1 + 3.0 * u * tt * p2 + ttt * p3;
    }

    void main() {
      // Current position attribute is the scattered position (initial buffer)
      // aTargetPos is the tree position
      
      // Calculate delay based on random to create "swarming" feel
      float delay = aRandom * 0.5;
      float t = smoothstep(0.0, 1.0, (uProgress * (1.0 + 0.5)) - delay);
      t = clamp(t, 0.0, 1.0);
      
      // Easing
      float ease = t * t * (3.0 - 2.0 * t); // Smoothstep curve

      // Mix positions
      vec3 finalPos = mix(position, aTargetPos, ease);

      // Add "Breathing" / Floating effect
      float breath = sin(uTime * 2.0 + aRandom * 10.0) * 0.1;
      // More movement when scattered, less when tree
      float floatAmp = mix(0.5, 0.05, ease); 
      
      finalPos.x += cos(uTime + aRandom * 100.0) * floatAmp;
      finalPos.y += breath * floatAmp;
      finalPos.z += sin(uTime + aRandom * 50.0) * floatAmp;

      // Particle Size
      // Larger when scattered (dreamy), smaller and sharper when tree
      float baseSize = mix(8.0, 4.0, ease);
      
      // Twinkle logic
      float twinkle = sin(uTime * 3.0 + aRandom * 50.0);
      float size = baseSize * (0.8 + 0.5 * twinkle);

      // Calculate position first
      vec4 mvPosition = modelViewMatrix * vec4(finalPos, 1.0);
      gl_Position = projectionMatrix * mvPosition;

      // Perspective size attenuation
      gl_PointSize = size * (300.0 / -mvPosition.z);
      
      // Color Logic: Mix emerald and gold based on random and position
      float colorMix = smoothstep(0.4, 0.6, aRandom + sin(uTime));
      vAlpha = 0.6 + 0.4 * twinkle;
    }
  `,
  fragmentShader: `
    uniform vec3 uColorBase;
    uniform vec3 uColorGlow;
    varying float vAlpha;

    void main() {
      // Make point circular
      vec2 coord = gl_PointCoord - vec2(0.5);
      float dist = length(coord);
      if (dist > 0.5) discard;

      // Soft edge glow
      float strength = 1.0 - (dist * 2.0);
      strength = pow(strength, 1.5);

      vec3 finalColor = mix(uColorBase, uColorGlow, strength * 0.5);
      
      // Super bright center for bloom
      if (dist < 0.1) finalColor = vec3(1.0, 1.0, 0.9);

      gl_FragColor = vec4(finalColor, vAlpha * strength);
    }
  `
};

interface FoliageProps {
  progress: number;
}

export const Foliage: React.FC<FoliageProps> = ({ progress }) => {
  const shaderRef = useRef<THREE.ShaderMaterial>(null);
  
  const { positions, targetPositions, randoms } = useMemo(() => 
    generateFoliageData(CONFIG.foliageCount), 
  []);

  useFrame((state) => {
    if (shaderRef.current) {
      shaderRef.current.uniforms.uTime.value = state.clock.elapsedTime;
      // Lerp the progress uniform for smoothness
      shaderRef.current.uniforms.uProgress.value = THREE.MathUtils.lerp(
        shaderRef.current.uniforms.uProgress.value,
        progress,
        0.05
      );
    }
  });

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aTargetPos"
          count={targetPositions.length / 3}
          array={targetPositions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aRandom"
          count={randoms.length}
          array={randoms}
          itemSize={1}
        />
      </bufferGeometry>
      <shaderMaterial
        ref={shaderRef}
        attach="material"
        args={[FoliageMaterial]}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};