import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

interface HandControllerProps {
  onProgressUpdate: (progress: number) => void;
  isActive: boolean;
}

export const HandController: React.FC<HandControllerProps> = ({ onProgressUpdate, isActive }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isReady, setIsReady] = useState(false);
  const [status, setStatus] = useState("Initializing AI...");
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const requestRef = useRef<number>(null);

  useEffect(() => {
    if (!isActive) return;

    const initHandLandmarker = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
        );
        handLandmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 2
        });
        setStatus("Camera Access...");
        startWebcam();
      } catch (e) {
        console.error(e);
        setStatus("Failed to load AI");
      }
    };

    initHandLandmarker();

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
      }
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isActive]);

  const startWebcam = async () => {
    try {
      const constraints = { video: { width: 320, height: 240 } };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.addEventListener("loadeddata", predictWebcam);
        setIsReady(true);
        setStatus("Ready");
      }
    } catch (err) {
      console.error(err);
      setStatus("Camera Denied");
    }
  };

  const predictWebcam = () => {
    if (!handLandmarkerRef.current || !videoRef.current) return;

    const startTimeMs = performance.now();
    
    if (videoRef.current.videoWidth > 0 && videoRef.current.videoHeight > 0) {
      const result = handLandmarkerRef.current.detectForVideo(videoRef.current, startTimeMs);

      if (result.landmarks && result.landmarks.length > 0) {
        let value = 0;

        // MODE 1: Two Hands (Distance between Index Finger Tips)
        if (result.landmarks.length === 2) {
          const hand1 = result.landmarks[0][8]; // Index tip
          const hand2 = result.landmarks[1][8]; // Index tip
          
          // Calculate Euclidean distance (normalized coordinates 0-1)
          const dx = hand1.x - hand2.x;
          const dy = hand1.y - hand2.y;
          // Z depth is usually not reliable for absolute distance in this model without calibration, but we can try
          const dist = Math.sqrt(dx*dx + dy*dy);
          
          // Map distance to progress. 
          // Hands touching (0.05) => Tree (1.0)
          // Hands far apart (0.6) => Scatter (0.0)
          // Input range: [0.05, 0.6]
          // Output range: [1, 0]
          
          const minD = 0.05;
          const maxD = 0.6;
          const normalized = 1 - Math.min(Math.max((dist - minD) / (maxD - minD), 0), 1);
          value = normalized;

        } else if (result.landmarks.length === 1) {
          // MODE 2: One Hand (Pinch / Open-Close)
          // Thumb tip (4) to Index tip (8)
          const hand = result.landmarks[0];
          const p1 = hand[4];
          const p2 = hand[8];
          const dist = Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
          
          // Pinch (touching) ~ 0.03 => Tree (1.0)
          // Open ~ 0.2 => Scatter (0.0)
          const minD = 0.03;
          const maxD = 0.25;
          const normalized = 1 - Math.min(Math.max((dist - minD) / (maxD - minD), 0), 1);
          value = normalized;
        }

        onProgressUpdate(value);
      }
    }

    requestRef.current = requestAnimationFrame(predictWebcam);
  };

  if (!isActive) return null;

  return (
    <div className="absolute bottom-4 left-4 z-50 overflow-hidden rounded-xl border border-emerald-500/30 bg-black/80 shadow-[0_0_20px_rgba(0,66,37,0.5)] transition-all">
      <div className="relative w-32 h-24 md:w-48 md:h-36">
        <video 
          ref={videoRef}
          autoPlay 
          playsInline
          muted
          className={`w-full h-full object-cover transform scale-x-[-1] opacity-70 ${isReady ? 'block' : 'hidden'}`}
        />
        
        {/* Status Overlay */}
        {!isReady && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-emerald-400 text-xs font-mono animate-pulse">{status}</span>
          </div>
        )}
        
        {/* Active Indicator */}
        {isReady && (
          <div className="absolute top-2 right-2 flex items-center gap-1">
            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            <span className="text-[10px] text-white/70 uppercase tracking-widest">REC</span>
          </div>
        )}

        {/* Instructions */}
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black to-transparent p-2 text-center">
          <p className="text-[9px] text-emerald-200/80 leading-tight">
            Two Hands: Distance<br/>One Hand: Pinch
          </p>
        </div>
      </div>
    </div>
  );
};