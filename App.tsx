import React, { useRef, useEffect, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import Scene from './components/Scene';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const scrollProgress = useRef(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!scrollContainerRef.current) return;

    // Create a proxy object to hold the scroll value 
    // since we want GSAP to animate a generic value linked to the ScrollTrigger scrub.
    const proxy = { value: 0 };

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: scrollContainerRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 1, // Smooth scrub
        onUpdate: (self) => {
          // Update the ref directly. Multiply progress by 2 since we are spanning two phases (0->1 and 1->2)
          scrollProgress.current = self.progress * 2;
        },
      },
    });

    // Animate the proxy value from 0 to 1
    tl.to(proxy, {
      value: 1,
      duration: 1,
      ease: 'none',
    });

    return () => {
      tl.kill();
      ScrollTrigger.getAll().forEach((st) => st.kill());
    };
  }, []);

  return (
    <div className="relative w-full h-[300vh] bg-black text-white overflow-x-hidden" ref={scrollContainerRef}>
      
      {/* 1. Global Full-Screen Fixed Canvas */}
      <div className="fixed top-0 left-0 w-full h-[100vh] z-0 pointer-events-none">
        <Canvas dpr={[1, 2]}>
          <Suspense fallback={null}>
            <Scene scrollProgress={scrollProgress} />
          </Suspense>
        </Canvas>
      </div>

      {/* 2. Brutalist UI Overlay (mix-blend-difference) */}
      <div className="fixed top-0 left-0 w-full h-[100vh] z-10 pointer-events-none mix-blend-difference flex flex-col justify-between p-8 md:p-12">
        <div className="flex justify-between items-start font-mono text-xs tracking-widest uppercase opacity-70 transition-opacity duration-1000">
          <div>PHASE_01 // PHASE_02</div>
          <div className="text-right">AWAKENING<br/>TERRAIN EXTRUSION</div>
        </div>
        
        <h1 className="font-sans font-bold text-6xl md:text-9xl leading-none tracking-tighter mix-blend-difference">
          SYNESTHESIA
          <span className="block text-xl md:text-3xl font-medium mt-4 tracking-normal opacity-90">
            01. THE EYE
          </span>
        </h1>
        
        <div className="absolute bottom-12 right-12 font-mono text-xs tracking-widest uppercase opacity-70 animate-pulse origin-bottom-right rotate-90 hidden md:block">
          SCROLL TO DIVE
        </div>
      </div>

    </div>
  );
}
