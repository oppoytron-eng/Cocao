import React, { useEffect, useRef, useMemo } from 'react';
import { Point3D, Face3D, BeanData } from '../types';

export default function UnifiedThreeDCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Interactive Mouse Tilt state in references to fully eliminate component re-renders on mousemove
  const mousePosRef = useRef({ x: 0, y: 0 });
  const targetMousePosRef = useRef({ x: 0, y: 0 });
  const hoveredRef = useRef(false);
  
  // Internal rotation values for smooth continuous rotation
  const spinAngleRef = useRef<number>(0);
  const waveTimeRef = useRef<number>(0);

  // Capture mouse coordinates over canvas
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1; // -1 to 1
    const y = ((e.clientY - rect.top) / rect.height) * 2 - 1; // -1 to 1
    targetMousePosRef.current = { x, y };
  };

  const handleMouseEnter = () => {
    hoveredRef.current = true;
  };
  
  const handleMouseLeave = () => {
    hoveredRef.current = false;
    targetMousePosRef.current = { x: 0, y: 0 };
  };

  // Create 3D meshes EXACTLY ONCE on mount to avoid heavy CPU math recalculations on scroll frames
  const podMesh = useMemo(() => generatePodMesh(), []);
  const openedPodMesh = useMemo(() => generateOpenedPodMesh(), []);
  const openedPodSeeds = useMemo(() => generateOpenedPodSeeds(), []);
  const beansList = useMemo(() => generateBeansCluster(), []);
  const barMesh = useMemo(() => generateChocolateBarMesh(), []);

  // Render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const handleResize = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    const render = () => {
      const w = canvas.width / (window.devicePixelRatio || 1);
      const h = canvas.height / (window.devicePixelRatio || 1);
      
      ctx.clearRect(0, 0, w, h);

      const curProgress = (window as any).__scrollProgress || 0;
      const curScrollSpeed = (window as any).__scrollSpeed || 0;

      // Smoothly interpolate mouse coordinates inside continuous frame animation loop (0% React rerender)
      if (hoveredRef.current) {
        mousePosRef.current.x += (targetMousePosRef.current.x - mousePosRef.current.x) * 0.15;
        mousePosRef.current.y += (targetMousePosRef.current.y - mousePosRef.current.y) * 0.15;
      } else {
        mousePosRef.current.x += (0 - mousePosRef.current.x) * 0.15;
        mousePosRef.current.y += (0 - mousePosRef.current.y) * 0.15;
      }

      // Spin update
      spinAngleRef.current += 0.007; // steady rotation
      // Wave time update (speeds up on rapid scrolling)
      const waveVel = 0.035 + (curScrollSpeed * 0.35);
      waveTimeRef.current += waveVel;

      const time = waveTimeRef.current;
      const spin = spinAngleRef.current;

      // Mouse tilt offsets
      const pitchTilt = mousePosRef.current.y * 0.45;
      const yawTilt = mousePosRef.current.x * 0.55;

      // Responsive layout offsets - ensures effects are never hidden or blocked by the text panel cards!
      const isDesktop = w > 868;

      // Draw depending on progress zones
      if (curProgress < 0.25) {
        // --- SCENE 1: FLOATING COCOA POD ---
        // Progress: 0.0 to 0.25
        const sceneProgress = curProgress / 0.25; // 0 to 1
        
        // Scale and position: slides down as scenes shift
        const scale = 125 * (1 - sceneProgress * 0.1);
        const cy = h * 0.48;
        // Shift to the right margin on desktop because Section 1 text is strictly left-aligned
        const cx = isDesktop ? w * 0.68 : w * 0.5;

        // Custom 3D rotations for Scene 1
        const rotX = 0.2 + pitchTilt;
        const rotY = spin + yawTilt;
        const rotZ = 0.15;

        // Splitting progress threshold: pod begins to split apart halfway through Scene 1 to reveal seeds inside
        const splitProgress = Math.max(0, (sceneProgress - 0.35) / 0.65); // 0 to 1
        const separation = splitProgress * 65; // slide apart in pixels

        if (splitProgress > 0) {
          // Left half of the pod (clipped) sliding left
          draw3DModel(ctx, cx - separation, cy, scale * 1.15, rotX, rotY, rotZ, podMesh, 1.0 - sceneProgress, true, false);
          // Right half of the pod (clipped) sliding right
          draw3DModel(ctx, cx + separation, cy, scale * 1.15, rotX, rotY, rotZ, podMesh, 1.0 - sceneProgress, false, true);

          // Draw the exquisite glistening ivory-white seeds of the sacred pod nestled inside!
          drawBeansCluster(
            ctx,
            cx,
            cy,
            scale * 1.15,
            rotY * 0.45, // slow elegant spinning
            pitchTilt,
            openedPodSeeds,
            '#F4EFEB', // Glistening creamy ivory white pulp seeds
            (1.0 - sceneProgress) * Math.min(1.0, splitProgress * 2.0),
            time,
            0 // they don't slide/fall down yet in Scene 1
          );
        } else {
          // Render the beautifully crafted unopened cocoa pod rotating
          draw3DModel(ctx, cx, cy, scale * 1.15, rotX, rotY, rotZ, podMesh, 1.0 - sceneProgress, false, false);
        }

      } else if (curProgress >= 0.25 && curProgress < 0.50) {
        // --- SCENE 2: THE LIQUID GOLD CONCHING WAVES (Replaces previous roasting) ---
        // Progress: 0.25 to 0.50
        const sceneProgress = (curProgress - 0.25) / 0.25; // 0 to 1

        // Waves flow full screen width elegantly
        const rippleIntensity = 20 + curScrollSpeed * 125;
        const waveY = h * (0.45 + (1 - sceneProgress) * 0.15); 

        drawLiquidChocolate(ctx, w, h, waveY, time, rippleIntensity, sceneProgress);

        // EXTRA COCONUT TRANSITION: Draw the roasted raw seeds melting/falling down into the liquid waves!
        // To avoid right-aligned Section 2 text on desktop, we center/draw beans on the LEFT side of the screen!
        const beansOpacity = Math.max(0, 1.0 - sceneProgress * 2.0);
        if (beansOpacity > 0) {
          const cyBeans = h * 0.42 + (sceneProgress * h * 0.25);
          const cxBeans = isDesktop ? w * 0.30 : w * 0.5;
          // Render with individual animations mapped per seed
          drawBeansCluster(ctx, cxBeans, cyBeans, 85, spin * 1.25 + yawTilt, pitchTilt, beansList, '#2A1108', beansOpacity, time, sceneProgress);
        }

      } else if (curProgress >= 0.50 && curProgress < 0.75) {
        // --- SCENE 3: CHOCOLATE BAR FORMING & EMERGING (Replaces previous liquid) ---
        // Progress: 0.50 to 0.75
        const sceneProgress = (curProgress - 0.50) / 0.25; // 0 to 1

        // Position: Chocolate bar emerges and rises from the liquid gold waves
        // Section 3 text is left-aligned. We shift the bar on desktop from w * 0.70 to w * 0.50 as it solidifies,
        // landing centered for Section 4!
        const cx = isDesktop ? w * (0.70 - sceneProgress * 0.20) : w * 0.5;
        // Rises much higher and smoother: matching Scene 4's height seamlessly (Ends at 0.18 instead of 0.36)
        const cy = h * (0.68 - sceneProgress * 0.50); 
        // Larger scaling to look heroic and transition into Scene 4 seamlessly (Ends at 165)
        const scale = 165 * (0.68 + sceneProgress * 0.32);

        // Seamless rotating entrance
        const rotX = 0.45 + pitchTilt + (1 - sceneProgress) * 0.6;
        const rotY = -0.32 + yawTilt + (spin * 0.65) * (1 - sceneProgress) + sceneProgress * 0.6;
        const rotZ = -0.15 - (1 - sceneProgress) * 0.3;

        const barOpacity = Math.min(1.0, sceneProgress * 2.5);

        // Glistening residual waves overlay fading out at the bottom
        const waveOpacity = Math.max(0, 1.0 - sceneProgress * 1.8);
        if (waveOpacity > 0) {
          const residualWaveY = h * 0.6 + (sceneProgress * h * 0.3);
          ctx.save();
          ctx.globalAlpha = waveOpacity;
          drawLiquidChocolate(ctx, w, h, residualWaveY, time, 18, sceneProgress);
          ctx.restore();
        }

        draw3DChocolateBar(ctx, cx, cy, scale, rotX, rotY, rotZ, barMesh, barOpacity, sceneProgress);

      } else if (curProgress >= 0.75) {
        // --- SCENE 4: FINISHED MASTERPIECE (GOLD-TOGHU WRAPPED CHOCOLATE BAR INTERACTIVE EXHIBIT) ---
        // Progress: 0.75 to 1.0
        const sceneProgress = (curProgress - 0.75) / 0.25; // 0 to 1

        // Centered inside the gap of the bento checkout columns, floating much higher to align with header focus!
        const cx = w * 0.5;
        const cy = h * 0.18; // places the bar in upper-center, above checkout selection grids
        const scale = 165; 

        // Smooth interactive breathing float rotation
        const rotX = 0.45 + pitchTilt;
        const rotY = -0.32 + yawTilt + Math.sin(spin * 0.3) * 0.22;
        const rotZ = -0.10 + Math.cos(spin * 0.15) * 0.05;

        const barOpacity = 1.0;

        // Draw a luxurious gold halo/gradient reflection backdrop to stand out the 3D details
        const glowRad = scale * 1.5;
        const auraGlow = ctx.createRadialGradient(cx, cy, scale * 0.1, cx, cy, glowRad);
        auraGlow.addColorStop(0, 'rgba(212, 175, 55, 0.16)'); // gold core
        auraGlow.addColorStop(0.5, 'rgba(122, 29, 58, 0.04)'); // burgundy border
        auraGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.fillStyle = auraGlow;
        ctx.beginPath();
        ctx.arc(cx, cy, glowRad, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        draw3DChocolateBar(ctx, cx, cy, scale, rotX, rotY, rotZ, barMesh, barOpacity, 1.0);
      }

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, []); // Run animation frame loop EXACTLY ONCE on mount, reading values dynamically from refs. No performance drop!

  return (
    <div 
      className="absolute inset-0 w-full h-full z-10 flex items-center justify-center cursor-cell"
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <canvas ref={canvasRef} className="w-full h-full max-w-[850px] max-h-[850px] aspect-square block" />
    </div>
  );
}

