'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export default function ThermalShieldCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const isVisibleRef = useRef(true);
  const animFrameIdRef = useRef<number | null>(null);

  // Real-time Dual-Thermal & Eco Performance Telemetry
  const [telemetry, setTelemetry] = useState({
    coreTemp: 1250,
    surfaceTemp: 32.4,
    energySaved: 42.8,
    fluxRate: 0.031,
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // 1. Scene & High-Performance WebGL Renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);

    // 2. High-Tech Core Group (Dual-Season Thermal & Eco Matrix)
    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    // Inner Glowing Thermal Crystal Core (Bold & Grand)
    const innerCoreGeo = new THREE.IcosahedronGeometry(1.15, 2);
    const innerCoreMat = new THREE.MeshBasicMaterial({
      color: 0xff5a1f,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    });
    const innerCoreMesh = new THREE.Mesh(innerCoreGeo, innerCoreMat);
    coreGroup.add(innerCoreMesh);

    // Center Hot Radiation Point Light & Cold Ambient Light
    const coreLight = new THREE.PointLight(0xff5a1f, 3.5, 12);
    coreGroup.add(coreLight);

    const coldLight = new THREE.PointLight(0x00f0ff, 2.5, 14);
    coldLight.position.set(3, 3, 4);
    scene.add(coldLight);

    // Mid Thermal Containment Geodesic Cage
    const midShieldGeo = new THREE.IcosahedronGeometry(1.85, 1);
    const midShieldMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      wireframe: true,
      transparent: true,
      opacity: 0.22,
    });
    const midShieldMesh = new THREE.Mesh(midShieldGeo, midShieldMat);
    coreGroup.add(midShieldMesh);

    // 3. Three Epic Gyroscopic Planetary Rings (Majestic Scale)
    const createTechRing = (
      radius: number,
      tube: number,
      color: number,
      opacity: number,
      tiltX: number,
      tiltY: number
    ) => {
      const ringGeo = new THREE.TorusGeometry(radius, tube, 16, 120);
      const ringMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = tiltX;
      ringMesh.rotation.y = tiltY;
      return ringMesh;
    };

    // Ring 1 (Cold Flux Shield): Cyan Neon
    const ringCold = createTechRing(2.2, 0.016, 0x00f0ff, 0.65, Math.PI / 3.2, Math.PI / 5.5);
    // Ring 2 (Heat Barrier Core Ring): Solar Amber/Flame
    const ringHot = createTechRing(2.6, 0.018, 0xff7a00, 0.7, -Math.PI / 3.6, -Math.PI / 4);
    // Ring 3 (Outer Orbital Climate Track): Emerald / Cyan Eco Track
    const ringEco = createTechRing(2.95, 0.012, 0x10b981, 0.45, Math.PI / 2.1, -Math.PI / 6);

    coreGroup.add(ringCold);
    coreGroup.add(ringHot);
    coreGroup.add(ringEco);

    // Satellite Orbital Energy Nodes along Ring 3
    const satelliteGroup = new THREE.Group();
    const satGeo = new THREE.SphereGeometry(0.06, 12, 12);
    const satMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const sat1 = new THREE.Mesh(satGeo, satMat);
    const sat2 = new THREE.Mesh(satGeo, satMat);
    sat1.position.set(2.95, 0, 0);
    sat2.position.set(-2.95, 0, 0);
    satelliteGroup.add(sat1);
    satelliteGroup.add(sat2);
    ringEco.add(satelliteGroup);

    // 4. Volumetric Reactive Fluid Particle Field (160 Nodes)
    const particleCount = 160;
    const initialPositions = new Float32Array(particleCount * 3);
    const currentPositions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    const colorCold = new THREE.Color(0x00f0ff);
    const colorHot = new THREE.Color(0xff5a1f);
    const colorEco = new THREE.Color(0x10b981);
    const colorWhite = new THREE.Color(0xffffff);

    for (let i = 0; i < particleCount; i++) {
      const radius = 1.4 + Math.random() * 1.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      const x = radius * Math.sin(phi) * Math.cos(theta);
      const y = radius * Math.sin(phi) * Math.sin(theta);
      const z = radius * Math.cos(phi);

      initialPositions[i * 3] = x;
      initialPositions[i * 3 + 1] = y;
      initialPositions[i * 3 + 2] = z;

      currentPositions[i * 3] = x;
      currentPositions[i * 3 + 1] = y;
      currentPositions[i * 3 + 2] = z;

      const mix = Math.random();
      let pColor = colorCold.clone().lerp(colorHot, mix);
      if (mix > 0.82) pColor = colorEco;
      if (mix > 0.94) pColor = colorWhite;

      colors[i * 3] = pColor.r;
      colors[i * 3 + 1] = pColor.g;
      colors[i * 3 + 2] = pColor.b;
    }

    const particlesGeo = new THREE.BufferGeometry();
    particlesGeo.setAttribute('position', new THREE.BufferAttribute(currentPositions, 3));
    particlesGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Particle Glow Texture
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 32;
    pCanvas.height = 32;
    const pCtx = pCanvas.getContext('2d');
    if (pCtx) {
      const grad = pCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
      grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
      grad.addColorStop(0.3, 'rgba(255, 255, 255, 0.85)');
      grad.addColorStop(0.7, 'rgba(0, 240, 255, 0.35)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      pCtx.fillStyle = grad;
      pCtx.fillRect(0, 0, 32, 32);
    }
    const pTexture = new THREE.CanvasTexture(pCanvas);

    const particlesMat = new THREE.PointsMaterial({
      size: 0.2,
      vertexColors: true,
      map: pTexture,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const particleSystem = new THREE.Points(particlesGeo, particlesMat);
    coreGroup.add(particleSystem);

    // 5. Intelligent Camera Auto-Fitting: Mathematically Guarantees Grandeur & 0 Clipping
    const updateCameraFit = () => {
      if (!container) return;
      const width = container.clientWidth;
      const height = container.clientHeight;
      const aspect = width / height;
      camera.aspect = aspect;

      // Max outer visual radius including orbital nodes
      const maxVisualRadius = 3.15;
      const vFovRad = (camera.fov * Math.PI) / 360;
      const distY = maxVisualRadius / Math.tan(vFovRad);
      const distX = maxVisualRadius / (Math.tan(vFovRad) * aspect);
      // Give a comfortable 10% safety margin, so the 3D model looks massive and never clips
      camera.position.z = Math.max(distY, distX) * 1.08;

      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    updateCameraFit();

    // 6. Smooth Mouse Parallax Physics with Inertia
    let targetX = 0;
    let targetY = 0;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / container.clientWidth) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / container.clientHeight) * 2 - 1);
      targetX = nx * 0.45;
      targetY = ny * 0.45;
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('resize', updateCameraFit);

    // 7. Intersection Observer for High-Performance
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isVisibleRef.current = entry.isIntersecting;
        });
      },
      { threshold: 0.1 }
    );
    observer.observe(container);

    // 8. 60FPS Fluid Cinematic Render Loop
    const clock = new THREE.Clock();
    let telemetryTimer = 0;

    const animate = () => {
      animFrameIdRef.current = requestAnimationFrame(animate);
      if (!isVisibleRef.current) return;

      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      // Fluid Group Gyroscopic Rotation & Mouse Intertia Easing
      coreGroup.rotation.y += (targetX - coreGroup.rotation.y) * 0.04 + 0.0028;
      coreGroup.rotation.x += (-targetY - coreGroup.rotation.x) * 0.04 + 0.0014;

      // Independent Multi-Axis Counter-Rotations
      ringCold.rotation.z += 0.006;
      ringHot.rotation.z -= 0.005;
      ringEco.rotation.z += 0.003;

      satelliteGroup.rotation.z += 0.01;

      innerCoreMesh.rotation.y -= 0.006;
      innerCoreMesh.rotation.x += 0.003;
      midShieldMesh.rotation.y += 0.0025;

      // High-Energy Pulsing Breathing Core
      const pulse = 1.0 + Math.sin(elapsed * 2.0) * 0.04;
      innerCoreMesh.scale.set(pulse, pulse, pulse);

      // Organic Particle Flow Wave
      const posAttr = particlesGeo.attributes.position as THREE.BufferAttribute;
      const posArr = posAttr.array as Float32Array;

      for (let i = 0; i < particleCount; i++) {
        const idx = i * 3;
        posArr[idx] = initialPositions[idx] + Math.sin(elapsed * 0.9 + i) * 0.09;
        posArr[idx + 1] = initialPositions[idx + 1] + Math.cos(elapsed * 0.7 + i) * 0.09;
        posArr[idx + 2] = initialPositions[idx + 2] + Math.sin(elapsed * 0.5 + i) * 0.09;
      }
      posAttr.needsUpdate = true;

      // Smooth Telemetry Update at 5Hz
      telemetryTimer += delta;
      if (telemetryTimer > 0.2) {
        telemetryTimer = 0;
        setTelemetry({
          coreTemp: Math.round(1250 + Math.sin(elapsed * 2.5) * 12),
          surfaceTemp: Number((32.4 + Math.cos(elapsed * 1.5) * 0.3).toFixed(1)),
          energySaved: Number((42.8 + Math.sin(elapsed * 1.2) * 0.4).toFixed(1)),
          fluxRate: Number((0.031 + Math.sin(elapsed * 3) * 0.001).toFixed(3)),
        });
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', updateCameraFit);
      observer.disconnect();
      if (container && renderer.domElement) {
        container.removeChild(renderer.domElement);
      }
      innerCoreGeo.dispose();
      innerCoreMat.dispose();
      midShieldGeo.dispose();
      midShieldMat.dispose();
      ringCold.geometry.dispose();
      (ringCold.material as THREE.Material).dispose();
      ringHot.geometry.dispose();
      (ringHot.material as THREE.Material).dispose();
      ringEco.geometry.dispose();
      (ringEco.material as THREE.Material).dispose();
      satGeo.dispose();
      satMat.dispose();
      particlesGeo.dispose();
      particlesMat.dispose();
      pTexture.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative w-full h-full min-h-[500px] xl:min-h-[580px] flex items-center justify-center select-none overflow-visible">
      {/* 3D WebGL Canvas Layer */}
      <div
        ref={containerRef}
        className="w-full h-full absolute inset-0 pointer-events-auto cursor-crosshair z-10"
        aria-hidden="true"
      />

      {/* Modern, Borderless Dual-Season & Eco Telemetry HUD */}
      <div className="absolute inset-0 pointer-events-none z-20 flex flex-col justify-between p-4 font-mono text-[10px]">
        {/* Top Status Capsule */}
        <div className="flex items-center justify-end">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-cyan-400 bg-cyan-950/30 backdrop-blur-md border border-cyan-500/30 shadow-lg shadow-cyan-950/40">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            <span className="text-[11px] font-bold tracking-wider uppercase">Dual-Thermal & Eco Shield Active</span>
          </div>
        </div>

        {/* Bottom Clean Telemetry Stream (Zero Box Outlines, Natural Atmosphere) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-slate-300">
          {/* Flame Barrier */}
          <div className="space-y-0.5">
            <div className="text-[9px] text-orange-400 font-semibold uppercase tracking-wider flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
              Summer Heat Repel
            </div>
            <div className="text-lg font-black text-white font-mono drop-shadow-[0_2px_8px_rgba(255,90,31,0.4)]">
              {telemetry.coreTemp}°C
            </div>
            <div className="text-[8px] text-slate-400">Class A1 Fireproof</div>
          </div>

          {/* Cold Retention */}
          <div className="space-y-0.5">
            <div className="text-[9px] text-cyan-400 font-semibold uppercase tracking-wider flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
              Winter Warmth Lock
            </div>
            <div className="text-lg font-black text-white font-mono drop-shadow-[0_2px_8px_rgba(0,240,255,0.4)]">
              {telemetry.surfaceTemp}°C
            </div>
            <div className="text-[8px] text-slate-400">Anti-Condensation</div>
          </div>

          {/* Energy Conservation */}
          <div className="space-y-0.5">
            <div className="text-[9px] text-emerald-400 font-semibold uppercase tracking-wider flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              HVAC Energy Save
            </div>
            <div className="text-lg font-black text-emerald-300 font-mono drop-shadow-[0_2px_8px_rgba(16,185,129,0.4)]">
              {telemetry.energySaved}%
            </div>
            <div className="text-[8px] text-slate-400">Carbon Reduction</div>
          </div>

          {/* Thermal Conductivity */}
          <div className="space-y-0.5">
            <div className="text-[9px] text-brand-teal font-semibold uppercase tracking-wider">
              λ Conductivity
            </div>
            <div className="text-lg font-black text-brand-teal font-mono drop-shadow">
              {telemetry.fluxRate}
            </div>
            <div className="text-[8px] text-slate-400">W/(m·K) Ultra-Low</div>
          </div>
        </div>
      </div>
    </div>
  );
}
