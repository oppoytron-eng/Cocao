import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Sparkles, ShoppingBag, Send, CheckCircle, Info, Award, ArrowDown, BookOpen, MapPin, Layers, RotateCw } from 'lucide-react';

interface Point3D {
  x: number;
  y: number;
  z: number;
}

interface Face3D {
  indices: number[];
  color: string;
}

// Helper function to shade colors for 3D depth effects
function shadeColor(color: string, percent: number): string {
  const f = parseInt(color.slice(1), 16);
  const t = percent < 0.5 ? 0 : 255;
  const p = percent < 0.5 ? (0.5 - percent) * 2 : (percent - 0.5) * 2;
  const R = f >> 16;
  const G = (f >> 8) & 0x00ff;
  const B = f & 0x0000ff;
  const getShade = (c: number) => {
    return Math.round(percent < 0.5 ? c * (1 - p) : c + (255 - c) * p);
  };
  return `#${((1 << 24) + (getShade(R) << 16) + (getShade(G) << 8) + getShade(B)).toString(16).slice(1)}`;
}

// Helper for bilinear interpolation on 3D faces
function bilinearInterpolate(
  p00: { x: number; y: number },
  p10: { x: number; y: number },
  p01: { x: number; y: number },
  p11: { x: number; y: number },
  tx: number,
  ty: number
) {
  const rx = (1 - tx) * p00.x + tx * p10.x;
  const ry = (1 - tx) * p00.y + tx * p10.y;
  const bx = (1 - tx) * p01.x + tx * p11.x;
  const by = (1 - tx) * p01.y + tx * p11.y;
  return {
    x: (1 - ty) * rx + ty * bx,
    y: (1 - ty) * ry + ty * by,
  };
}

