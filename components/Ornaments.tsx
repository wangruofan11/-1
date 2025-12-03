import React, { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { generateOrnamentData, PointData } from '../utils/geometry';
import { COLORS, CONFIG } from '../constants';

interface OrnamentsProps {
  progress: number;
}

export const Ornaments: React.FC<OrnamentsProps> = ({ progress }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const data = useMemo(() => generateOrnamentData(CONFIG.ornamentCount), []);
  const tempObj = useMemo(() => new THREE.Object3D(), []);

  // Track current positions for physics interpolation
  const currentPositions = useRef<THREE.Vector3[]>(
    data.map(d => d.scatterPos.clone())
  );

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    const t = state.clock.elapsedTime;
    
    // We update instances manually for maximum control over physics feel
    // This allows different weights/speeds for each ornament
    data.forEach((d, i) => {
      const curPos = currentPositions.current[i];
      
      // Target based on global progress
      // If progress > 0.5, we attract to tree. Else scatter.
      // But we want a smooth 0-1 lerp of the visual state.
      const isTreeState = progress > 0.5;
      
      const target = isTreeState ? d.treePos : d.scatterPos;
      
      // Floating Noise
      const floatX = Math.sin(t * 0.5 + d.speedOffset * 10) * 0.02;
      const floatY = Math.cos(t * 0.3 + d.speedOffset * 10) * 0.02;
      
      // Interpolation speed: Varies by ornament "weight" (scale)
      // Heavier objects move slower
      const lerpSpeed = isTreeState 
        ? 2.0 * (1 / d.scale) * delta // Move to tree
        : 1.0 * delta; // Scatter slower
      
      // Move current position towards target
      curPos.lerp(target, lerpSpeed);
      
      // Apply position + float
      tempObj.position.set(
        curPos.x + floatX, 
        curPos.y + floatY, 
        curPos.z
      );
      
      // Rotation: Spin faster when scattering, stabilize when in tree
      const spinSpeed = isTreeState ? 0.2 : 1.0;
      tempObj.rotation.x = d.rotation.x + t * 0.1 * spinSpeed;
      tempObj.rotation.y = d.rotation.y + t * 0.2 * spinSpeed;
      
      tempObj.scale.setScalar(d.scale);
      tempObj.updateMatrix();
      
      meshRef.current!.setMatrixAt(i, tempObj.matrix);
      
      // Color needs to be reset if we were to change it dynamically, 
      // but static colors are set once in layoutEffect usually. 
      // However, we want them to glow when moving.
      // We'll stick to static colors for performance here.
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  useLayoutEffect(() => {
    if (meshRef.current) {
      data.forEach((d, i) => {
        let col = new THREE.Color(COLORS.gold);
        if (d.type === 'gift') col.set(COLORS.giftRed);
        if (d.type === 'ball' && Math.random() > 0.5) col.set(COLORS.champagne);
        if (d.type === 'star') col.set('#ffffff');
        
        // Boost color for bloom
        col.multiplyScalar(1.5);
        meshRef.current!.setColorAt(i, col);
      });
      meshRef.current.instanceColor!.needsUpdate = true;
    }
  }, [data]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, CONFIG.ornamentCount]}
      castShadow
      receiveShadow
    >
      <sphereGeometry args={[1, 32, 32]} />
      <meshStandardMaterial 
        roughness={0.1} 
        metalness={0.9} 
        emissive={COLORS.gold}
        emissiveIntensity={0.2}
      />
    </instancedMesh>
  );
};