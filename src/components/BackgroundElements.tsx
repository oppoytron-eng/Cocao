import React, { useEffect, useRef } from 'react';

export default function BackgroundElements() {
  const bgRef = useRef<HTMLDivElement>(null);
  const mtCameroonRef = useRef<HTMLDivElement>(null);
  const sunbeamsRef = useRef<HTMLDivElement>(null);
  const soilRef = useRef<HTMLDivElement>(null);
  const sawaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let animId: number;

    const updateLayer = () => {
      const progress = (window as any).__scrollProgress || 0;

      // Parallax calculus
      const mtCameroonY = progress * 120;
      const soilY = -((progress - 0.25) * 80);

      // --- 1. Dynamic Background Gradient ---
      let bgGradient = 'radial-gradient(circle at center, #181818 0%, #060606 100%)';
      if (progress > 0.15 && progress <= 0.45) {
        const t = (progress - 0.15) / 0.3;
        bgGradient = `radial-gradient(circle at center, 
          ${interpolateColor('#181818', '#1a0d07', t)} 0%, 
          ${interpolateColor('#060606', '#090503', t)} 100%)`;
      } else if (progress > 0.45 && progress <= 0.75) {
        const t = (progress - 0.45) / 0.3;
        bgGradient = `radial-gradient(circle at center, 
          ${interpolateColor('#1a0d07', '#15110d', t)} 0%, 
          ${interpolateColor('#090503', '#050505', t)} 100%)`;
      } else if (progress > 0.75) {
        bgGradient = 'radial-gradient(circle at center, #1e1b15 0%, #050505 100%)';
      }

      if (bgRef.current) {
        bgRef.current.style.background = bgGradient;
      }

      // --- 2. Mount Cameroon Misty backgdrop ---
      if (mtCameroonRef.current) {
        if (progress < 0.45) {
          mtCameroonRef.current.style.display = 'flex';
          mtCameroonRef.current.style.opacity = String(Math.max(0, 1 - (progress / 0.4)));
          mtCameroonRef.current.style.transform = `translateY(${mtCameroonY}px)`;
        } else {
          mtCameroonRef.current.style.display = 'none';
        }
      }

      // --- 3. Sunbeams ---
      if (sunbeamsRef.current) {
        if (progress < 0.35) {
          sunbeamsRef.current.style.display = 'block';
          sunbeamsRef.current.style.opacity = String(Math.max(0, 0.35 * (1 - (progress / 0.32))));
        } else {
          sunbeamsRef.current.style.display = 'none';
        }
      }

      // --- 4. Volcanic soil ---
      if (soilRef.current) {
        if (progress > 0.15 && progress < 0.65) {
          soilRef.current.style.display = 'block';
          soilRef.current.style.opacity = String(calculateBoundaryOpacity(progress, 0.15, 0.28, 0.48, 0.62));
          soilRef.current.style.transform = `translateY(${soilY}px)`;
        } else {
          soilRef.current.style.display = 'none';
        }
      }

      // --- 5. Sawa Geometric Patterns ---
      if (sawaRef.current) {
        if (progress > 0.50) {
          sawaRef.current.style.display = 'block';
          sawaRef.current.style.opacity = String(progress < 0.70 ? (progress - 0.50) / 0.18 : 1);
        } else {
          sawaRef.current.style.display = 'none';
        }
      }

      animId = requestAnimationFrame(updateLayer);
    };

    animId = requestAnimationFrame(updateLayer);
    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <div 
      ref={bgRef}
      className="absolute inset-0 w-full h-full overflow-hidden select-none pointer-events-none transition-all duration-300 ease-out"
      style={{ background: 'radial-gradient(circle at center, #181818 0%, #060606 100%)' }}
    >
      {/* Top & Bottom Gold Geometric Toghu Pattern Borders */}
      <div 
        className="absolute top-0 left-0 w-full h-3.5 z-40 opacity-75" 
        style={{ 
          backgroundImage: 'repeating-linear-gradient(45deg, #d4af37 0, #d4af37 8px, transparent 8px, transparent 16px), repeating-linear-gradient(-45deg, #d4af37 0, #d4af37 8px, transparent 8px, transparent 16px)', 
          backgroundSize: '32px 32px' 
        }} 
      />
      <div 
        className="absolute bottom-0 left-0 w-full h-3.5 z-40 opacity-75" 
        style={{ 
          backgroundImage: 'repeating-linear-gradient(45deg, #d4af37 0, #d4af37 8px, transparent 8px, transparent 16px), repeating-linear-gradient(-45deg, #d4af37 0, #d4af37 8px, transparent 8px, transparent 16px)', 
          backgroundSize: '32px 32px' 
        }} 
      />
      
      {/* --- SCENE 1: Mount Cameroon misty backdrop --- */}
      <div 
        ref={mtCameroonRef}
        className="absolute inset-x-0 bottom-0 w-full h-[65%] flex items-end justify-center transition-opacity duration-700"
        style={{ opacity: 1 }}
      >
        <svg className="w-full h-full max-h-[480px] text-[#222E1F]/40" viewBox="0 0 1440 400" fill="none" preserveAspectRatio="none">
          <path d="M0 400 L0 300 C 150 220, 350 180, 500 130 C 680 70, 780 40, 900 80 C 1050 130, 1200 240, 1440 320 L1440 400 Z" fill="currentColor" />
          <path d="M0 400 L0 360 C 250 290, 480 230, 680 160 C 820 120, 920 150, 1100 210 C 1250 260, 1370 320, 1440 370 L1440 400 Z" fill="#1b2519/50" />
          <defs>
            <linearGradient id="mist-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#253521" stopOpacity="0" />
              <stop offset="50%" stopColor="#1e2c1b" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#0d160cf0" stopOpacity="1" />
            </linearGradient>
          </defs>
          <rect width="1440" height="400" fill="url(#mist-grad)" />
        </svg>
        <div className="absolute inset-x-0 bottom-12 h-32 bg-gradient-to-t from-[#152210] to-transparent opacity-85 mix-blend-screen" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0d160cf0] to-[#152210]/60 opacity-90" />
      </div>

      {/* --- SCENE 1: Tropical Sunbeams canopy cut --- */}
      <div 
        ref={sunbeamsRef}
        className="absolute inset-0 w-full h-full opacity-35 mix-blend-color-dodge pointer-events-none"
      >
        <div className="absolute -top-1/4 -left-1/4 w-[150%] h-[150%] bg-[radial-gradient(circle_at_25%_25%,rgba(242,193,78,0.25)_0%,rgba(0,0,0,0)_60%)] rotate-12 animate-[spin_120s_linear_infinite]" />
        <svg className="absolute top-0 right-0 w-[80%] h-full text-amber-200/20" viewBox="0 0 800 800" fill="none">
          <polygon points="100,-50 300,-50 150,850 -50,850" fill="currentColor" />
          <polygon points="400,-50 500,-50 300,850 200,850" fill="currentColor" />
          <polygon points="650,-50 820,-50 550,850 380,850" fill="currentColor" />
        </svg>
      </div>

      {/* --- SCENE 2: Volcanic Soil Baskets --- */}
      <div 
        ref={soilRef}
        className="absolute inset-x-0 bottom-0 w-full h-[50%] transition-opacity duration-500"
        style={{ display: 'none' }}
      >
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#140b07] via-[#21110a]/90 to-transparent" />
        <svg className="absolute bottom-4 left-1/2 -translate-x-1/2 w-full max-w-[1200px] h-32 opacity-15 text-yellow-800" viewBox="0 0 1000 100" fill="none" preserveAspectRatio="none">
          <pattern id="basket-weave" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M0 10 L20 10 M10 0 L10 20 M0 0 L20 20 M20 0 L0 20" stroke="currentColor" strokeWidth="1" />
          </pattern>
          <rect width="1000" height="100" fill="url(#basket-weave)" />
        </svg>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_100%,rgba(196,78,39,0.12)_0%,rgba(0,0,0,0)_70%)] animate-pulse" />
      </div>

      {/* --- SCENE 3 & 4: Sawa Geometric Backdrop --- */}
      <div 
        ref={sawaRef}
        className="absolute inset-0 w-full h-full transition-opacity duration-500"
        style={{ display: 'none' }}
      >
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#d4af37_1px,transparent_1px)] [background-size:32px_32px]" />
        <svg className="absolute -top-10 -right-10 w-96 h-96 text-amber-500/10 pointer-events-none" viewBox="0 0 200 200" fill="none">
          <rect x="50" y="50" width="100" height="100" rotate="45" stroke="currentColor" strokeWidth="0.5" />
          <rect x="65" y="65" width="70" height="70" rotate="45" stroke="currentColor" strokeWidth="0.5" />
          <circle cx="100" cy="100" r="30" stroke="currentColor" strokeWidth="0.5" strokeDasharray="3,3" />
          <line x1="0" y1="100" x2="200" y2="100" stroke="currentColor" strokeWidth="0.3" />
          <line x1="100" y1="0" x2="100" y2="200" stroke="currentColor" strokeWidth="0.3" />
        </svg>
        <svg className="absolute -bottom-20 -left-20 w-[450px] h-[450px] text-amber-500/10 pointer-events-none" viewBox="0 0 200 200" fill="none">
          <circle cx="100" cy="100" r="80" stroke="currentColor" strokeWidth="0.4" />
          <polygon points="100,20 180,100 100,180 20,100" stroke="currentColor" strokeWidth="0.5" />
          <polygon points="100,40 160,100 100,160 40,100" stroke="currentColor" strokeWidth="0.5" />
          <polygon points="100,60 140,100 100,140 60,100" stroke="currentColor" strokeWidth="1" strokeDasharray="1,4" />
        </svg>
      </div>
    </div>
  );
}