// Dedicated 3D Chocolate Bar preview for the leaflet brochure
const BrochureChocolateCanvas = React.memo(function BrochureChocolateCanvas({ 
  wrapperType 
}: { 
  wrapperType: 'sawa' | 'toghu' 
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const mousePos = useRef({ x: 0, y: 0 });

  // Generate bar mesh vertices and faces locally
  const barMesh = useMemo(() => {
    const vertices: Point3D[] = [];
    const faces: Face3D[] = [];
    const width = 1.35;
    const height = 2.4;
    const depth = 0.22;

    // Outer corner coordinates
    vertices.push({ x: -width/2, y: -height/2, z: -depth/2 }); // 0
    vertices.push({ x: width/2,  y: -height/2, z: -depth/2 }); // 1
    vertices.push({ x: width/2,  y: height/2,  z: -depth/2 }); // 2
    vertices.push({ x: -width/2, y: height/2,  z: -depth/2 }); // 3
    vertices.push({ x: -width/2, y: -height/2, z: depth/2 }); // 4
    vertices.push({ x: width/2,  y: -height/2, z: depth/2 }); // 5
    vertices.push({ x: width/2,  y: height/2,  z: depth/2 }); // 6
    vertices.push({ x: -width/2, y: height/2,  z: depth/2 }); // 7

    faces.push({ indices: [0, 3, 2, 1], color: '#542914' }); // Back
    faces.push({ indices: [0, 1, 5, 4], color: '#3E1C0D' }); // Bottom
    faces.push({ indices: [3, 7, 6, 2], color: '#66371F' }); // Top
    faces.push({ indices: [0, 4, 7, 3], color: '#44200E' }); // Left
    faces.push({ indices: [1, 2, 6, 5], color: '#5E311A' }); // Right
    faces.push({ indices: [4, 5, 6, 7], color: '#613215' }); // Front

    return { vertices, faces };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let time = 0;

    const render = () => {
      time += 0.015;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Centered coordinates inside the booklet window
      const cx = w * 0.5;
      const cy = h * 0.5;
      const scale = 58;

      // Subtle tilt responsive to hover and time loop
      const baseSpin = time * 0.45;
      const hoverTiltX = isHovered ? (mousePos.current.y * 0.35) : 0;
      const hoverTiltY = isHovered ? (mousePos.current.x * 0.35) : 0;

      const rotX = 0.45 + Math.sin(time * 0.4) * 0.08 + hoverTiltX;
      const rotY = -0.32 + baseSpin + hoverTiltY;
      const rotZ = -0.12 + Math.cos(time * 0.2) * 0.04;

      const d = 500;

      // Coordinate projection
      const projectedVertices = barMesh.vertices.map((v) => {
        let x1 = v.x * Math.cos(rotZ) - v.y * Math.sin(rotZ);
        let y1 = v.x * Math.sin(rotZ) + v.y * Math.cos(rotZ);
        let z1 = v.z;

        let x2 = x1;
        let y2 = y1 * Math.cos(rotX) - z1 * Math.sin(rotX);
        let z2 = y1 * Math.sin(rotX) + z1 * Math.cos(rotX);

        let x3 = x2 * Math.cos(rotY) + z2 * Math.sin(rotY);
        let y3 = y2;
        let z3 = -x2 * Math.sin(rotY) + z2 * Math.cos(rotY);

        const fov = d / (d + z3);
        const px = cx + x3 * scale * fov;
        const py = cy + y3 * scale * fov;

        return { x: px, y: py, z: z3, rx: x3, ry: y3 };
      });

      // Shading sorted faces by Z depth
      const facesWithDepth = barMesh.faces.map((face, index) => {
        const pts = face.indices.map((idx) => projectedVertices[idx]);
        const centroidZ = pts.reduce((sum, p) => sum + p.z, 0) / pts.length;

        let normalVal = 0.5;
        if (pts.length >= 3) {
          const ux = pts[1].x - pts[0].x;
          const uy = pts[1].y - pts[0].y;
          const vx = pts[2].x - pts[0].x;
          const vy = pts[2].y - pts[0].y;
          const crossZ = ux * vy - uy * vx;
          normalVal = Math.min(1.0, Math.max(0.42, crossZ > 0 ? 0.95 : 0.50));
        }

        return {
          indices: face.indices,
          baseColor: face.color,
          centroidZ,
          light: normalVal,
          faceIndex: index
        };
      });

      facesWithDepth.sort((a, b) => b.centroidZ - a.centroidZ);

      facesWithDepth.forEach((face) => {
        ctx.save();
        const baseShade = shadeColor(face.baseColor || '#3E1C0A', face.light);
        ctx.fillStyle = baseShade;

        ctx.beginPath();
        face.indices.forEach((vIdx, i) => {
          const p = projectedVertices[vIdx];
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#270F04';
        ctx.lineWidth = 0.5;
        ctx.stroke();

        // Segments detail on front face (faceIndex === 5)
        if (face.faceIndex === 5 && projectedVertices.length >= 8) {
          const p4 = projectedVertices[4];
          const p5 = projectedVertices[5];
          const p6 = projectedVertices[6];
          const p7 = projectedVertices[7];

          for (let c = 0; c < 2; c++) {
            for (let r = 0; r < 3; r++) {
              const tX0 = 0.08 + c * 0.44;
              const tX1 = 0.08 + c * 0.44 + 0.40;
              const tY0 = 0.06 + r * 0.30;
              const tY1 = 0.06 + r * 0.30 + 0.26;

              const pt00 = bilinearInterpolate(p4, p5, p7, p6, tX0, tY0);
              const pt10 = bilinearInterpolate(p4, p5, p7, p6, tX1, tY0);
              const pt11 = bilinearInterpolate(p4, p5, p7, p6, tX1, tY1);
              const pt01 = bilinearInterpolate(p4, p5, p7, p6, tX0, tY1);

              ctx.fillStyle = '#3E1C0D';
              ctx.beginPath();
              ctx.moveTo(pt00.x, pt00.y);
              ctx.lineTo(pt10.x, pt10.y);
              ctx.lineTo(pt11.x, pt11.y);
              ctx.lineTo(pt01.x, pt01.y);
              ctx.closePath();
              ctx.fill();

              ctx.fillStyle = shadeColor('#733D1E', face.light);
              const inset = 0.12;
              const ptI00 = bilinearInterpolate(p4, p5, p7, p6, tX0 + inset * 0.1, tY0 + inset * 0.1);
              const ptI11 = bilinearInterpolate(p4, p5, p7, p6, tX1 - inset * 0.1, tY1 - inset * 0.1);

              ctx.fillRect(ptI00.x, ptI00.y, ptI11.x - ptI00.x, ptI11.y - ptI00.y);

              // Small golden seal inside each square
              ctx.strokeStyle = 'rgba(212, 175, 55, 0.75)';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.arc((ptI00.x + ptI11.x)/2, (ptI00.y + ptI11.y)/2, 2.5, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
        }

        // Beautiful Wrapper Pattern on bottom-half of bar
        if ((face.faceIndex === 5 || face.faceIndex === 4 || face.faceIndex === 1) && projectedVertices.length >= 8) {
          const p4 = projectedVertices[4];
          const p5 = projectedVertices[5];
          const p6 = projectedVertices[6];
          const p7 = projectedVertices[7];

          const wrapStartHeight = 0.44; 
          const footerHeight = 1.0;

          // Draw custom textured wrap
          ctx.fillStyle = wrapperType === 'sawa' ? '#081721' : '#0e0e0d'; 
          const ptLeftTorn = bilinearInterpolate(p4, p5, p7, p6, 0.0, wrapStartHeight);
          const ptRightTorn = bilinearInterpolate(p4, p5, p7, p6, 1.0, wrapStartHeight);

          ctx.beginPath();
          ctx.moveTo(ptLeftTorn.x, ptLeftTorn.y);

          // Serrated torn foil edge
          const jaggedPoints = 6;
          for (let j = 1; j < jaggedPoints; j++) {
            const hOffset = Math.sin(j * 1.5) * 0.035;
            const ptJ = bilinearInterpolate(p4, p5, p7, p6, j / jaggedPoints, wrapStartHeight + hOffset);
            ctx.lineTo(ptJ.x, ptJ.y);
          }

          ctx.lineTo(ptRightTorn.x, ptRightTorn.y);
          const ptRB = bilinearInterpolate(p4, p5, p7, p6, 1.0, footerHeight);
          const ptLB = bilinearInterpolate(p4, p5, p7, p6, 0.0, footerHeight);
          ctx.lineTo(ptRB.x, ptRB.y);
          ctx.lineTo(ptLB.x, ptLB.y);
          ctx.closePath();
          ctx.fill();

          // Shining aluminium tear border
          ctx.strokeStyle = '#F2F2F2';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(ptLeftTorn.x, ptLeftTorn.y);
          for (let j = 1; j < jaggedPoints; j++) {
            const hOffset = Math.sin(j * 1.5) * 0.035;
            const ptJ = bilinearInterpolate(p4, p5, p7, p6, j / jaggedPoints, wrapStartHeight + hOffset - 0.015);
            ctx.lineTo(ptJ.x, ptJ.y);
          }
          ctx.lineTo(ptRightTorn.x, ptRightTorn.y - 1.0);
          ctx.stroke();

          // Clip to wrap bounds to draw elegant ornamental parures
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(ptLeftTorn.x, ptLeftTorn.y);
          for (let j = 1; j < jaggedPoints; j++) {
            const hOffset = Math.sin(j * 1.5) * 0.035;
            const ptJ = bilinearInterpolate(p4, p5, p7, p6, j / jaggedPoints, wrapStartHeight + hOffset);
            ctx.lineTo(ptJ.x, ptJ.y);
          }
          ctx.lineTo(ptRightTorn.x, ptRightTorn.y);
          ctx.lineTo(ptRB.x, ptRB.y);
          ctx.lineTo(ptLB.x, ptLB.y);
          ctx.closePath();
          ctx.clip();

          if (wrapperType === 'sawa') {
            // Sawa Wave Overlay
            ctx.strokeStyle = '#2AA58D';
            ctx.lineWidth = 1.8;
            for (let offset = -0.4; offset < 1.4; offset += 0.25) {
              const pStart = bilinearInterpolate(p4, p5, p7, p6, offset, 0.58);
              const pCtrl1 = bilinearInterpolate(p4, p5, p7, p6, offset + 0.08, 0.52);
              const pCtrl2 = bilinearInterpolate(p4, p5, p7, p6, offset + 0.16, 0.94);
              const pEnd = bilinearInterpolate(p4, p5, p7, p6, offset + 0.24, 0.88);
              
              ctx.beginPath();
              ctx.moveTo(pStart.x, pStart.y);
              ctx.bezierCurveTo(pCtrl1.x, pCtrl1.y, pCtrl2.x, pCtrl2.y, pEnd.x, pEnd.y);
              ctx.stroke();

              // Gold highlight lines
              ctx.strokeStyle = '#D4AF37';
              ctx.lineWidth = 0.8;
              ctx.beginPath();
              ctx.moveTo(pStart.x + 2, pStart.y + 2);
              ctx.bezierCurveTo(pCtrl1.x + 2, pCtrl1.y + 2, pCtrl2.x + 2, pCtrl2.y + 2, pEnd.x + 2, pEnd.y + 2);
              ctx.stroke();
              ctx.strokeStyle = '#2AA58D';
              ctx.lineWidth = 1.8;
            }
          } else {
            // Toghu embroidery lines
            ctx.strokeStyle = '#DC2626'; // Deep Red
            ctx.lineWidth = 1.5;
            for (let offset = -0.3; offset < 1.3; offset += 0.2) {
              const pStart = bilinearInterpolate(p4, p5, p7, p6, offset, 0.55);
              const pMid = bilinearInterpolate(p4, p5, p7, p6, offset + 0.1, 0.75);
              const pEnd = bilinearInterpolate(p4, p5, p7, p6, offset, 0.95);

              ctx.beginPath();
              ctx.moveTo(pStart.x, pStart.y);
              ctx.lineTo(pMid.x, pMid.y);
              ctx.lineTo(pEnd.x, pEnd.y);
              ctx.stroke();

              // Cross lines in Toghu orange/gold
              ctx.strokeStyle = '#F59E0B'; // Orange-gold embroidery
              ctx.lineWidth = 1.0;
              ctx.beginPath();
              ctx.moveTo(pMid.x - 4, pMid.y);
              ctx.lineTo(pMid.x + 4, pMid.y);
              ctx.stroke();
            }
          }

          ctx.restore();
        }

        ctx.restore();
      });

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [wrapperType, isHovered]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    mousePos.current = { x, y };
  };

  return (
    <div 
      className="relative w-full h-44 rounded-xl overflow-hidden bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.28)_0%,rgba(10,10,10,0.95)_100%)] border border-[#d4af37]/20 flex items-center justify-center cursor-pointer group-hover:border-[#d4af37]/50 transition-all shadow-inner"
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <canvas 
        ref={canvasRef} 
        width={320} 
        height={176} 
        className="w-full h-full block touch-none"
      />
      <div className="absolute top-2 right-2 bg-black/60 px-2 py-0.5 rounded border border-white/5 text-[8px] font-mono tracking-widest text-[#d4af37] flex items-center gap-1">
        <RotateCw className="w-2.5 h-2.5 animate-spin" style={{ animationDuration: '4s' }} /> 3D INTERACTIF
      </div>
    </div>
  );
});

// Primary interactive folder booklet ("Petit dépliant") Component
function BrochureDepliant({
  wrapperType,
  flavorInfusion,
  contactName,
  setContactName,
  contactEmail,
  setContactEmail,
  contactMsg,
  setContactMsg,
  contactSubmitted,
  handleContactSubmit
}: {
  wrapperType: 'sawa' | 'toghu';
  flavorInfusion: 'vanilla' | 'pepper' | 'pure';
  contactName: string;
  setContactName: (val: string) => void;
  contactEmail: string;
  setContactEmail: (val: string) => void;
  contactMsg: string;
  setContactMsg: (val: string) => void;
  contactSubmitted: boolean;
  handleContactSubmit: (e: React.FormEvent) => void;
}) {
  const [activeVolet, setActiveVolet] = useState<'cover' | 'terroir' | 'contact'>('cover');

  return (
    <div className="lg:col-span-12 xl:col-span-5 bg-[#0a0a09] border-2 border-[#d4af37]/35 rounded-3xl p-1 shadow-2xl relative overflow-hidden group select-text">
      {/* 3D Gold trim and subtle paper seam lines on left or right representing physical folder folds */}
      <div className="absolute top-0 bottom-0 left-4 w-[1px] bg-white/5 border-l border-black/80 pointer-events-none" />
      <div className="absolute top-0 bottom-0 right-4 w-[1px] bg-white/5 border-l border-black/80 pointer-events-none" />
      
      {/* Golden leather-like bookmark header */}
      <div className="bg-[#121211] border-b border-[#d4af37]/20 px-5 py-4 flex flex-col gap-2 rounded-t-3xl relative">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#d4af37]" />
            <span className="text-[9px] uppercase font-mono tracking-[0.2em] text-[#d4af37]">DÉPLIANT TECHNIQUE EXCLUSIF</span>
          </div>
          <div className="px-2 py-0.5 rounded-full bg-[#d4af37]/10 text-[#d4af37] text-[8px] tracking-wider font-mono uppercase">
            Série Limitée Sawa
          </div>
        </div>
        <h3 className="font-display text-sm font-bold tracking-widest text-[#fdfdfd] uppercase">
          L'Écrin d'Or & de Cacao
        </h3>
      </div>

      {/* Fold tabs simulating brochure panels (leaves) */}
      <div className="grid grid-cols-3 border-b border-[#d4af37]/15 bg-black/60 relative z-20">
        <button
          type="button"
          onClick={() => setActiveVolet('cover')}
          className={`py-3 text-[9px] font-bold uppercase tracking-widest border-r border-[#d4af37]/15 transition-all text-center flex items-center justify-center gap-1 ${
            activeVolet === 'cover'
              ? 'bg-[#d4af37]/10 text-[#d4af37] border-b-2 border-b-[#d4af37]'
              : 'text-gray-400 hover:text-white hover:bg-neutral-900/40'
          }`}
        >
          <Layers className="w-3 h-3 shrink-0" /> Option 3D
        </button>

        <button
          type="button"
          onClick={() => setActiveVolet('terroir')}
          className={`py-3 text-[9px] font-bold uppercase tracking-widest border-r border-[#d4af37]/15 transition-all text-center flex items-center justify-center gap-1 ${
            activeVolet === 'terroir'
              ? 'bg-[#d4af37]/10 text-[#d4af37] border-b-2 border-b-[#d4af37]'
              : 'text-gray-400 hover:text-white hover:bg-neutral-900/40'
          }`}
        >
          <Award className="w-3 h-3 shrink-0" /> Le Secret
        </button>

        <button
          type="button"
          onClick={() => setActiveVolet('contact')}
          className={`py-3 text-[9px] font-bold uppercase tracking-widest transition-all text-center flex items-center justify-center gap-1 ${
            activeVolet === 'contact'
              ? 'bg-[#d4af37]/10 text-[#d4af37] border-b-2 border-b-[#d4af37]'
              : 'text-gray-400 hover:text-white hover:bg-neutral-900/40'
          }`}
        >
          <Send className="w-3 h-3 shrink-0" /> Échanger
        </button>
      </div>

      {/* Tactile Inner page body wrapper */}
      <div className="p-5 md:p-6 min-h-[380px] bg-gradient-to-b from-[#0e0e0d] to-[#040404] rounded-b-3xl relative">
        {/* Physical folding crease diagonal lighting shade */}
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/[0.015] to-black/30 pointer-events-none z-10" />

        <AnimatePresence mode="white">
          {/* VOLET 1: COVER COCO BAR SHOWN IN 3D */}
          {activeVolet === 'cover' && (
            <motion.div
              key="cover"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              className="space-y-4"
            >
              <p className="text-[11px] text-gray-300 font-light leading-relaxed">
                Visualisez votre création haut de gamme drapée d'un faste architectural. L'or de notre chocolat fondu se fige en une géométrie gravée, sublimée par la parure choisie :
              </p>

              {/* Interactive miniature 3D canvas */}
              <BrochureChocolateCanvas wrapperType={wrapperType} />

              <div className="p-3.5 rounded-xl border border-white/5 bg-neutral-950/60 font-mono text-[9px] text-gray-400 space-y-2">
                <div className="flex justify-between border-b border-white/5 pb-1.5">
                  <span className="text-gray-500">PARURE DÉCORATIVE :</span>
                  <span className="text-[#d4af37] font-bold uppercase">
                    {wrapperType === 'sawa' ? '👑 SAWA OCEANIC CREST' : '🔥 ROYAL TOGHU CHEVRON'}
                  </span>
                </div>
                <div className="flex justify-between border-b border-white/5 pb-1.5">
                  <span className="text-gray-500">PROFIL D'INFUSION :</span>
                  <span className="text-white font-semibold">
                    {flavorInfusion === 'vanilla' ? 'VANILLE DES CIMES' : flavorInfusion === 'pepper' ? 'POIVRE DE PENJA' : 'PUR EXTRA NOIR 92%'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">OR DE SOUDURE :</span>
                  <span className="text-[#d4af37]">FEUILLE DE 24 CARATS INCRUSTÉE</span>
                </div>
              </div>
            </motion.div>
          )}

          {/* VOLET 2: THE COCOA TERROIR SECRETS */}
          {activeVolet === 'terroir' && (
            <motion.div
              key="terroir"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              className="space-y-4"
            >
              <div className="flex items-center gap-2 text-white">
                <MapPin className="text-[#d4af37] w-4 h-4" />
                <h4 className="text-xs font-bold uppercase tracking-wider font-display">Géolocalisation du Terroir</h4>
              </div>

              <p className="text-[11px] text-gray-300 font-light leading-relaxed">
                Les fèves rares de variété <strong>Amelonado</strong> s'épanouissent exclusivement sur les sols fertiles enrichis par les sédiments volcaniques du mont Cameroun, à une altitude idéale de 1 200m.
              </p>

              {/* Infographic block with fine labels */}
              <div className="bg-neutral-950/60 border border-[#d4af37]/15 rounded-xl p-3.5 space-y-3 font-light text-[11px] text-gray-400">
                <div className="flex gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#d4af37]/20 flex items-center justify-center text-[#d4af37] font-mono text-[9px] shrink-0">1</div>
                  <div>
                    <h5 className="font-semibold text-white text-xs uppercase tracking-wide">Fermentation bananière</h5>
                    <p className="text-[10px] text-gray-450 font-light mt-0.5 leading-relaxed">7 jours sous d'épaisses feuilles de bananier sauvage pour développer l'arôme fruité originel.</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#d4af37]/20 flex items-center justify-center text-[#d4af37] font-mono text-[9px] shrink-0">2</div>
                  <div>
                    <h5 className="font-semibold text-white text-xs uppercase tracking-wide">Torréfaction au feu de chêne</h5>
                    <p className="text-[10px] text-gray-450 font-light mt-0.5 leading-relaxed">Lent brassage dans de grands chaudrons de cuivre alimentés par des braises locales.</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="w-5 h-5 rounded-full bg-[#d4af37]/20 flex items-center justify-center text-[#d4af37] font-mono text-[9px] shrink-0">3</div>
                  <div>
                    <h5 className="font-semibold text-white text-xs uppercase tracking-wide">L'infusion d'Or blanc de Penja</h5>
                    <p className="text-[10px] text-gray-450 font-light mt-0.5 leading-relaxed">Adjonction de poivre blanc mûr cueilli grain par grain dans les plantations volcaniques de Penja.</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* VOLET 3: MAITRE CHOCOLATIER CONTACT FORM */}
          {activeVolet === 'contact' && (
            <motion.div
              key="contact"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              className="space-y-4"
            >
              <div className="flex items-center gap-2">
                <Send className="text-[#d4af37] w-4 h-4" />
                <h4 className="text-xs font-bold uppercase tracking-wider font-display text-white">Correspondance Royale</h4>
              </div>
              <p className="text-[11px] text-gray-400 font-light leading-relaxed">
                Soumettez vos demandes de réservations personnalisées ou écrivez au Maître Chocolatier pour organiser des dégustations ceremoniales.
              </p>

              <form onSubmit={handleContactSubmit} className="space-y-3">
                <div>
                  <label className="text-[8px] uppercase font-mono tracking-[0.15em] text-gray-400">Nom Complet</label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Duc Joseph Sawa"
                    className="w-full mt-1.5 bg-neutral-950 border border-white/5 rounded-xl py-2 px-3 text-[11px] text-gray-200 focus:outline-none focus:border-[#d4af37] transition-all font-light"
                  />
                </div>

                <div>
                  <label className="text-[8px] uppercase font-mono tracking-[0.15em] text-gray-400">Adresse E-mail</label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="duc@sawaheritage.cm"
                    className="w-full mt-1.5 bg-neutral-950 border border-white/5 rounded-xl py-2 px-3 text-[11px] text-gray-200 focus:outline-none focus:border-[#d4af37] transition-all font-light"
                  />
                </div>

                <div>
                  <label className="text-[8px] uppercase font-mono tracking-[0.15em] text-gray-400">Détails de la demande d'information</label>
                  <textarea
                    rows={2}
                    required
                    value={contactMsg}
                    onChange={(e) => setContactMsg(e.target.value)}
                    placeholder="Votre message..."
                    className="w-full mt-1.5 bg-neutral-950 border border-white/5 rounded-xl py-2 px-3 text-[11px] text-gray-200 focus:outline-none focus:border-[#d4af37] transition-all resize-none font-light leading-relaxed h-[62px]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#d4af37]/80 hover:bg-[#d4af37] hover:text-black text-white font-bold tracking-[0.15em] border border-[#d4af37]/30 rounded-xl transition-all duration-300 text-[9px] uppercase cursor-pointer"
                >
                  Envoyer mon Message d'Héritage
                </button>
              </form>

              <AnimatePresence>
                {contactSubmitted && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="p-2.5 bg-green-500/10 border border-green-500/30 rounded-xl text-green-300 text-[10px] flex items-center gap-2 font-mono uppercase tracking-wider"
                  >
                    <CheckCircle className="w-3.5 h-3.5 text-green-400 shrink-0" />
                    <span>Message enregistré ! Envoi simulé.</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Cameroon Cocoa domain trademark watermark coordinates info */}
        <div className="mt-6 pt-4 border-t border-white/5 text-[9px] text-gray-500 space-y-1.5">
          <div className="flex justify-between font-mono">
            <span>COORDONNÉES DU DOMAINE</span>
            <span className="text-[#d4af37]">4.1167° N, 9.2333° E</span>
          </div>
          <div className="flex justify-between font-mono">
            <span>MODÈLE DE CONCHE</span>
            <span className="text-[#d4af37]">GRANIT VOLCANIQUE NATUREL</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const BrandContent = React.memo(function BrandContent() {
  // Order system state
  const [selectedPack, setSelectedPack] = useState<'single' | 'trio' | 'royal'>('trio');
  const [wrapperType, setWrapperType] = useState<'toghu' | 'sawa'>('toghu');
  const [flavorInfusion, setFlavorInfusion] = useState<'vanilla' | 'pepper' | 'pure'>('vanilla');
  const [orderQuantity, setOrderQuantity] = useState<number>(1);
  const [orderPlaced, setOrderPlaced] = useState<boolean>(false);
  
  // Synchronize wrapper selection to global window context for real-time 3D canvas rendering
  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).__wrapperType = wrapperType;
    }
  }, [wrapperType]);
  
  // Contact state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [contactSubmitted, setContactSubmitted] = useState(false);

  // Prices in CFA Francs (FCFA)
  const prices = {
    single: 7500,
    trio: 20000,
    royal: 45000
  };

  const currentPriceObj = {
    single: { name: 'Tablette de Domaine Unique', desc: '1x Tablette de 100g sous emballage fait main' },
    trio: { name: 'Trio Héritage Toghu', desc: '3x Tablettes de 100g (Variétés infusées)' },
    royal: { name: 'Coffret Découverte Royale Sawa', desc: '6x Tablettes présentées sur plateau de cèdre' }
  };

  const handleOrderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setOrderPlaced(true);
    setTimeout(() => {
      setOrderPlaced(false);
    }, 5000);
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactSubmitted(true);
    setTimeout(() => {
      setContactSubmitted(false);
      setContactName('');
      setContactEmail('');
      setContactMsg('');
    }, 4000);
  };

  return (
    <div className="relative w-full z-30 select-text">
      
      {/* -------------------------------------------------------------
          SCENE 1: THE HERO (THE SACRED COCOA POD)
          ------------------------------------------------------------- */}
      <section className="min-h-screen w-full flex items-center justify-start px-6 md:px-16" id="hero-sec">
        <div className="max-w-2xl text-left bg-black/60 p-8 md:p-10 rounded-2xl border border-[#d4af37]/20 backdrop-blur-md shadow-2xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#d4af37]/5 border border-[#d4af37]/35 rounded-full text-[#d4af37] text-[10px] tracking-[0.25em] uppercase mb-6 font-mono">
            <Sparkles className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>Grand Cru d'Origine Camerounaise</span>
          </div>
          
          <h1 className="font-display text-5xl md:text-6xl lg:text-7xl font-black tracking-wider text-white leading-tight uppercase">
            LA CABOSSE <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#e5ca70] via-[#d4af37] to-[#b18e24] drop-shadow-sm font-extrabold">SACRÉE</span>
          </h1>
          
          <p className="mt-6 text-gray-300 font-sans text-xs md:text-sm leading-relaxed max-w-lg tracking-[0.05em] font-light">
            Nourrie sur les pentes brumeuses et volcaniques du mont Cameroun, notre cabosse d'exception naît d'un terroir unique pour offrir les fèves anciennes les plus précieuses au monde. Découvrez un héritage façonné par la fertilité de nos sols et des siècles d'artisanat.
          </p>

          <div className="mt-8 flex flex-wrap gap-4 items-center">
            <a 
              href="#masterpiece-sec" 
              className="px-7 py-3 bg-[#d4af37] hover:bg-white text-black font-bold text-[10px] rounded-full transition-all duration-300 tracking-[0.2em] uppercase inline-flex items-center gap-2 shadow-lg shadow-amber-500/5 cursor-pointer"
            >
              Acquérir une Tablette
            </a>
            <a 
              href="#harvest-sec" 
              className="px-7 py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold text-[10px] rounded-full transition-all duration-300 tracking-[0.2em] uppercase cursor-pointer"
            >
              Notre Voyage Gustatif
            </a>
          </div>

          {/* Quick Specifications Info Bar */}
          <div className="mt-12 grid grid-cols-3 gap-6 max-w-md pt-8 border-t border-[#d4af37]/15">
            <div>
              <div className="text-[9px] text-gray-500 uppercase tracking-[0.2em] font-mono">Altitude</div>
              <div className="text-base font-bold font-display text-[#d4af37] mt-1">1 200m</div>
            </div>
            <div>
              <div className="text-[9px] text-gray-500 uppercase tracking-[0.2em] font-mono">Variété</div>
              <div className="text-base font-bold font-display text-white mt-1">Amelonado</div>
            </div>
            <div>
              <div className="text-[9px] text-gray-500 uppercase tracking-[0.2em] font-mono">Intensité</div>
              <div className="text-base font-bold font-display text-white mt-1">Noir 92%</div>
            </div>
          </div>
        </div>

        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 opacity-60 animate-bounce">
          <span className="text-[8px] tracking-[0.3em] uppercase font-mono text-gray-400">Défiler pour révéler les fèves de cacao</span>
          <ArrowDown className="w-4 h-4 text-[#d4af37]" />
        </div>
      </section>

      {/* -------------------------------------------------------------
          SCENE 2: THE HARVEST & ROASTING
          ------------------------------------------------------------- */}
      <section className="min-h-screen w-full flex items-center justify-end px-6 md:px-16" id="harvest-sec">
        <div className="max-w-xl text-left bg-black/75 p-8 md:p-10 rounded-2xl border border-[#d4af37]/20 backdrop-blur-md shadow-2xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#d4af37]/5 border border-[#d4af37]/35 rounded-full text-[#d4af37] text-[10px] tracking-[0.25em] uppercase mb-6 font-mono">
            <Award className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>Étape 02 — Torréfaction Volcanique</span>
          </div>

          <h2 className="font-display text-3xl md:text-4xl font-extrabold text-white tracking-wider leading-tight uppercase">
            RECOULÉ AUX <span className="block mt-1 text-[#d4af37] font-normal font-sans tracking-widest text-[20px]">BRAISES DE LA TERRE</span>
          </h2>

          <p className="mt-6 text-gray-300 font-sans text-xs md:text-sm leading-relaxed font-light tracking-[0.05em]">
            Lorsque la cabosse d'or s'ouvre, elle révèle un cœur scintillant de graines de cacao fraîches enrobées d'un mucilage blanc nacré. Récoltées et fendues à la main selon des méthodes ancestrales, les fèves subissent une lente torréfaction au bois de chêne et d'eucalyptus dans de grands chaudrons de cuivre posés sur les sols volcaniques de Limbe.
          </p>

          <p className="mt-4 text-gray-400 font-sans text-xs md:text-sm leading-relaxed font-light tracking-[0.05em]">
            Le profil aromatique se transforme de façon spectaculaire. Sous l'effet d'une chaleur intense et maîtrisée, les pellicules de fève s'élèvent tandis qu'un parfum d'amandes grillées, de cèdre et de terre volcanique s'imprègne profondément dans l'essence de chaque fève noire de notre héritage camerounais.
          </p>

          {/* Dynamic interactive feature point highlights styled in high-end design pattern */}
          <div className="mt-8 space-y-6 pt-6 border-t border-[#d4af37]/15">
            <div className="flex items-start gap-4">
              <div className="w-6 h-6 shrink-0 rounded-full border border-[#d4af37] flex items-center justify-center text-[10px] font-bold font-mono text-[#d4af37]">I</div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-white">Fermentation sous bananiers</h4>
                <p className="text-xs text-gray-400 mt-1 font-light leading-relaxed">Les fèves reposent dans des paniers enveloppés de feuilles de bananier sauvage pour développer une complexité fruitée et florale.</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-6 h-6 shrink-0 rounded-full border border-[#d4af37] flex items-center justify-center text-[10px] font-bold font-mono text-[#d4af37]">II</div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-white">Flux Thermique Traditionnel</h4>
                <p className="text-xs text-gray-400 mt-1 font-light leading-relaxed">Les braises de bois d'eucalyptus sont méticuleusement régulées par nos maîtres pour préserver les huiles aromatiques.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------
          SCENE 3: THE LIQUID GOLD
          ------------------------------------------------------------- */}
      <section className="min-h-screen w-full flex items-center justify-start px-6 md:px-16" id="liquid-sec">
        <div className="max-w-xl text-left bg-black/75 p-8 md:p-10 rounded-2xl border border-[#d4af37]/20 backdrop-blur-md shadow-2xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#d4af37]/5 border border-[#d4af37]/35 rounded-full text-[#d4af37] text-[10px] tracking-[0.25em] uppercase mb-6 font-mono">
            <Info className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>Étape 03 — Conchage Velours</span>
          </div>

          <h2 className="font-display text-3xl md:text-4xl font-extrabold text-white tracking-wider uppercase">
            OR LIQUIDE <span className="text-[#d4af37] block mt-1 font-sans font-light tracking-[0.1em] text-[20px]">EN PLEIN FLUX</span>
          </h2>

          <p className="mt-6 text-gray-300 font-sans text-xs md:text-sm leading-relaxed font-light tracking-[0.05em]">
            Soyez témoin de la transformation ultime : les fèves torréfiées d'exception sont broyées avec patience pour se liquéfier en une splendide onde de chocolat noir biologique, brillante et d'un velouté incomparable. Le chocolat ondule et réagit dynamiquement à votre mouvement de défilement, offrant une simulation physique de sa structure fluide.
          </p>

          <p className="mt-4 text-gray-400 font-sans text-xs md:text-sm leading-relaxed font-light tracking-[0.05em]">
            Cette liqueur de cacao originelle est délicatement mariée avec des trésors forestiers locaux, tels que la vanille noire sauvage et le rarissime poivre blanc de Penja cueilli à la main, apportant une subtile étincelle d'arômes fins et une longueur en bouche exquise.
          </p>

          {/* Clean modern layout metrics instead of classic bullet style */}
          <div className="mt-8 grid grid-cols-2 gap-4 pt-6 border-t border-[#d4af37]/15">
            <div className="flex items-center gap-2.5 text-xs text-gray-300 font-light tracking-wide">
              <span className="w-1.5 h-1.5 rounded-full bg-[#d4af37]" />
              <span>Infusion Poivre de Penja</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-gray-300 font-light tracking-wide">
              <span className="w-1.5 h-1.5 rounded-full bg-[#d4af37]" />
              <span>Miel Sauvage & Fèves de Vanille</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-gray-400 font-light tracking-wide">
              <span className="w-1.5 h-1.5 rounded-full bg-[#d4af37]" />
              <span>Agriculture Biologique Locale</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-gray-400 font-light tracking-wide">
              <span className="w-1.5 h-1.5 rounded-full bg-[#d4af37]" />
              <span>Sucre Bio de Canne Pur</span>
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------
          SCENE 4: FOOTER SECTION (THE FINISHED MASTERPIECE)
          ------------------------------------------------------------- */}
      <section className="min-h-screen w-full flex flex-col justify-between py-16 px-6 md:px-16" id="masterpiece-sec">
        
        {/* Intro header */}
        <div className="max-w-2xl mx-auto text-center mt-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#d4af37]/5 border border-[#d4af37]/35 rounded-full text-[#d4af37] text-[10px] tracking-[0.25em] uppercase mb-6 font-mono">
            <Shield className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>Le Chef-d'œuvre Ultime</span>
          </div>

          <h2 className="font-display text-3xl md:text-5xl font-black text-white tracking-wider leading-tight uppercase">
            CHOISISSEZ VOTRE CRÉATION
          </h2>
          <p className="mt-4 text-gray-400 font-sans text-xs md:text-sm max-w-lg mx-auto font-light leading-relaxed tracking-wide">
            L'or de notre chocolat liquide se fige en une tablette géométrique épurée, sublimée par de splendides parures traditionnelles Toghu ou des motifs aquatiques Sawa, le tout serti dans un luxueux papier d'or froissé fait à la main.
          </p>
        </div>

        {/* E-Commerce Interactive Bento Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 max-w-7xl w-full mx-auto mt-12 items-start">
          
          {/* E-Commerce Order Panel (Left Column: covers 7 cols) */}
          <div className="lg:col-span-12 xl:col-span-7 bg-[#0b0b0b]/90 border border-[#d4af37]/20 rounded-2xl p-6 md:p-8 backdrop-blur-md shadow-2xl">
            <h3 className="font-display text-xl font-bold text-white flex items-center gap-2.5 uppercase tracking-wide">
              <ShoppingBag className="text-[#d4af37] w-5 h-5" />
              Sélection & Réservation Artisanal
            </h3>
            
            <form onSubmit={handleOrderSubmit} className="mt-6 space-y-6">
              
              {/* Option 1: Choose Package Size */}
              <div>
                <label className="text-[10px] uppercase font-mono tracking-[0.2em] text-[#d4af37]">1. Sélectionner le format du Coffret</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
                  <button
                    type="button"
                    onClick={() => setSelectedPack('single')}
                    className={`p-4 rounded-xl text-left border transition-all duration-300 cursor-pointer ${
                      selectedPack === 'single'
                        ? 'border-[#d4af37] bg-[#d4af37]/10 text-white'
                        : 'border-white/10 bg-white/5 text-gray-300 hover:border-[#d4af37]/40 hover:bg-white/10'
                    }`}
                  >
                    <div className="font-bold text-xs uppercase tracking-wider">Origine Unique</div>
                    <div className="text-[10px] text-gray-400 mt-1 font-light">1x Tablette de 100g</div>
                    <div className="text-base font-bold text-[#d4af37] mt-3">{prices.single.toLocaleString('fr-FR')} FCFA</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedPack('trio')}
                    className={`p-4 rounded-xl text-left border transition-all duration-300 cursor-pointer ${
                      selectedPack === 'trio'
                        ? 'border-[#d4af37] bg-[#d4af37]/10 text-white'
                        : 'border-white/10 bg-white/5 text-gray-300 hover:border-[#d4af37]/40 hover:bg-white/10'
                    }`}
                  >
                    <div className="font-bold text-xs uppercase tracking-wider">Trio Toghu</div>
                    <div className="text-[10px] text-gray-400 mt-1 font-light">Meilleure vente / Lot de 3</div>
                    <div className="text-base font-bold text-[#d4af37] mt-3">{prices.trio.toLocaleString('fr-FR')} FCFA</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedPack('royal')}
                    className={`p-4 rounded-xl text-left border transition-all duration-300 cursor-pointer ${
                      selectedPack === 'royal'
                        ? 'border-[#d4af37] bg-[#d4af37]/10 text-white'
                        : 'border-white/10 bg-white/5 text-gray-300 hover:border-[#d4af37]/40 hover:bg-white/10'
                    }`}
                  >
                    <div className="font-bold text-xs uppercase tracking-wider">Dégustation Royale</div>
                    <div className="text-[10px] text-gray-400 mt-1 font-light">Sertie / Coffret de 6</div>
                    <div className="text-base font-bold text-[#d4af37] mt-3">{prices.royal.toLocaleString('fr-FR')} FCFA</div>
                  </button>
                </div>
              </div>

              {/* Option 2: Choose Sawa/Toghu Wrapper Theme */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                   <label className="text-[10px] uppercase font-mono tracking-[0.2em] text-[#d4af37]">2. Motif Graphique Traditionnel</label>
                  <div className="flex gap-2.5 mt-3">
                    <button
                      type="button"
                      onClick={() => setWrapperType('toghu')}
                      className={`flex-1 py-3 px-4 rounded-xl border text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                        wrapperType === 'toghu'
                          ? 'border-[#d4af37] bg-[#d4af37]/10 text-white'
                          : 'border-white/10 bg-white/5 text-gray-400 hover:border-[#d4af37]/40'
                      }`}
                    >
                      👑 Toghu Royal
                    </button>
                    <button
                      type="button"
                      onClick={() => setWrapperType('sawa')}
                      className={`flex-1 py-3 px-4 rounded-xl border text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                        wrapperType === 'sawa'
                          ? 'border-[#d4af37] bg-[#d4af37]/10 text-white'
                          : 'border-white/10 bg-white/5 text-gray-400 hover:border-[#d4af37]/40'
                      }`}
                    >
                      🌊 Sawa Océan
                    </button>
                  </div>
                </div>

                {/* Option 3: Spice flavor Infusion */}
                <div>
                  <label className="text-[10px] uppercase font-mono tracking-[0.2em] text-[#d4af37]">3. Profil Aromatique de Recette</label>
                  <select
                    value={flavorInfusion}
                    onChange={(e: any) => setFlavorInfusion(e.target.value)}
                    className="w-full mt-3 bg-neutral-900 border border-white/10 rounded-xl py-3.5 px-4 text-xs text-gray-200 focus:outline-none focus:border-[#d4af37] transition-all"
                  >
                    <option value="vanilla" className="bg-neutral-900 font-light">Vanille Sauvage des Cimes & Miel</option>
                    <option value="pepper" className="bg-neutral-900 font-light">Poivre Blanc de Penja "Diamant"</option>
                    <option value="pure" className="bg-neutral-900 font-light">Pur Domaine Volcanique Sans Arômes (92%)</option>
                  </select>
                </div>
              </div>

              {/* Option 4: Quantity & Live Pricing calculation */}
              <div className="pt-6 border-t border-[#d4af37]/15 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="text-gray-450 text-xs font-mono uppercase tracking-wider">Quantité :</span>
                  <div className="flex items-center border border-white/10 rounded-lg bg-black overflow-hidden font-mono text-sm">
                    <button
                      type="button"
                      onClick={() => setOrderQuantity(Math.max(1, orderQuantity - 1))}
                      className="px-3.5 py-1.5 hover:bg-white/5 text-gray-350 transition-all font-bold cursor-pointer"
                    >
                      -
                    </button>
                    <span className="px-5 font-semibold text-white">{orderQuantity}</span>
                    <button
                      type="button"
                      onClick={() => setOrderQuantity(orderQuantity + 1)}
                      className="px-3.5 py-1.5 hover:bg-white/5 text-gray-355 transition-all font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="text-right font-mono">
                  <div className="text-[9px] uppercase tracking-wider text-gray-400">Valeur Totale Simulée</div>
                  <div className="text-2xl font-extrabold font-display text-[#d4af37] mt-0.5">
                    {(prices[selectedPack] * orderQuantity).toLocaleString('fr-FR')} FCFA
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <button
                type="submit"
                className="w-full py-4 bg-[#d4af37] hover:bg-white text-black font-extrabold uppercase tracking-[0.2em] text-[10px] rounded-full transition-all duration-300 shadow-xl shadow-amber-500/5 flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                Lancer la Réservation Simulée
              </button>

              <AnimatePresence>
                {orderPlaced && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="p-4 bg-green-500/10 border border-green-500/30 rounded-xl text-green-300 text-xs flex items-center gap-3 font-light leading-relaxed"
                  >
                    <CheckCircle className="w-5 h-5 shrink-0 text-green-400" />
                    <div>
                      <span className="font-bold text-[#d4af37]">Récolte Sacrée Réservée !</span> Votre demande de simulation de commande a été enregistrée avec succès pour <strong>{orderQuantity}x {currentPriceObj[selectedPack].name}</strong>, sous motif d'emballage <strong>{wrapperType.toUpperCase()}</strong> et infusion de parfum <strong>{flavorInfusion.toUpperCase()}</strong>.
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

            </form>
          </div>

          {/* Contact Inquiry Panel transformed into an interactive luxury booklet (dépliant) */}
          <BrochureDepliant 
            wrapperType={wrapperType}
            flavorInfusion={flavorInfusion}
            contactName={contactName}
            setContactName={setContactName}
            contactEmail={contactEmail}
            setContactEmail={setContactEmail}
            contactMsg={contactMsg}
            setContactMsg={setContactMsg}
            contactSubmitted={contactSubmitted}
            handleContactSubmit={handleContactSubmit}
          />

        </div>

        {/* Elegant Footer Sawa Trademark Credit links */}
        <div className="mt-20 max-w-7xl mx-auto w-full pt-8 border-t border-white/5 flex flex-col sm:flex-row justify-between items-center gap-4 text-[10px] text-gray-500">
          <div className="tracking-wide text-center sm:text-left font-light">
            &copy; 2026 KRYSTAL COCOA. Tous droits réservés. Préservé par les Curateurs du Grand Sawa & les Guildes Toghu.
          </div>
          <div className="flex gap-6 uppercase font-mono tracking-wider">
            <a href="#hero-sec" className="hover:text-[#d4af37] transition-all">La Source</a>
            <a href="#harvest-sec" className="hover:text-[#d4af37] transition-all">Torréfaction</a>
            <a href="#liquid-sec" className="hover:text-[#d4af37] transition-all">Collections</a>
            <a href="#masterpiece-sec" className="hover:text-[#d4af37] transition-all">Commander</a>
          </div>
        </div>

      </section>
    </div>
  );
});

export default BrandContent;
