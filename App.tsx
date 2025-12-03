import React, { useState, Suspense, useRef, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { Experience } from './components/Experience';
import { HandController } from './components/HandController';
import { COLORS } from './constants';
import * as THREE from 'three';

function App() {
  const [controlMode, setControlMode] = useState<'click' | 'gesture'>('click');
  const [isTreeShape, setIsTreeShape] = useState(false);
  const [gestureProgress, setGestureProgress] = useState(0);
  const [hasInteracted, setHasInteracted] = useState(false);

  // Smooth out gesture input
  const smoothGestureRef = useRef(0);
  
  // Use a frame loop or effect to smoothly update visual gesture progress if needed, 
  // but we can pass raw values to Experience and let it handle visuals.
  // However, we want to debounce the input slightly.
  
  const handleGestureUpdate = (val: number) => {
    // Simple low-pass filter
    smoothGestureRef.current = THREE.MathUtils.lerp(smoothGestureRef.current, val, 0.1);
    setGestureProgress(smoothGestureRef.current);
    if (!hasInteracted && val > 0.1) setHasInteracted(true);
  };

  const toggleShape = () => {
    if (controlMode === 'gesture') return;
    setIsTreeShape((prev) => !prev);
    setHasInteracted(true);
  };

  const toggleMode = () => {
    setControlMode(prev => prev === 'click' ? 'gesture' : 'click');
  };

  // Determine what to pass to the scene
  const targetProgress = controlMode === 'click' 
    ? (isTreeShape ? 1 : 0) 
    : gestureProgress;

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden font-sans">
      
      {/* 3D Canvas */}
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ 
          antialias: false, 
          toneMapping: 3, // THREE.ReinhardToneMapping
          toneMappingExposure: 1.5 
        }}
      >
        <color attach="background" args={[COLORS.bg]} />
        <fog attach="fog" args={[COLORS.bg, 10, 50]} />
        <Suspense fallback={null}>
          <Experience targetProgress={targetProgress} />
        </Suspense>
      </Canvas>

      {/* Hand Controller (Hidden unless active) */}
      <HandController 
        isActive={controlMode === 'gesture'} 
        onProgressUpdate={handleGestureUpdate} 
      />

      {/* UI Overlay */}
      <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-8 md:p-12 z-10">
        
        {/* Header */}
        <header className="flex justify-between items-start opacity-0 animate-[fadeIn_2s_ease-out_forwards]">
          <div>
            <h1 className="text-4xl md:text-6xl font-serif text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-yellow-400 to-yellow-600 tracking-tighter drop-shadow-lg">
              ARIX
            </h1>
            <p className="text-emerald-300/80 text-sm md:text-base tracking-[0.3em] uppercase mt-2 font-light">
              Signature Holiday Collection
            </p>
          </div>
          
          {/* Mode Switcher */}
          <div className="pointer-events-auto">
            <button
              onClick={toggleMode}
              className={`
                flex items-center gap-2 px-4 py-2 rounded-full border text-xs tracking-widest uppercase transition-all
                ${controlMode === 'gesture' 
                  ? 'border-emerald-500 bg-emerald-900/50 text-emerald-100 shadow-[0_0_15px_rgba(16,185,129,0.3)]' 
                  : 'border-white/20 bg-black/30 text-white/50 hover:bg-white/10'
                }
              `}
            >
              <div className={`w-2 h-2 rounded-full ${controlMode === 'gesture' ? 'bg-emerald-400 animate-pulse' : 'bg-gray-500'}`} />
              {controlMode === 'gesture' ? 'Camera Control' : 'Mouse Control'}
            </button>
          </div>
        </header>

        {/* Center Prompt */}
        {!hasInteracted && controlMode === 'click' && (
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center">
            <p className="text-yellow-100/50 text-sm tracking-widest uppercase animate-pulse">
              Click Button to Begin
            </p>
          </div>
        )}

        {/* Footer Controls */}
        <footer className="pointer-events-auto flex flex-col items-center md:items-end gap-4 transition-opacity duration-500">
          
          {controlMode === 'click' ? (
            <div className="backdrop-blur-md bg-emerald-950/30 border border-emerald-500/20 p-6 rounded-2xl shadow-[0_0_30px_rgba(0,66,37,0.3)] transition-all hover:bg-emerald-900/40">
              <div className="flex flex-col gap-2 mb-4 text-right">
                <span className="text-yellow-500/80 text-xs uppercase tracking-widest font-bold">State Control</span>
                <span className="text-white/90 text-lg font-serif italic">
                  {isTreeShape ? "Grand Reveal" : "Ethereal Scatter"}
                </span>
              </div>
              
              <button
                onClick={toggleShape}
                className={`
                  group relative px-8 py-3 w-full md:w-64 overflow-hidden rounded-full 
                  transition-all duration-500 ease-out
                  ${isTreeShape 
                    ? 'bg-gradient-to-r from-emerald-800 to-emerald-600 shadow-[0_0_20px_rgba(16,185,129,0.4)]' 
                    : 'bg-gradient-to-r from-yellow-700 to-yellow-500 shadow-[0_0_20px_rgba(234,179,8,0.4)]'
                  }
                `}
              >
                <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-500 rounded-full" />
                <span className="relative flex items-center justify-center gap-3 text-white font-medium tracking-widest text-xs uppercase">
                  {isTreeShape ? (
                    <>
                      <span>Scatter</span>
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                      </svg>
                    </>
                  ) : (
                    <>
                      <span>Assemble</span>
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                      </svg>
                    </>
                  )}
                </span>
              </button>
            </div>
          ) : (
            <div className="backdrop-blur-md bg-black/40 border border-white/10 p-4 rounded-xl">
               <p className="text-white/60 text-xs tracking-widest uppercase text-right">
                 Bring hands together to form tree<br/>
                 Spread hands to scatter
               </p>
            </div>
          )}
        </footer>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-20px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}

export default App;