// Helper color interpolator to blend backgrounds gracefully
function interpolateColor(color1: string, color2: string, factor: number): string {
  const parseHex = (color: string) => {
    let hex = color.replace('#', '');
    if (hex.length === 3) {
      hex = hex.split('').map(h => h + h).join('');
    }
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    return [r, g, b];
  };

  try {
    const [r1, g1, b1] = parseHex(color1);
    const [r2, g2, b2] = parseHex(color2);

    const r = Math.round(r1 + (r2 - r1) * factor);
    const g = Math.round(g1 + (g2 - g1) * factor);
    const b = Math.round(b1 + (b2 - b1) * factor);

    return `rgb(${r}, ${g}, ${b})`;
  } catch (e) {
    return color1;
  }
}

// Fade in-and-out controller for background segments
function calculateBoundaryOpacity(
  progress: number,
  startFadeIn: number,
  fullIn: number,
  startFadeOut: number,
  fullOut: number
): number {
  if (progress < startFadeIn || progress > fullOut) return 0;
  if (progress >= fullIn && progress <= startFadeOut) return 1;
  if (progress >= startFadeIn && progress < fullIn) {
    return (progress - startFadeIn) / (fullIn - startFadeIn);
  }
  return 1 - (progress - startFadeOut) / (fullOut - startFadeOut);
}
