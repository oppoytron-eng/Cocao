import React, { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  vRot: number;
  scale: number;
  opacity: number;
  type: 'leaf' | 'blossom' | 'husk' | 'splash' | 'gold';
  color: string;
  extra1?: number; // width factor
  extra2?: number; // custom curve phase
}

export default function ForegroundElements() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const prevProgressRef = useRef<number>(0);

  // Initialize particles list
  useEffect(() => {
    const particles: Particle[] = [];

    // Scene 1: Leaves & Blossoms (around 25 particles)
    for (let i = 0; i < 24; i++) {
      particles.push({
        x: Math.random() * 100, // percentage x
        y: Math.random() * 120 - 20, // percentage y
        vx: (Math.random() - 0.5) * 0.4,
        vy: -0.5 - Math.random() * 1.5, // fast upward
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.05,
        scale: 0.5 + Math.random() * 1.0,
        opacity: 0.8,
        type: Math.random() > 0.4 ? 'leaf' : 'blossom',
        color: Math.random() > 0.5 ? '#2B5329' : '#4E8A42', // leaf colors
        extra1: 15 + Math.random() * 20, // size in px
        extra2: Math.random() * Math.PI // wiggle phase
      });
    }

    // Scene 2: Roasted Husks (around 25 particles)
    for (let i = 0; i < 28; i++) {
      const flyLeft = Math.random() > 0.5;
      particles.push({
        x: 40 + Math.random() * 20, // center-ish
        y: 20 + Math.random() * 60,
        vx: flyLeft ? -1.5 - Math.random() * 3.5 : 1.5 + Math.random() * 3.5, // shoot sideways
        vy: (Math.random() - 0.5) * 1.2,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.15,
        scale: 0.4 + Math.random() * 0.8,
        opacity: 0, // invisible initially
        type: 'husk',
        color: Math.random() > 0.6 ? '#542E1B' : '#724128', // rich roasted husk
        extra1: 12 + Math.random() * 15, // segment radius
        extra2: Math.random() * Math.PI
      });
    }

    // Scene 3: Chocolate Splashes (around 30 particles)
    for (let i = 0; i < 35; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.5 + Math.random() * 3.0;
      particles.push({
        x: 50, // radiate from center
        y: 50,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.1,
        scale: 0.1, // starts tiny
        opacity: 0,
        type: 'splash',
        color: Math.random() > 0.4 ? '#33190E' : '#231109', // rich liquid dark chocolate
        extra1: 5 + Math.random() * 12, // final max size
        extra2: Math.random() * 0.5 // delay or phase descriptor
      });
    }

    // Scene 4: Crisp Gold Foil Flakes (around 45 particles)
    for (let i = 0; i < 45; i++) {
      particles.push({
        x: Math.random() * 100,
        y: 100 + Math.random() * 50, // start low (burst upwards)
        vx: (Math.random() - 0.5) * 0.8,
        vy: -4 - Math.random() * 6, // strong burst negative y
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.12,
        scale: 0.3 + Math.random() * 0.7,
        opacity: 0,
        type: 'gold',
        color: Math.random() > 0.5 ? '#F8D26C' : '#D4AF37', // glowing / metallic gold
        extra1: 6 + Math.random() * 14, // size in px
        extra2: Math.random() * Math.PI // floating wave phase
      });
    }

    particlesRef.current = particles;
  }, []);

  // Update loop and resize handler
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;

    const resizeCanvas = () => {
      const pRatio = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * pRatio;
      canvas.height = rect.height * pRatio;
      ctx.scale(pRatio, pRatio);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Render loop
    const render = () => {
      const w = canvas.width / (window.devicePixelRatio || 1);
      const h = canvas.height / (window.devicePixelRatio || 1);

      ctx.clearRect(0, 0, w, h);

      const curProgress = (window as any).__scrollProgress || 0;
      const curScrollSpeed = (window as any).__scrollSpeed || 0;
      const curDirection = (window as any).__scrollDirection || 'down';

      // Determine delta progress
      const pDiff = curProgress - prevProgressRef.current;
      const progressDelta = Math.abs(pDiff);
      prevProgressRef.current = curProgress;

      // Update and Draw particles based on current scene progress
      const particles = particlesRef.current;

      particles.forEach((p) => {
        // --- 1. Scene 1 Particles: Leaves & Blossoms (Mainly visible when progress < 0.35) ---
        if (p.type === 'leaf' || p.type === 'blossom') {
          // Adjust opacity based on progress
          p.opacity = curProgress < 0.32 ? Math.max(0, 1 - (curProgress / 0.28)) : 0;

          if (p.opacity > 0) {
            // Movement modulated heavily by scrolling progress
            // As user scrolls, leaves rush up rapidly
            const scrollFactor = pDiff * 1400; // rapid scroll reaction
            p.y += p.vy * 0.3 + (scrollFactor * 1.5);
            p.x += p.vx * 0.3 + Math.sin(p.extra2! + curProgress * p.vy) * 0.15;
            p.rotation += p.vRot + (pDiff * 2);

            // Wrap margins
            if (p.y < -50) { p.y = h + 50; p.x = Math.random() * w; }
            if (p.y > h + 50) { p.y = -50; p.x = Math.random() * w; }
            if (p.x < -50) p.x = w + 50;
            if (p.x > w + 50) p.x = -50;

            const px = (p.x / 100) * w;
            const py = p.y;

            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(p.rotation);
            ctx.globalAlpha = p.opacity;

            if (p.type === 'leaf') {
              // Draw glossy green cocoa leaf shape
              ctx.fillStyle = p.color;
              ctx.beginPath();
              ctx.ellipse(0, 0, p.extra1!, p.extra1! * 0.45, 0, 0, Math.PI * 2);
              ctx.fill();
              // Veins
              ctx.strokeStyle = '#8EDF82';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(-p.extra1!, 0);
              ctx.lineTo(p.extra1!, 0);
              ctx.stroke();
            } else {
              // Draw white delicate cocoa blossom
              ctx.fillStyle = '#FFFFFF';
              const s = p.extra1! * 0.5;
              // 5 petals
              for (let j = 0; j < 5; j++) {
                ctx.rotate((Math.PI * 2) / 5);
                ctx.beginPath();
                ctx.ellipse(0, -s, s * 0.6, s, 0, 0, Math.PI * 2);
                ctx.fill();
              }
              // Blossom center-bead (sacred pink/gold center)
              ctx.fillStyle = '#C45162';
              ctx.beginPath();
              ctx.arc(0, 0, s * 0.35, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#ECD464';
              ctx.beginPath();
              ctx.arc(0, 0, s * 0.18, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }
        }

        // --- 2. Scene 2 Particles: Roasted Husks (Mainly visible 0.22 - 0.74) ---
        if (p.type === 'husk') {
          const visible = curProgress > 0.22 && curProgress < 0.74;
          if (visible) {
            // Fade in and out
            const entryFade = Math.min(1, (curProgress - 0.22) / 0.08);
            const exitFade = Math.min(1, (0.74 - curProgress) / 0.08);
            p.opacity = entryFade * exitFade;

            // Shoot sideways rapidly when scroll direction moves
            const scrollFactor = pDiff * 2500; // high speed sideways shoot
            p.x += p.vx * 0.2 + (scrollFactor * (p.vx > 0 ? 1 : -1));
            p.y += p.vy * 0.2;
            p.rotation += p.vRot + (pDiff * 4);

            // Re-spawn or wrap-around limits
            if (p.x < -100) p.x = w + 100;
            if (p.x > w + 100) p.x = -100;

            const px = (p.x / 100) * w;
            const py = (p.y / 100) * h;

            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(p.rotation);
            ctx.globalAlpha = p.opacity;

            // Draw detailed curved roasted husk plate
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(0, 0, p.extra1!, 0, Math.PI * 1.3, false);
            ctx.quadraticCurveTo(-p.extra1! * 0.5, -p.extra1! * 0.2, 0, 0);
            ctx.closePath();
            ctx.fill();

            // Highlight-edge
            ctx.strokeStyle = '#EBEBEB4D'; // subtle outline
            ctx.lineWidth = 0.5;
            ctx.stroke();

            ctx.restore();
          } else {
            p.opacity = 0;
          }
        }

        // --- 3. Scene 3 Particles: Chocolate Droplets / Splashes (Radially flying toward user, 0.22 - 0.76) ---
        if (p.type === 'splash') {
          const activeRange = curProgress > 0.22 && curProgress < 0.76;
          if (activeRange) {
            const entryFade = Math.min(1, (curProgress - 0.22) / 0.08);
            const exitFade = Math.min(1, (0.76 - curProgress) / 0.08);
            const progressIntensity = entryFade * exitFade;

            // Droplets drift outward and scale up to mimic depth
            // Continuous motion + extra push on scroll
            const speedMultiplier = 1.0 + Math.abs(pDiff) * 80.0;
            p.scale += 0.015 * speedMultiplier;
            
            // Radially projecting
            p.x += p.vx * 0.15 * speedMultiplier;
            p.y += p.vy * 0.15 * speedMultiplier;
            p.opacity = Math.min(1.0, (1.0 - p.scale) * 1.5) * progressIntensity;

            // Reset if scaled too close (near-plane exit)
            if (p.scale >= 1.0 || p.x < -20 || p.x > 120 || p.y < -20 || p.y > 120) {
              p.scale = 0.05;
              p.x = 45 + Math.random() * 10;
              p.y = 45 + Math.random() * 10;
              // recalculate random radial paths
              const angle = Math.random() * Math.PI * 2;
              const sp = 0.4 + Math.random() * 2.5;
              p.vx = Math.cos(angle) * sp;
              p.vy = Math.sin(angle) * sp;
            }

            const px = (p.x / 100) * w;
            const py = (p.y / 100) * h;
            const rSize = p.scale * p.extra1! * 4;

            ctx.save();
            ctx.translate(px, py);
            ctx.globalAlpha = p.opacity;

            // Apply blur filter on canvas context when droplet is very close (depth of field)
            const isFuzzy = p.scale > 0.65;
            if (isFuzzy) {
              ctx.filter = `blur(${Math.min(5, (p.scale - 0.65) * 12)}px)`;
            }

            // Draw liquid droplets with shiny reflection
            const grad = ctx.createRadialGradient(-rSize * 0.2, -rSize * 0.2, rSize * 0.1, 0, 0, rSize);
            grad.addColorStop(0, '#663B23'); // lighter center highlight
            grad.addColorStop(0.4, p.color);
            grad.addColorStop(1, '#0C0603'); // shadow outer edge
            ctx.fillStyle = grad;

            ctx.beginPath();
            ctx.arc(0, 0, rSize, 0, Math.PI * 2);
            ctx.fill();

            // Shiny specular white dot
            ctx.fillStyle = '#FFFFFF80';
            ctx.beginPath();
            ctx.arc(-rSize * 0.35, -rSize * 0.35, rSize * 0.12, 0, Math.PI * 2);
            ctx.fill();

            if (isFuzzy) {
              ctx.filter = 'none';
            }
            ctx.restore();
          } else {
            p.opacity = 0;
            p.scale = 0.1;
          }
        }

        // --- 4. Scene 4 Particles: Gold Foil Flakes / Sparks (0.73 - 1.0) ---
        if (p.type === 'gold') {
          const activeRange = curProgress > 0.72;
          if (activeRange) {
            // On scroll progress cross 0.73, there was a sudden burst. We update particles y positions
            if (p.opacity === 0) {
              // Burst trigger initialized
              p.opacity = 0.95;
              p.y = h * 0.85 + Math.random() * 50; 
              p.x = 10 + Math.random() * 80; // wide span
            }

            // Physics loop: float downward under smooth gravity, drift sideways
            // Boost falling velocity if scroll goes down
            const velocityAdjustment = curDirection === 'down' ? Math.abs(pDiff) * 350 : 0;
            const scrollAscent = pDiff * -400; // scroll reaction

            p.vy += 0.08; // gravity
            p.vy = Math.min(2.5, p.vy); // cap vertical speed
            p.y += p.vy * 0.6 + velocityAdjustment + scrollAscent;
            
            p.extra2! += 0.03;
            p.x += p.vx * 0.4 + Math.sin(p.extra2!) * 0.25;
            p.rotation += p.vRot + (pDiff * 3);

            // Re-wrap to top if float past screen
            if (p.y > h + 20) {
              p.y = -10;
              p.vy = 0.5 + Math.random() * 1.5;
              p.x = Math.random() * 100;
            }

            const px = (p.x / 100) * w;
            const py = p.y;
            const size = p.extra1!;

            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(p.rotation);
            ctx.globalAlpha = p.opacity;

            // Draw crisp shard foil shape
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.moveTo(-size, -size * 0.4);
            ctx.lineTo(size * 0.5, -size);
            ctx.lineTo(size, size * 0.3);
            ctx.lineTo(-size * 0.2, size);
            ctx.closePath();
            ctx.fill();

            // Shiny specular facet
            ctx.fillStyle = '#FFFFFF90';
            ctx.beginPath();
            ctx.moveTo(-size * 0.5, -size * 0.2);
            ctx.lineTo(0, -size * 0.5);
            ctx.lineTo(0, size * 0.5);
            ctx.closePath();
            ctx.fill();

            ctx.restore();
          } else {
            p.opacity = 0.0;
          }
        }
      });

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, []); // Run animation frame loop EXACTLY ONCE on mount, reading values dynamically from refs. No performance drop!

  return (
    <canvas 
      ref={canvasRef} 
      className="absolute inset-0 w-full h-full z-20 pointer-events-none select-none"
    />
  );
}
