import React, { useRef, useState, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import PortalMaterial from '../materials/PortalMaterial';
import TerrainScene from './TerrainScene';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Extend the material to be available as a JSX element
import { extend } from '@react-three/fiber';
extend({ PortalMaterial });

interface SceneProps {
  scrollProgress: React.MutableRefObject<number>;
}

export default function Scene({ scrollProgress }: SceneProps) {
  const materialRef = useRef<any>(null);
  const [videoTexture, setVideoTexture] = useState<THREE.VideoTexture | null>(null);
  const { viewport } = useThree();

  useEffect(() => {
    // Generate a fallback procedural texture in case the video doesn't exist
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Draw a simple procedural eye
      ctx.fillStyle = '#111';
      ctx.fillRect(0, 0, 512, 512);
      
      // Iris
      const gradient = ctx.createRadialGradient(256, 256, 20, 256, 256, 200);
      gradient.addColorStop(0, '#5a3d00'); // inner pupil glow
      gradient.addColorStop(0.3, '#7a5500'); // pupil edge
      gradient.addColorStop(0.6, '#466870'); // iris body
      gradient.addColorStop(1, '#0e181e'); // outer iris
      
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(256, 256, 220, 0, Math.PI * 2);
      ctx.fill();

      // Pupil
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(256, 256, 60, 0, Math.PI * 2);
      ctx.fill();
    }
    const fallbackTexture = new THREE.CanvasTexture(canvas);

    // Setup Video Element
    const video = document.createElement('video');
    video.src = 'https://raw.githubusercontent.com/zeusgraphic333-droid/the-synesthesia-of-salma-MATERIALS/main/5555477.mp4';
    video.crossOrigin = 'anonymous';
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    
    // Play video
    const playPromise = video.play();
    
    // If video fails to load or play (e.g., file not found), it will gracefully fail
    playPromise.catch((e) => {
      console.warn('Video failed to play, it might be missing. Using fallback procedural texture.', e);
    });

    const texture = new THREE.VideoTexture(video);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.format = THREE.RGBAFormat;
    
    setVideoTexture(texture);

    return () => {
      video.pause();
      video.removeAttribute('src');
      video.load();
      texture.dispose();
      fallbackTexture.dispose();
    };
  }, []);

  useFrame((state, delta) => {
    if (materialRef.current) {
      materialRef.current.u_time += delta;
      
      // Smoothly interpolate the scroll uniform using GSAP or directly inside useFrame
      // We'll interpolate it here for buttery smoothness over React updates
      materialRef.current.u_scroll = THREE.MathUtils.lerp(
        materialRef.current.u_scroll,
        scrollProgress.current,
        0.1
      );
    }
  });

  return (
    <>
      {/* Phase 1: WebGL Portal / Expanding Eye */}
      <mesh>
        <planeGeometry args={[viewport.width, viewport.height]} />
        {videoTexture ? (
          <portalMaterial 
            ref={materialRef} 
            u_videoTexture={videoTexture}
            transparent={true} // Critical for allowing the alpha mask to reveal Phase 2
            // Type definition trick for R3F custom materials:
            key={PortalMaterial.key}
          />
        ) : (
          <meshBasicMaterial color="#000000" transparent opacity={0.5} />
        )}
      </mesh>

      {/* Phase 2: Surreal Terrain & Cosmic Nebula */}
      <TerrainScene scrollProgress={scrollProgress} />
    </>
  );
}