// ==========================================
// MATHEMATICAL 3D MESH GENERATION HELPERS
// ==========================================

function generatePodMesh(): { vertices: Point3D[]; faces: Face3D[] } {
  const vertices: Point3D[] = [];
  const faces: Face3D[] = [];

  const latSegments = 45;
  const lonSegments = 50;

  for (let lat = 0; lat <= latSegments; lat++) {
    const u = (lat / latSegments) * Math.PI - Math.PI / 2; // -pi/2 to pi/2
    const cosU = Math.cos(u);
    const sinU = Math.sin(u);

    for (let lon = 0; lon < lonSegments; lon++) {
      const v = (lon / lonSegments) * Math.PI * 2; // 0 to 2pi
      const cosV = Math.cos(v);
      const sinV = Math.sin(v);

      // 10 deep natural vertical ribs characteristic of Kamerun Amelonado pods
      const ridgeFactor = Math.cos(10 * v);
      const grooveFactor = 0.15 * ridgeFactor;

      // Complex multi-frequency procedural noise/perturbations for organic texture
      const bumpiness = 0.035 * Math.sin(18 * u) * Math.sin(10 * v) + 0.012 * Math.sin(36 * u);

      // Pod shape styling: bulging middle, highly tapered/pointy extremities using powers
      const podShape = Math.cos(u);
      const profile = Math.pow(podShape, 0.72) * (1.0 - Math.pow(Math.sin(u), 6.0)) * (1.0 + grooveFactor + bumpiness);

      // Simple organic asymmetric perturbations to the physical coords
      const noiseX = 0.018 * Math.sin(15 * u) * Math.cos(12 * v) + 0.008 * Math.cos(28 * u) * Math.sin(24 * v);
      const noiseY = 0.012 * Math.cos(11 * u) * Math.sin(14 * v);
      const noiseZ = 0.018 * Math.sin(13 * u) * Math.sin(13 * v) + 0.008 * Math.cos(31 * u) * Math.cos(25 * v);

      const x = cosU * cosV * profile * 1.5 + noiseX;
      const y = sinU * 2.5 + noiseY;
      const z = cosU * sinV * profile * 1.5 + noiseZ;

      vertices.push({ x, y, z });
    }
  }

  // Create solid faces with detailed dual-layer organic coloring
  for (let lat = 0; lat < latSegments; lat++) {
    const latProgress = lat / latSegments;

    for (let lon = 0; lon < lonSegments; lon++) {
      const i0 = lat * lonSegments + lon;
      const i1 = lat * lonSegments + ((lon + 1) % lonSegments);
      const i2 = (lat + 1) * lonSegments + ((lon + 1) % lonSegments);
      const i3 = (lat + 1) * lonSegments + lon;

      const faceAngle = (lon / lonSegments) * Math.PI * 2;

      // Color based on vertical ridges (0 is groove valley, 1 is peak ridge)
      const normRidge = (Math.cos(10 * faceAngle) + 1.0) / 2.0;

      // Interpolate deeply: deep bordeaux/violet grooves (#1A0B10) with saffron golden-amber ridges (#D4AF37)
      const baseColor = interpolateHexColor('#1A0B10', '#D4AF37', normRidge);

      // Stem attachment blending factor at extremities (elevate powers to restrict transition area to far tips)
      const tipFactor = Math.pow(Math.abs(latProgress - 0.5) * 2.0, 4.0);

      // Blend seamlessly into olive green (#2A3A10) simulating organic chlorophyll stem structures at ends
      const finalColor = interpolateHexColor(baseColor, '#2A3A10', tipFactor);

      faces.push({
        indices: [i0, i1, i2, i3],
        color: finalColor
      });
    }
  }

  return { vertices, faces };
}

