import React, { useEffect, useState, useRef } from 'react';
import Navbar from './components/Navbar';
import BackgroundElements from './components/BackgroundElements';
import UnifiedThreeDCanvas from './components/UnifiedThreeDCanvas';
import ForegroundElements from './components/ForegroundElements';
import BrandContent from './components/BrandContent';

export default function App() {
  // References to keep track of smooth values for physics ticks
  const lastScrollYRef = useRef<number>(0);
  const targetProgressRef = useRef<number>(0);
  const currentProgressRef = useRef<number>(0);
  const speedRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(Date.now());

  // Initialize global scroll handles on window to avoid undefined values before first render
  if (typeof window !== 'undefined') {
    (window as any).__scrollProgress = 0;
    (window as any).__scrollSpeed = 0;
    (window as any).__scrollDirection = 'down';
    (window as any).__wrapperType = 'toghu';
  }

  useEffect(() => {
    // Scroll event listener
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      // Calculate scroll limits
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      const rawProgress = totalHeight > 0 ? currentScrollY / totalHeight : 0;
      
      // Bound the progress cleanly between 0 and 1
      const boundedProgress = Math.min(1.0, Math.max(0.0, rawProgress));
      
      // Determine direction
      const currentDir = currentScrollY > lastScrollYRef.current ? 'down' : 'up';
      (window as any).__scrollDirection = currentDir;
      
      // Store raw targets
      targetProgressRef.current = boundedProgress;
      lastScrollYRef.current = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    // Run initially
    handleScroll();

    // Smooth continuous damping animation frame
    let animId: number;
    const smoothLoop = () => {
      const now = Date.now();
      const dt = Math.max(1, now - lastTimeRef.current);
      lastTimeRef.current = now;

      // Damp the progress (Low-pass filter for butter-smooth progress transitions)
      const diff = targetProgressRef.current - currentProgressRef.current;
      currentProgressRef.current += diff * 0.12; // speed factor

      // Calculate the approximate scroll velocity
      const velocity = Math.abs(diff) / dt;
      // Damp the velocity to keep the ripples from jerking suddenly
      speedRef.current += (velocity - speedRef.current) * 0.08;

      const progress = currentProgressRef.current;
      const speed = speedRef.current * 800;

      // Store in window global context for frame-rate synchronized canvas rendering (0 React Rerenders!)
      (window as any).__scrollProgress = progress;
      (window as any).__scrollSpeed = speed;

      // --- ULTRA OPTIMIZATION: Update Navbar elements directly via DOM to bypass React reconciler ---
      const pct = Math.floor(progress * 100);
      const progressBar = document.getElementById('navbar-progress-bar');
      const progressDot = document.getElementById('navbar-progress-dot');
      if (progressBar) progressBar.style.width = `${pct}%`;
      if (progressDot) progressDot.style.left = `calc(${pct}% - 4px)`;

      const setActiveNav = (activeId: string) => {
        ['nav-btn-source', 'nav-btn-roasting', 'nav-btn-collections', 'nav-btn-masterpiece'].forEach(id => {
          const btn = document.getElementById(id);
          if (btn) {
            if (id === activeId) {
              btn.classList.add('text-[#d4af37]', 'border-b', 'border-[#d4af37]', 'pb-1');
              btn.classList.remove('text-gray-400');
            } else {
              btn.classList.remove('text-[#d4af37]', 'border-b', 'border-[#d4af37]', 'pb-1');
              btn.classList.add('text-gray-400');
            }
          }
        });
      };

      if (progress < 0.22) {
        setActiveNav('nav-btn-source');
      } else if (progress >= 0.22 && progress < 0.48) {
        setActiveNav('nav-btn-roasting');
      } else if (progress >= 0.48 && progress < 0.73) {
        setActiveNav('nav-btn-collections');
      } else {
        setActiveNav('nav-btn-masterpiece');
      }

      animId = requestAnimationFrame(smoothLoop);
    };

    animId = requestAnimationFrame(smoothLoop);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <div id="main-scroller" className="relative w-full min-h-screen bg-[#080a08] text-white selection:bg-amber-500/30 selection:text-amber-200">
      
      {/* 1. STICKY / FIXED BACKGROUND STORY LAYERS */}
      {/* This container locks of the viewport size, holding the canvas and visual backdrops */}
      <div className="fixed inset-0 w-full h-full z-0 overflow-hidden pointer-events-none select-none">
        
        {/* Parallax Backgrounds */}
        <BackgroundElements />

        {/* Core 3D Interactive Canvas */}
        <UnifiedThreeDCanvas />

        {/* Floating Foreground Particles */}
        <ForegroundElements />

        {/* Ambient Dark Forest Mist Overlay */}
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black via-black/40 to-transparent pointer-events-none z-10 opacity-75" />
      </div>

      {/* 2. THE ELEGANT FLOATING STICKY HEADER */}
      <Navbar />

      {/* 3. SCROLLABLE BRAND TEXT CONTENT OVERLAYS */}
      {/* Absolute container that sits above the fixed graphic backgrounds */}
      <div className="relative w-full z-10">
        <BrandContent />
      </div>

    </div>
  );
}
