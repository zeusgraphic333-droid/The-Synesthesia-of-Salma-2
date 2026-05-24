import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';

interface TerrainSceneProps {
  scrollProgress: React.MutableRefObject<number>;
}

export default function TerrainScene({ scrollProgress }: TerrainSceneProps) {
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);
  const skyboxMaterialRef = useRef<THREE.MeshBasicMaterial>(null);
  
  const [baseMap, setBaseMap] = useState<THREE.Texture | null>(null);
  const [emissiveMap, setEmissiveMap] = useState<THREE.Texture | null>(null);
  const [videoTexture, setVideoTexture] = useState<THREE.VideoTexture | null>(null);

  useEffect(() => {
    // Generate fallback procedural textures to prevent crashing if images are missing
    const generateFallback = (color: string) => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 512, 512);
        for(let i=0; i<10000; i++) {
          ctx.fillStyle = `rgba(255, 255, 255, ${Math.random() * 0.4})`;
          ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
        }
      }
      return new THREE.CanvasTexture(canvas);
    };

    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    
    loader.load(
      'https://raw.githubusercontent.com/zeusgraphic333-droid/the-synesthesia-of-salma-MATERIALS/main/%D8%B5%D9%88%D8%B1%D8%A9%20%D8%A7%D9%84%D8%AA%D8%B6%D8%A7%D8%B1%D9%8A%D8%B3%20%D8%A7%D9%84%D8%AC%D9%84%D9%8A%D8%AF%D9%8A%D8%A9.jpg',
      (texture) => setBaseMap(texture),
      undefined,
      () => setBaseMap(generateFallback('#222'))
    );
    
    loader.load(
      'https://raw.githubusercontent.com/zeusgraphic333-droid/the-synesthesia-of-salma-MATERIALS/main/%D8%B5%D9%88%D8%B1%D8%A9%20%D8%A7%D9%84%D8%B9%D9%86%D8%A8%D8%B1.jpg',
      (texture) => setEmissiveMap(texture),
      undefined,
      () => setEmissiveMap(generateFallback('#000'))
    );

    // Setup Cosmic Nebula Video Skybox
    const video = document.createElement('video');
    video.src = 'https://raw.githubusercontent.com/zeusgraphic333-droid/the-synesthesia-of-salma-MATERIALS/main/Nebula.mp4';
    video.crossOrigin = 'anonymous';
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    
    // Attempt play, handle silently if the local asset hasn't been uploaded yet
    video.play().catch(e => console.warn('Nebula video failed to play or asset missing', e));
    
    const texture = new THREE.VideoTexture(video);
    setVideoTexture(texture);
    
    return () => {
      video.pause();
      video.removeAttribute('src');
      video.load();
      texture.dispose();
    };
  }, []);

  useFrame((state) => {
    const p = scrollProgress.current;
    
    // Phase 2 triggers exactly as p goes from 1.0 to 2.0
    const phase2Progress = THREE.MathUtils.clamp(p - 1.0, 0, 1);
    
    // 1. Terrain Extrusion Animation
    if (materialRef.current) {
      // Extrude mountains as we transition smoothly between 1.0 and 2.0
      materialRef.current.displacementScale = phase2Progress * 5.0;
    }
    
    // 2. Cosmic Nebula Skybox Fade-in
    if (skyboxMaterialRef.current) {
      // Fade in the skybox specifically passing 1.0
      skyboxMaterialRef.current.opacity = phase2Progress;
    }
    
    // 3. Camera Gliding Animation
    const startZ = 5;
    const targetZ = startZ - (phase2Progress * 15.0); // push aggressively forward
    const targetY = 0 - (phase2Progress * 2.0);       // dip downward slightly towards the peaks
    
    // Smooth interpolations
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, targetZ, 0.05);
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, targetY, 0.05);
    
    // Angle the camera slightly up as we dip down to look at the horizon
    const targetRotX = phase2Progress * 0.15;
    state.camera.rotation.x = THREE.MathUtils.lerp(state.camera.rotation.x, targetRotX, 0.05);
  });

  return (
    <group>
      {/* 1. Cosmic Nebula Skybox */}
      <mesh>
        <sphereGeometry args={[50, 32, 32]} />
        {videoTexture ? (
          <meshBasicMaterial 
            ref={skyboxMaterialRef} 
            map={videoTexture} 
            side={THREE.BackSide}
            transparent={true}
            opacity={0} 
            depthWrite={false}
          />
        ) : (
          <meshBasicMaterial 
            ref={skyboxMaterialRef} 
            color="#050510" 
            side={THREE.BackSide}
            transparent={true}
            opacity={0} 
            depthWrite={false}
          />
        )}
      </mesh>
      
      {/* 2. Detailed Terrain Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2, -6]}>
        {/* Massive plane geometry for highly detailed displacement mapping */}
        <planeGeometry args={[15, 15, 512, 512]} />
        <meshStandardMaterial 
          ref={materialRef}
          map={baseMap}
          displacementMap={baseMap}
          displacementScale={0}
          emissiveMap={emissiveMap}
          emissive={'#ffaa00'} // Warm amber/gold for peak interaction
          emissiveIntensity={1.5}
          roughness={0.7}
          metalness={0.2}
        />
      </mesh>
      
      {/* 3. Scene Lighting for Terrain */}
      <ambientLight intensity={0.1} />
      {/* Keylight simulating ambient nebula glow */}
      <directionalLight position={[10, 10, -5]} intensity={2.0} color="#6688aa" />
      {/* Emissive Fill light originating from the horizon to rake across displacement peaks */}
      <pointLight position={[0, 1, -15]} intensity={3.5} color="#ffaa00" distance={30} />
    </group>
  );
}
