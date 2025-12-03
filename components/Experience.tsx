import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import * as THREE from 'three';
import { Foliage } from './Foliage';
import { Ornaments } from './Ornaments';
import { COLORS } from '../constants';

interface ExperienceProps {
  targetProgress: number; // 0 (Scatter) to 1 (Tree)
}

export const Experience: React.FC<ExperienceProps> = ({ targetProgress }) => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    // Slow rotation of the entire group for cinematic feel
    if (groupRef.current) {
        groupRef.current.rotation.y += delta * 0.05;
    }
  });

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0, 25]} fov={35} />
      <OrbitControls 
        enablePan={false} 
        minDistance={10} 
        maxDistance={40} 
        maxPolarAngle={Math.PI / 1.5}
        autoRotate={false}
        autoRotateSpeed={0.5}
      />

      {/* Lighting: Moody and Dramatic */}
      <ambientLight intensity={0.2} color={COLORS.emerald} />
      <spotLight 
        position={[10, 20, 10]} 
        angle={0.5} 
        penumbra={1} 
        intensity={2} 
        color={COLORS.gold} 
        castShadow 
      />
      <pointLight position={[-10, 5, -10]} intensity={2} color="#ff0000" distance={20} />
      <pointLight position={[0, -5, 5]} intensity={1} color={COLORS.glow} distance={15} />

      <Environment preset="city" environmentIntensity={0.5} />

      <group ref={groupRef}>
        {/* Pass the target progress directly. Children components handle their own smoothing/lerping via useFrame */}
        <Foliage progress={targetProgress} />
        <Ornaments progress={targetProgress} />
      </group>

      {/* Post Processing for Luxury Feel */}
      <EffectComposer enableNormalPass={false}>
        <Bloom 
          luminanceThreshold={0.8} 
          mipmapBlur 
          intensity={1.5} 
          radius={0.6} 
        />
        <Vignette eskil={false} offset={0.1} darkness={0.8} />
        <Noise opacity={0.05} />
      </EffectComposer>
    </>
  );
};