function generateBeansCluster(): BeanData[] {
  const beans: BeanData[] = [];
  const count = 38;

  for (let i = 0; i < count; i++) {
    // Generate a tight organic cluster spiral (representing cocoa pod inner cavity)
    const angle = i * 1.25; 
    const radius = 0.3 + (i * 0.045); 
    const h = -1.5 + (i * 0.08); // cluster stacked vertically

    beans.push({
      pos: {
        x: Math.cos(angle) * radius + (Math.random() - 0.5) * 0.15,
        y: h,
        z: Math.sin(angle) * radius + (Math.random() - 0.5) * 0.15
      },
      rot: {
        x: Math.random() * Math.PI * 2,
        y: Math.random() * Math.PI * 2,
        z: Math.random() * Math.PI * 2
      },
      scale: {
        x: 0.28 + Math.random() * 0.12,
        y: 0.15 + Math.random() * 0.08,
        z: 0.18 + Math.random() * 0.08
      },
      seed: Math.random()
    });
  }

  return beans;
}

function generateChocolateBarMesh(): { vertices: Point3D[]; faces: Face3D[] } {
  // Generate a neat premium rectangular block representing a partitioned chocolate bar
  // Grid: 2 columns, 3 rows = 6 segments
  const vertices: Point3D[] = [];
  const faces: Face3D[] = [];

  const width = 1.6;
  const height = 2.8;
  const depth = 0.25;

  // We define a box grid model. It has detailed compartments
  // To keep math simple and robust, we formulate the 8 outer corners
  // + detailed nested segments. Let's create an elegant angled plate block.
  
  // Custom design coordinates of 8 corner vertices:
  // Back corners
  vertices.push({ x: -width/2, y: -height/2, z: -depth/2 }); // 0
  vertices.push({ x: width/2,  y: -height/2, z: -depth/2 }); // 1
  vertices.push({ x: width/2,  y: height/2,  z: -depth/2 }); // 2
  vertices.push({ x: -width/2, y: height/2,  z: -depth/2 }); // 3

  // Front corners
  vertices.push({ x: -width/2, y: -height/2, z: depth/2 }); // 4
  vertices.push({ x: width/2,  y: -height/2, z: depth/2 }); // 5
  vertices.push({ x: width/2,  y: height/2,  z: depth/2 }); // 6
  vertices.push({ x: -width/2, y: height/2,  z: depth/2 }); // 7

  // Faces
  // Back face (flat shadow)
  faces.push({ indices: [0, 3, 2, 1], color: '#271107' });
  // Bottom face
  faces.push({ indices: [0, 1, 5, 4], color: '#1B0B04' });
  // Top face
  faces.push({ indices: [3, 7, 6, 2], color: '#3A1909' });
  // Left face
  faces.push({ indices: [0, 4, 7, 3], color: '#241005' });
  // Right face
  faces.push({ indices: [1, 2, 6, 5], color: '#3E1C0A' });
  // Front face (the main segment face)
  faces.push({ indices: [4, 5, 6, 7], color: '#311407' });

  return { vertices, faces };
}

// ==========================================
// 3D GRAPHICS PROJECTION PIPELINE
// ==========================================

function draw3DModel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  rotX: number,
  rotY: number,
  rotZ: number,
  mesh: { vertices: Point3D[]; faces: Face3D[] },
  opacity: number,
  clipLeft: boolean = false,
  clipRight: boolean = false
) {
  // Projection variables
  const d = 500; // perspective depth

  // Rotate and project all vertices
  const projectedVertices = mesh.vertices.map((v) => {
    // 3D Rotations
    // 1. Z-roll
    let x1 = v.x * Math.cos(rotZ) - v.y * Math.sin(rotZ);
    let y1 = v.x * Math.sin(rotZ) + v.y * Math.cos(rotZ);
    let z1 = v.z;

    // 2. X-pitch
    let x2 = x1;
    let y2 = y1 * Math.cos(rotX) - z1 * Math.sin(rotX);
    let z2 = y1 * Math.sin(rotX) + z1 * Math.cos(rotX);

    // 3. Y-yaw
    let x3 = x2 * Math.cos(rotY) + z2 * Math.sin(rotY);
    let y3 = y2;
    let z3 = -x2 * Math.sin(rotY) + z2 * Math.cos(rotY);

    // 2D Perspective Projection
    const fovScale = d / (d + z3);
    const px = cx + x3 * scale * fovScale;
    const py = cy + y3 * scale * fovScale;

    return { x: px, y: py, z: z3, rx: x3 }; // keep projected coordinates and translated Z
  });

  // Calculate face centroids and normal-vectors to apply lighting & painter's depth logic
  const facesWithDepth = mesh.faces.map((face, index) => {
    const pts = face.indices.map((idx) => projectedVertices[idx]);
    
    // Average Z depth for rendering order
    const centroidZ = pts.reduce((sum, p) => sum + p.z, 0) / pts.length;
    
    // Average original raw X coordinates of vertices in the face to support splitting/clipping
    const rawXCentroid = face.indices.reduce((sum, idx) => sum + mesh.vertices[idx].x, 0) / face.indices.length;

    // Direct flat lighting calculation using cross products on first 3 points of the polygon
    let normalIntensity = 0.5;
    if (pts.length >= 3) {
      const p0 = pts[0];
      const p1 = pts[1];
      const p2 = pts[2];

      const ux = p1.x - p0.x;
      const uy = p1.y - p0.y;
      const vx = p2.x - p0.x;
      const vy = p2.y - p0.y;

      // Normal Z direction cross product
      const nz = ux * vy - uy * vx;
      
      // Specular shine factor
      normalIntensity = Math.min(1.0, Math.max(0.08, (nz > 0 ? 0.85 : 0.25)));
    }

    return {
      indices: face.indices,
      baseColor: face.color,
      centroidZ,
      rawXCentroid,
      light: normalIntensity
    };
  });

  // Sort back to front (painter's algorithm)
  facesWithDepth.sort((a, b) => b.centroidZ - a.centroidZ);

  // Render sorted polygons
  facesWithDepth.forEach((face) => {
    // Clip halves for cracking pod animation
    if (clipLeft && face.rawXCentroid > 0.05) return;
    if (clipRight && face.rawXCentroid < -0.05) return;

    ctx.save();
    ctx.globalAlpha = opacity;

    // Apply lighting luminosity modifier to color
    const shadedColor = shadeColor(face.baseColor || '#5E104D', face.light);
    ctx.fillStyle = shadedColor;
    ctx.strokeStyle = clipLeft || clipRight ? 'rgba(0,0,0,0)' : shadeColor(shadedColor, 0.45); // outline
    ctx.lineWidth = 0.4;

    ctx.beginPath();
    face.indices.forEach((vIdx, i) => {
      const p = projectedVertices[vIdx];
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  });
}

// 2D Draw beans cluster helper with high-fidelity individual bean animations (single motions)
function drawBeansCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  rotSpin: number,
  tiltPitch: number,
  beans: BeanData[],
  beanColor: string,
  opacity: number,
  time: number = 0,
  sceneProgress: number = 0
) {
  // Simple 3D projection for each bean
  const rotatedBeans = beans.map((b) => {
    // 1. Individual float and wave wiggle (single motion per bean)
    const floatFreq = 1.6 + b.seed * 1.4;
    const floatAmp = 0.11;
    const floatX = Math.sin(time * floatFreq + b.seed * 12) * floatAmp;
    const floatY = Math.cos(time * (floatFreq - 0.2) + b.seed * 8) * floatAmp;
    const floatZ = Math.sin(time * 0.9 + b.seed * 5) * (floatAmp * 0.7);

    // 2. Staggered falling physics progress based on sceneProgress
    const fallDelay = b.seed * 0.32; // Some seeds drop instantly, others hold on then plunge
    const activeFall = Math.max(0, sceneProgress - fallDelay);
    const fallY = Math.pow(activeFall, 1.45) * (1.6 + b.seed * 1.5); // Staggered drop speeds!

    // Combine organic offsets into the local coordinates
    const localX = b.pos.x + floatX;
    const localY = b.pos.y + floatY + fallY;
    const localZ = b.pos.z + floatZ;

    // 1st Layer of rotation (spinning global cluster)
    // spin around Y axis
    const x1 = localX * Math.cos(rotSpin) - localZ * Math.sin(rotSpin);
    const z1 = localX * Math.sin(rotSpin) + localZ * Math.cos(rotSpin);
    
    // Tilt pitch offset (based on hovered mouse pos)
    const y2 = localY * Math.cos(tiltPitch) - z1 * Math.sin(tiltPitch);
    const z2 = localY * Math.sin(tiltPitch) + z1 * Math.cos(tiltPitch);

    // Project coordinates
    const fov = 400 / (400 + z2);
    const px = cx + x1 * scale * fov;
    const py = cy + y2 * scale * fov;

    return {
      x: px,
      y: py,
      z: z2,
      scale: fov * b.scale.x * scale * 0.17, // slightly larger, thicker organic volume
      b,
      individualRotationOffset: time * (0.35 + b.seed * 1.1) + activeFall * b.seed * 6.5
    };
  });

  // Sort back to front (painter's algorithm)
  rotatedBeans.sort((a, b) => b.z - a.z);

  ctx.save();
  ctx.globalAlpha = opacity;

  rotatedBeans.forEach((rb) => {
    const rSize = rb.scale;

    ctx.save();
    ctx.translate(rb.x, rb.y);
    // Rotate bean individually based on its seed values & its own single tumble motion
    ctx.rotate(rb.b.rot.x + rotSpin + rb.individualRotationOffset);

    // 1. ORGANIC INTER-BEAN CAST SHADOW: adds outstanding depth in overlapping stacks
    ctx.fillStyle = 'rgba(10, 3, 1, 0.44)';
    ctx.beginPath();
    ctx.ellipse(rSize * 0.14, rSize * 0.20, rSize * 1.48, rSize * 0.95, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. BEAN BODY FILL: dynamic radial gradient for pearlescent glossy coating
    const grad = ctx.createRadialGradient(-rSize * 0.25, -rSize * 0.25, rSize * 0.1, 0, 0, rSize * 1.5);
    grad.addColorStop(0, '#FFFFFF'); // white reflection core
    grad.addColorStop(0.2, beanColor);
    
    // Embers glow effect inside cracks during Scene 2 transition 
    if (beanColor.startsWith('#2') || beanColor.startsWith('#3')) {
      grad.addColorStop(0.55, '#C64E1D'); // glowing red copper heat
    }
    grad.addColorStop(0.92, '#150602'); // dark shadow rim
    ctx.fillStyle = grad;

    ctx.beginPath();
    // Slightly taper the bean to make it almond-shaped instead of a perfect ellipse
    ctx.ellipse(0, 0, rSize * 1.5, rSize * 1.05, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3. ORGANIC CENTRAL CREASE: Every real cocoa seed cotyledon has a dark cleft crease running down the middle
    ctx.strokeStyle = '#1D0A03';
    ctx.lineWidth = Math.max(1.2, rSize * 0.08);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-rSize * 1.3, 0);
    // Natural curved cleft
    ctx.quadraticCurveTo(-rSize * 0.6, rSize * 0.15, 0, -rSize * 0.05);
    ctx.quadraticCurveTo(rSize * 0.6, -rSize * 0.18, rSize * 1.3, 0);
    ctx.stroke();

    // 4. MICRO-SHADING WRINKLE ACCENTS: Adds detailed organic surface folds
    ctx.strokeStyle = '#311206';
    ctx.lineWidth = Math.max(0.6, rSize * 0.04);
    ctx.beginPath();
    // Top side crease wrinkle
    ctx.moveTo(-rSize * 0.8, -rSize * 0.35);
    ctx.quadraticCurveTo(0, -rSize * 0.18, rSize * 0.8, -rSize * 0.32);
    // Bottom side crease wrinkle
    ctx.moveTo(-rSize * 0.7, rSize * 0.4);
    ctx.quadraticCurveTo(0, rSize * 0.2, rSize * 0.7, rSize * 0.38);
    ctx.stroke();

    // 5. GLOSSY POLISHED REFLECTION SPOT: High-fidelity organic shine
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(-rSize * 0.4, -rSize * 0.3, rSize * 0.12, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  });

  ctx.restore();
}

// 3D Bar & Wrapper Pipeline
function draw3DChocolateBar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  rotX: number,
  rotY: number,
  rotZ: number,
  mesh: { vertices: Point3D[]; faces: Face3D[] },
  opacity: number,
  sceneProgress: number
) {
  const d = 500;

  // Project vertices
  const projectedVertices = mesh.vertices.map((v) => {
    // 3D Rotation matrices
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

  // Calculate face centroids and normals
  const facesWithDepth = mesh.faces.map((face, index) => {
    const pts = face.indices.map((idx) => projectedVertices[idx]);
    const centroidZ = pts.reduce((sum, p) => sum + p.z, 0) / pts.length;
    
    // Average Y coordinate on original mesh corners to identify bottom vs top
    const rawYCentroid = face.indices.reduce((sum, idx) => sum + mesh.vertices[idx].y, 0) / face.indices.length;

    let normalVal = 0.5;
    if (pts.length >= 3) {
      const ux = pts[1].x - pts[0].x;
      const uy = pts[1].y - pts[0].y;
      const vx = pts[2].x - pts[0].x;
      const vy = pts[2].y - pts[0].y;
      const crossZ = ux * vy - uy * vx;
      normalVal = Math.min(1.0, Math.max(0.18, crossZ > 0 ? 0.9 : 0.3));
    }

    return {
      indices: face.indices,
      baseColor: face.color,
      centroidZ,
      rawYCentroid,
      light: normalVal,
      faceIndex: index
    };
  });

  facesWithDepth.sort((a, b) => b.centroidZ - a.centroidZ);

  facesWithDepth.forEach((face) => {
    ctx.save();
    ctx.globalAlpha = opacity;

    const baseShade = shadeColor(face.baseColor || '#3E1C0A', face.light);
    ctx.fillStyle = baseShade;

    // Begin drawing main face polygon
    ctx.beginPath();
    face.indices.forEach((vIdx, i) => {
      const p = projectedVertices[vIdx];
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.fill();

    // Trace outline edge details
    ctx.strokeStyle = '#270F04';
    ctx.lineWidth = 0.6;
    ctx.stroke();

    // --- RENDERING DETAIL: Chocolate grid segments & segments highlights (Front Face only) ---
    // The Front faces is index item 5 (refer to vertices push sequence)
    if (face.faceIndex === 5 && projectedVertices.length >= 8) {
      // Draw grid segments of chocolate cubes on the front surface
      // Map 2 columns x 3 rows bounding coordinates:
      const p4 = projectedVertices[4];
      const p5 = projectedVertices[5];
      const p6 = projectedVertices[6];
      const p7 = projectedVertices[7];

      // Draw chocolate block grids using vector divisions
      for (let c = 0; c < 2; c++) {
        for (let r = 0; r < 3; r++) {
          const tX0 = 0.08 + c * 0.44;
          const tX1 = 0.08 + c * 0.44 + 0.40;
          const tY0 = 0.06 + r * 0.30;
          const tY1 = 0.06 + r * 0.30 + 0.26;

          // Project grid quadrilaterals inside parent quad
          const pt00 = bilinearInterpolate(p4, p5, p7, p6, tX0, tY0);
          const pt10 = bilinearInterpolate(p4, p5, p7, p6, tX1, tY0);
          const pt11 = bilinearInterpolate(p4, p5, p7, p6, tX1, tY1);
          const pt01 = bilinearInterpolate(p4, p5, p7, p6, tX0, tY1);

          // Draw the raised chocolate segment bezel outline
          ctx.fillStyle = '#210B02';
          ctx.beginPath();
          ctx.moveTo(pt00.x, pt00.y);
          ctx.lineTo(pt10.x, pt10.y);
          ctx.lineTo(pt11.x, pt11.y);
          ctx.lineTo(pt01.x, pt01.y);
          ctx.closePath();
          ctx.fill();

          // Highlight flat sheen of raised facet
          ctx.fillStyle = shadeColor('#462211', face.light);
          const inset = 0.15;
          const ptI00 = bilinearInterpolate(p4, p5, p7, p6, tX0 + inset * 0.1, tY0 + inset * 0.1);
          const ptI10 = bilinearInterpolate(p4, p5, p7, p6, tX1 - inset * 0.1, tY0 + inset * 0.1);
          const ptI11 = bilinearInterpolate(p4, p5, p7, p6, tX1 - inset * 0.1, tY1 - inset * 0.1);
          const ptI01 = bilinearInterpolate(p4, p5, p7, p6, tX0 + inset * 0.1, tY1 - inset * 0.1);

          ctx.beginPath();
          ctx.moveTo(ptI00.x, ptI00.y);
          ctx.lineTo(ptI10.x, ptI10.y);
          ctx.lineTo(ptI11.x, ptI11.y);
          ctx.lineTo(ptI01.x, ptI01.y);
          ctx.closePath();
          ctx.fill();

          // Gold emblem imprint on each chocolate segment
          ctx.strokeStyle = 'rgba(212, 175, 55, 0.22)';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.arc((ptI00.x + ptI11.x)/2, (ptI00.y + ptI11.y)/2, 4 * scale * 0.005, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    // --- RENDERING DETAIL: The Toghu/Sawa Wrapper (Covers the bottom half) ---
    // Only draw details inside front-facing layers
    if ((face.faceIndex === 5 || face.faceIndex === 4 || face.faceIndex === 1) && projectedVertices.length >= 8) {
      const p4 = projectedVertices[4];
      const p5 = projectedVertices[5];
      const p6 = projectedVertices[6];
      const p7 = projectedVertices[7];

      // Wrapper covers height coordinate between 45% (mid-split) to 100% (the bottom edge)
      // Represent torn wrapper edge around 45% height with a ragged serrated tearing pattern
      const wrapStartHeight = 0.45; 
      const footerHeight = 1.0;

      const wrapperType = (window as any).__wrapperType || 'toghu';

      // Draw Wrapper base background
      ctx.fillStyle = wrapperType === 'sawa' ? '#07151D' : '#0F0F0E'; // Elegant matte base color

      const ptLeftTorn = bilinearInterpolate(p4, p5, p7, p6, 0.0, wrapStartHeight);
      const ptRightTorn = bilinearInterpolate(p4, p5, p7, p6, 1.0, wrapStartHeight);
      
      ctx.beginPath();
      ctx.moveTo(ptLeftTorn.x, ptLeftTorn.y);

      // Procedural ragged jagged tear line across wrapper top
      const jaggedPoints = 8;
      for (let j = 1; j < jaggedPoints; j++) {
        const hOffset = Math.sin(j * 1.8) * 0.04;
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

      // Shiny torn foil border detail peeking beneath torn edge
      ctx.strokeStyle = '#EBEBEB'; // glistening aluminum silver foil
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(ptLeftTorn.x, ptLeftTorn.y);
      for (let j = 1; j < jaggedPoints; j++) {
        const hOffset = Math.sin(j * 1.8) * 0.04;
        const ptJ = bilinearInterpolate(p4, p5, p7, p6, j / jaggedPoints, wrapStartHeight + hOffset - 0.012);
        ctx.lineTo(ptJ.x, ptJ.y);
      }
      ctx.lineTo(ptRightTorn.x, ptRightTorn.y - 1.2);
      ctx.stroke();

      ctx.save();
      // Apply clipping mask to wrapper boundaries to keep patterns confined
      ctx.beginPath();
      ctx.moveTo(ptLeftTorn.x, ptLeftTorn.y);
      for (let j = 1; j < jaggedPoints; j++) {
        const hOffset = Math.sin(j * 1.8) * 0.04;
        const ptJ = bilinearInterpolate(p4, p5, p7, p6, j / jaggedPoints, wrapStartHeight + hOffset);
        ctx.lineTo(ptJ.x, ptJ.y);
      }
      ctx.lineTo(ptRightTorn.x, ptRightTorn.y);
      ctx.lineTo(ptRB.x, ptRB.y);
      ctx.lineTo(ptLB.x, ptLB.y);
      ctx.closePath();
      ctx.clip();

      if (wrapperType === 'sawa') {
        // --- SAWA OCEANIC GEOMETRIC WAVE MOTIF ---
        const sH1 = 0.58;
        const sH2 = 0.88;

        // Draw elegant flowing overlapping tidal ocean waves
        for (let offset = -0.5; offset < 1.5; offset += 0.22) {
          // Inner Wave Base
          const pStart = bilinearInterpolate(p4, p5, p7, p6, offset, sH1);
          const pCtrl1 = bilinearInterpolate(p4, p5, p7, p6, offset + 0.1, sH1 - 0.08);
          const pCtrl2 = bilinearInterpolate(p4, p5, p7, p6, offset + 0.18, sH2 + 0.08);
          const pEnd = bilinearInterpolate(p4, p5, p7, p6, offset + 0.28, sH2);

          // Aquamarine ocean wave
          ctx.strokeStyle = '#2AA58D'; // Elegant coastal aquamarine
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(pStart.x, pStart.y);
          ctx.bezierCurveTo(pCtrl1.x, pCtrl1.y, pCtrl2.x, pCtrl2.y, pEnd.x, pEnd.y);
          ctx.stroke();

          // Gold ripple highlights represent sparkling sun reflections
          ctx.strokeStyle = '#D4AF37'; // Sparkling Sawa gold
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          const pStartGold = bilinearInterpolate(p4, p5, p7, p6, offset - 0.04, sH1 + 0.03);
          const pCtrl1Gold = bilinearInterpolate(p4, p5, p7, p6, offset + 0.06, sH1 - 0.05);
          const pCtrl2Gold = bilinearInterpolate(p4, p5, p7, p6, offset + 0.14, sH2 + 0.11);
          const pEndGold = bilinearInterpolate(p4, p5, p7, p6, offset + 0.24, sH2 + 0.03);
          ctx.moveTo(pStartGold.x, pStartGold.y);
          ctx.bezierCurveTo(pCtrl1Gold.x, pCtrl1Gold.y, pCtrl2Gold.x, pCtrl2Gold.y, pEndGold.x, pEndGold.y);
          ctx.stroke();

          // Sawa geometric ripples
          const ptRipple = bilinearInterpolate(p4, p5, p7, p6, offset + 0.1, (sH1 + sH2) / 2);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          ctx.arc(ptRipple.x, ptRipple.y, 6, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Concentric geometric diamond stars at the screen margins
        const ptD1 = bilinearInterpolate(p4, p5, p7, p6, 0.18, 0.65);
        const ptD2 = bilinearInterpolate(p4, p5, p7, p6, 0.82, 0.65);
        drawFolkDiamond(ctx, ptD1.x, ptD1.y, 5, '#38bdf8');
        drawFolkDiamond(ctx, ptD2.x, ptD2.y, 5, '#38bdf8');

      } else {
        // --- DYNAMIC ROYAL TOGHU STRIPE MOTIFS ---
        const tH1 = 0.62;
        const tH2 = 0.85;

        // Draw diagonal Toghu stripes (Royal Yellow, Green, Red)
        for (let offset = -0.4; offset < 1.4; offset += 0.3) {
          const pSegLB = bilinearInterpolate(p4, p5, p7, p6, offset, tH1);
          const pSegRB = bilinearInterpolate(p4, p5, p7, p6, offset + 0.12, tH1);
          const pSegRT = bilinearInterpolate(p4, p5, p7, p6, offset + 0.12 + 0.25, tH2);
          const pSegLT = bilinearInterpolate(p4, p5, p7, p6, offset + 0.25, tH2);

          // Fill stripes
          ctx.fillStyle = '#EBBB2A'; // Golden yellow Toghu thread
          ctx.beginPath();
          ctx.moveTo(pSegLB.x, pSegLB.y);
          ctx.lineTo(pSegRB.x, pSegRB.y);
          ctx.lineTo(pSegRT.x, pSegRT.y);
          ctx.lineTo(pSegLT.x, pSegLT.y);
          ctx.closePath();
          ctx.fill();

          // Accent red trim inside golden band
          ctx.strokeStyle = '#D72323'; // Carmine Red
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          const ptR1 = bilinearInterpolate(p4, p5, p7, p6, offset + 0.06, tH1);
          const ptR2 = bilinearInterpolate(p4, p5, p7, p6, offset + 0.06 + 0.25, tH2);
          ctx.moveTo(ptR1.x, ptR1.y);
          ctx.lineTo(ptR2.x, ptR2.y);
          ctx.stroke();

          // Native white diamond stars centered on black fields
          const ptD = bilinearInterpolate(p4, p5, p7, p6, offset - 0.08, (tH1 + tH2) / 2);
          drawFolkDiamond(ctx, ptD.x, ptD.y, 6, '#FFFFFF');
        }
      }

      // Add a bold gold crest emblem of Mount Cameroon / Sawa Heritage
      const ptLogo = bilinearInterpolate(p4, p5, p7, p6, 0.5, 0.77);
      
      if (wrapperType === 'sawa') {
        ctx.fillStyle = '#38bdf8'; // Ocean coastal light blue
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 0.5;

        // Sea drop / shell crest frame
        ctx.beginPath();
        ctx.arc(ptLogo.x, ptLogo.y, 14 * scale * 0.004, 0, Math.PI * 2);
        ctx.stroke();

        // Wave curve inside crest
        ctx.beginPath();
        ctx.moveTo(ptLogo.x - 5, ptLogo.y + 2);
        ctx.quadraticCurveTo(ptLogo.x, ptLogo.y - 4, ptLogo.x + 5, ptLogo.y + 2);
        ctx.quadraticCurveTo(ptLogo.x, ptLogo.y + 6, ptLogo.x - 5, ptLogo.y + 2);
        ctx.closePath();
        ctx.fill();

        // Text label inside the wrapper
        ctx.fillStyle = '#FDFDFD';
        ctx.font = `bold ${Math.floor(6 * (scale / 120))}px Cinzel`;
        ctx.textAlign = 'center';
        ctx.fillText("HÉRITAGE SAWA", ptLogo.x, ptLogo.y + 16);
      } else {
        ctx.fillStyle = '#E5AF2F';
        ctx.strokeStyle = '#E5AF2F';
        ctx.lineWidth = 0.5;
        
        // Crest frame
        ctx.beginPath();
        ctx.arc(ptLogo.x, ptLogo.y, 16 * scale * 0.004, 0, Math.PI * 2);
        ctx.stroke();

        // Mountain triangle silhouette inside crest
        ctx.beginPath();
        ctx.moveTo(ptLogo.x - 7, ptLogo.y + 4);
        ctx.lineTo(ptLogo.x, ptLogo.y - 6);
        ctx.lineTo(ptLogo.x + 7, ptLogo.y + 4);
        ctx.closePath();
        ctx.fill();

        // Text label inside the wrapper
        ctx.fillStyle = '#FDFDFD';
        ctx.font = `bold ${Math.floor(6 * (scale / 120))}px Cinzel`;
        ctx.textAlign = 'center';
        ctx.fillText("CAMEROUN", ptLogo.x, ptLogo.y + 16);
      }

      ctx.restore();
    }

    ctx.restore();
  });
}

// Draw Sawa Chevron / Diamond star
function drawFolkDiamond(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r * 0.7, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r * 0.7, cy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Bilinear interpolation inside a 3D projected rectangle bounds to map wrapper coordinates (height & width percentages)
function bilinearInterpolate(p0: any, p1: any, p3: any, p2: any, tx: number, ty: number) {
  const x = (1 - tx) * (1 - ty) * p0.x + tx * (1 - ty) * p1.x + tx * ty * p2.x + (1 - tx) * ty * p3.x;
  const y = (1 - tx) * (1 - ty) * p0.y + tx * (1 - ty) * p1.y + tx * ty * p2.y + (1 - tx) * ty * p3.y;
  return { x, y };
}

// ==========================================
// SCENE 3: INTERACTIVE LIQUID CHOCOLATE WAVES
// ==========================================

function drawLiquidChocolate(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  waveY: number,
  time: number,
  rippleIntensity: number,
  sceneProgress: number
) {
  ctx.save();

  // Multi-layered fluid waves
  // We draw 3 layered overlapping waves to create immense depth and volume
  const layers = [
    { fill: '#1B0904', amp: 1.0, freq: 1.0, speed: 0.8 },  // back wave deep
    { fill: '#2A1108', amp: 0.85, freq: 1.2, speed: 1.2 }, // mid wave
    { fill: '#3E1C0D', amp: 0.65, freq: 1.4, speed: 1.5 }  // front wave golden highlights
  ];

  layers.forEach((lyr, index) => {
    ctx.fillStyle = lyr.fill;

    ctx.beginPath();
    ctx.moveTo(0, h); // start bottom-left

    const step = 8;
    for (let x = 0; x <= w; x += step) {
      // Dynamic mathematical fluid formula: wave displacement increases with scroll velocities
      const waveOffset = Math.sin(x * 0.005 * lyr.freq + time * lyr.speed) * rippleIntensity * lyr.amp;
      const waveHeight = waveY + (index * 25) + waveOffset;

      ctx.lineTo(x, waveHeight);
    }

    ctx.lineTo(w, h); // bottom-right
    ctx.closePath();
    ctx.fill();

    // Glossy Specular highlights on wave peaks
    ctx.strokeStyle = '#FFFFFF12';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    for (let x = 0; x <= w; x += step * 2) {
      const waveOffset = Math.sin(x * 0.005 * lyr.freq + time * lyr.speed) * rippleIntensity * lyr.amp;
      const waveHeight = waveY + (index * 25) + waveOffset;
      // Draw peak highlights
      if (Math.cos(x * 0.005 * lyr.freq + time * lyr.speed) > 0.6) {
        if (x === 0) ctx.moveTo(x, waveHeight - 2);
        else ctx.lineTo(x, waveHeight - 2);
      }
    }
    ctx.stroke();
  });

  ctx.restore();
}

// ==========================================
// COLOR SYSTEM GENERATOR UTILITIES
// ==========================================

function interpolateHexColor(color1: string, color2: string, factor: number): string {
  const parse = (hex: string) => {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.substring(0, 2), 16);
    const g = parseInt(clean.substring(2, 4), 16);
    const b = parseInt(clean.substring(4, 6), 16);
    return [r, g, b];
  };

  const [r1, g1, b1] = parse(color1);
  const [r2, g2, b2] = parse(color2);

  const r = Math.round(r1 + (r2 - r1) * factor);
  const g = Math.round(g1 + (g2 - g1) * factor);
  const b = Math.round(b1 + (b2 - b1) * factor);

  const toHex = (c: number) => {
    const hex = c.toString(16);
    return hex.length === 1 ? '0' : '' + hex;
  };

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function shadeColor(color: string, percent: number): string {
  // Supports quick hex shading
  let f = parseInt(color.slice(1), 16),
    t = percent < 1 ? 0 : 255,
    p = percent < 1 ? 1 - percent : percent - 1,
    R = f >> 16,
    G = (f >> 8) & 0x00FF,
    B = f & 0x0000FF;
  
  if (percent < 1) {
    // Darken
    return (
      "#" +
      (
        0x1000000 +
        Math.round(R * percent) * 0x10000 +
        Math.round(G * percent) * 0x100 +
        Math.round(B * percent)
      )
        .toString(16)
        .slice(1)
    );
  } else {
    // Lighten
    const mult = percent - 1.0;
    return (
      "#" +
      (
        0x1000000 +
        Math.round(R + (255 - R) * mult) * 0x10000 +
        Math.round(G + (255 - G) * mult) * 0x100 +
        Math.round(B + (255 - B) * mult)
      )
        .toString(16)
        .slice(1)
    );
  }
}

// ==========================================
// HIGH FIDELITY GEOMETRIC MODES & PROJECTIONS
// ==========================================

function generateOpenedPodMesh(): { vertices: Point3D[]; faces: Face3D[] } {
  const vertices: Point3D[] = [];
  const faces: Face3D[] = [];

  const latSegments = 24;
  const lonSegments = 24;

  for (let lat = 0; lat <= latSegments; lat++) {
    const u = (lat / latSegments) * Math.PI - Math.PI / 2; // -pi/2 to pi/2
    const cosU = Math.cos(u);
    const sinU = Math.sin(u);

    for (let lon = 0; lon < lonSegments; lon++) {
      const v = (lon / lonSegments) * Math.PI * 2; // 0 to 2pi
      const cosV = Math.cos(v);
      const sinV = Math.sin(v);

      const ridgeFactor = Math.cos(10 * v);
      const grooveFactor = 0.22 * ridgeFactor;
      const bumpiness = 0.03 * Math.sin(16 * u) * Math.sin(10 * v);
      const podShape = Math.cos(u);
      const profile = Math.pow(podShape, 0.72) * (1.0 + grooveFactor + bumpiness);

      // Hollowed back rind vs inner ivory meat
      const isInside = sinV > 0;
      let depthScale = 1.4;
      if (isInside) {
        depthScale = 1.1; // shallower inside
      }

      const x = cosU * cosV * profile * 1.5;
      const y = sinU * 2.5;
      const z = cosU * sinV * profile * depthScale;

      vertices.push({ x, y, z });
    }
  }

  // Create solid faces with detailed dual-layer coloring
  for (let lat = 0; lat < latSegments; lat++) {
    for (let lon = 0; lon < lonSegments; lon++) {
      const vVal = (lon / lonSegments) * Math.PI * 2;
      const isHollowSide = Math.sin(vVal) > -0.05; // exposed creamy pulp side

      const i0 = lat * lonSegments + lon;
      const i1 = lat * lonSegments + ((lon + 1) % lonSegments);
      const i2 = (lat + 1) * lonSegments + ((lon + 1) % lonSegments);
      const i3 = (lat + 1) * lonSegments + lon;

      let faceColor = '#ECE5DD'; // Milky ivory white creamy pulp cushion
      if (!isHollowSide) {
        // Reddish, golden-purple outer rind
        faceColor = Math.cos(vVal * 3) > 0 ? '#C35123' : '#6A152E';
      }

      faces.push({
        indices: [i0, i1, i2, i3],
        color: faceColor
      });
    }
  }

  return { vertices, faces };
}

function generateOpenedPodSeeds(): BeanData[] {
  const seeds: BeanData[] = [];
  const rows = 10;
  for (let i = 0; i < rows; i++) {
    const t = (i / (rows - 1)) * 2.8 - 1.4; // spinal coordinate
    
    // Left row fleshy pulpy seed
    seeds.push({
      pos: {
        x: -0.22 - 0.05 * Math.sin(i * 0.8),
        y: t,
        z: 0.15 + 0.1 * Math.cos(i * 0.5)
      },
      rot: {
        x: 0.3,
        y: 0.2,
        z: -0.2
      },
      scale: { x: 0.85, y: 0.85, z: 0.85 },
      seed: Math.random()
    });

    // Right row pulpy seed
    seeds.push({
      pos: {
        x: 0.22 + 0.05 * Math.sin(i * 0.8),
        y: t + 0.08,
        z: 0.15 + 0.1 * Math.cos(i * 0.5)
      },
      rot: {
        x: -0.3,
        y: -0.2,
        z: 0.2
      },
      scale: { x: 0.85, y: 0.85, z: 0.85 },
      seed: Math.random()
    });
  }
  return seeds;
}

function draw3DOrganicBranchAndLeaf(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  rotX: number,
  rotY: number,
  rotZ: number,
  opacity: number
) {
  const d = 500;
  
  // Projection helper with full 3D rotation matrix
  const transform = (x: number, y: number, z: number) => {
    // Z rotation
    let x1 = x * Math.cos(rotZ) - y * Math.sin(rotZ);
    let y1 = x * Math.sin(rotZ) + y * Math.cos(rotZ);
    let z1 = z;
    // X rotation
    let x2 = x1;
    let y2 = y1 * Math.cos(rotX) - z1 * Math.sin(rotX);
    let z2 = y1 * Math.sin(rotX) + z1 * Math.cos(rotX);
    // Y rotation
    let x3 = x2 * Math.cos(rotY) + z2 * Math.sin(rotY);
    let y3 = y2;
    let z3 = -x2 * Math.sin(rotY) + z2 * Math.cos(rotY);

    const f = d / (d + z3);
    return {
      x: cx + x3 * scale * f,
      y: cy + y3 * scale * f,
      z: z3
    };
  };

  ctx.save();
  ctx.globalAlpha = opacity;

  // 1. DRAW THE WOODEN TWIG BRANCH:
  const pStart = transform(0.8, -1.9, -0.1);
  const pMid = transform(0.0, -1.8, 0.0);
  const pEnd = transform(-0.8, -1.7, 0.1);
  const pStemClosed = transform(0.35, -1.3, 0.0);
  const pStemOpen = transform(-0.35, -1.3, -0.1);

  // Main thick twig stem
  ctx.strokeStyle = '#5E3B2E'; // woody branch brown
  ctx.lineWidth = Math.max(8, scale * 0.06);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pStart.x, pStart.y);
  ctx.lineTo(pMid.x, pMid.y);
  ctx.lineTo(pEnd.x, pEnd.y);
  ctx.stroke();

  // Bark shadows
  ctx.strokeStyle = '#392119';
  ctx.lineWidth = Math.max(3, scale * 0.02);
  ctx.beginPath();
  ctx.moveTo(pStart.x, pStart.y + 2);
  ctx.lineTo(pMid.x, pMid.y + 2);
  ctx.lineTo(pEnd.x, pEnd.y + 2);
  ctx.stroke();

  // Bark moss-gold highlight
  ctx.strokeStyle = '#7D5C43';
  ctx.lineWidth = Math.max(2, scale * 0.015);
  ctx.beginPath();
  ctx.moveTo(pStart.x, pStart.y - 3);
  ctx.lineTo(pMid.x, pMid.y - 3);
  ctx.lineTo(pEnd.x, pEnd.y - 3);
  ctx.stroke();

  // Stems connecting branch to pods
  ctx.strokeStyle = '#5E3B2E';
  ctx.lineWidth = Math.max(5, scale * 0.045);
  ctx.beginPath();
  ctx.moveTo(pMid.x + (pStart.x - pMid.x) * 0.45, pMid.y + (pStart.y - pMid.y) * 0.45);
  ctx.quadraticCurveTo(pStemClosed.x * 0.5 + pMid.x * 0.5, pStemClosed.y - 12, pStemClosed.x, pStemClosed.y);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(pMid.x + (pEnd.x - pMid.x) * 0.45, pMid.y + (pEnd.y - pMid.y) * 0.45);
  ctx.quadraticCurveTo(pStemOpen.x * 0.5 + pMid.x * 0.5, pStemOpen.y - 10, pStemOpen.x, pStemOpen.y);
  ctx.stroke();

  // 2. DRAW THE SHINY GLOSSY EXOTIC TROPICAL LEAF:
  const lAnchor = transform(-0.4, -1.8, 0.0);
  const lMid = transform(-1.1, -1.2, -0.4);
  const lTip = transform(-1.8, -0.6, -0.5);
  const lLeftBelly = transform(-1.1, -1.7, -0.3);
  const lRightBelly = transform(-0.7, -0.7, -0.5);

  const grad = ctx.createLinearGradient(lMid.x - 35, lMid.y - 35, lMid.x + 35, lMid.y + 35);
  grad.addColorStop(0, '#5C9E36'); // bright vibrant tropical green
  grad.addColorStop(0.5, '#386D22'); // deep forest chlorophyll green
  grad.addColorStop(1, '#1A420D'); // deep shade
  
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(lAnchor.x, lAnchor.y);
  ctx.quadraticCurveTo(lLeftBelly.x, lLeftBelly.y, lTip.x, lTip.y);
  ctx.quadraticCurveTo(lRightBelly.x, lRightBelly.y, lAnchor.x, lAnchor.y);
  ctx.closePath();
  ctx.fill();

  // Main central golden-green rib vein
  ctx.strokeStyle = '#B3DC7E';
  ctx.lineWidth = Math.max(1.5, scale * 0.012);
  ctx.beginPath();
  ctx.moveTo(lAnchor.x, lAnchor.y);
  ctx.quadraticCurveTo(lMid.x, lMid.y, lTip.x, lTip.y);
  ctx.stroke();

  // Side parallel rib lines
  ctx.strokeStyle = 'rgba(179, 220, 126, 0.42)';
  ctx.lineWidth = Math.max(0.6, scale * 0.006);
  for (let i = 1; i <= 4; i++) {
    const t = i / 5;
    const ribPos = {
      x: lAnchor.x + (lTip.x - lAnchor.x) * t,
      y: lAnchor.y + (lTip.y - lAnchor.y) * t
    };
    ctx.beginPath();
    ctx.moveTo(ribPos.x, ribPos.y);
    ctx.lineTo(ribPos.x - 20 * (1-t), ribPos.y + 10 * (1-t));
    ctx.moveTo(ribPos.x, ribPos.y);
    ctx.lineTo(ribPos.x + 14 * (1-t), ribPos.y - 15 * (1-t));
    ctx.stroke();
  }

  ctx.restore();
}
