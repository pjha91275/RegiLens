"use client";

import { useEffect, useRef } from "react";

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/**
 * Lightweight, zero-WebGL-crash 3D wireframe polyhedral prism lattice
 * rendered on a high-DPI 2D canvas. Responds gently to pointer movement
 * and honors prefers-reduced-motion.
 */
export function HeroPrism3D() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let targetRx = 0.28;
    let targetRy = -0.35;
    let rx = targetRx;
    let ry = targetRy;

    // Build an octahedron nested inside a chamfered 3D cube lattice
    const outerVertices: Vec3[] = [
      { x: -1, y: -1, z: -1 },
      { x: 1, y: -1, z: -1 },
      { x: 1, y: 1, z: -1 },
      { x: -1, y: 1, z: -1 },
      { x: -1, y: -1, z: 1 },
      { x: 1, y: -1, z: 1 },
      { x: 1, y: 1, z: 1 },
      { x: -1, y: 1, z: 1 },
    ];
    const outerEdges: [number, number][] = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];

    const innerVertices: Vec3[] = [
      { x: 0, y: 1.38, z: 0 },
      { x: 0, y: -1.38, z: 0 },
      { x: 1.15, y: 0, z: 0 },
      { x: -1.15, y: 0, z: 0 },
      { x: 0, y: 0, z: 1.15 },
      { x: 0, y: 0, z: -1.15 },
    ];
    const innerEdges: [number, number][] = [
      [0, 2], [0, 3], [0, 4], [0, 5],
      [1, 2], [1, 3], [1, 4], [1, 5],
      [2, 4], [4, 3], [3, 5], [5, 2],
    ];

    // Subtle orbiting orbital ring points
    const ringCount = 24;
    const ringVertices: Vec3[] = Array.from({ length: ringCount }, (_, i) => {
      const a = (i / ringCount) * Math.PI * 2;
      return {
        x: Math.cos(a) * 1.95,
        y: Math.sin(a) * 0.25,
        z: Math.sin(a) * 1.95,
      };
    });

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const project = (v: Vec3, scale: number, cx: number, cy: number, aX: number, aY: number) => {
      const cosY = Math.cos(aY);
      const sinY = Math.sin(aY);
      const x1 = v.x * cosY - v.z * sinY;
      const z1 = v.x * sinY + v.z * cosY;

      const cosX = Math.cos(aX);
      const sinX = Math.sin(aX);
      const y2 = v.y * cosX - z1 * sinX;
      const z2 = v.y * sinX + z1 * cosX;

      const fov = 5.4;
      const depth = fov / (fov + z2);
      return {
        x: cx + x1 * scale * depth,
        y: cy + y2 * scale * depth,
        z: z2,
        depth,
      };
    };

    const onPointerMove = (e: PointerEvent) => {
      const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      const ny = e.clientY / Math.max(1, window.innerHeight) - 0.5;
      targetRx = 0.28 + ny * 0.4;
      targetRy = -0.35 + nx * 0.5;
    };

    resize();
    window.addEventListener("resize", resize);
    if (!prefersReduced) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
    }

    let time = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      if (!prefersReduced) {
        time += 0.0045;
      }

      rx += (targetRx - rx) * 0.04;
      ry += (targetRy - ry) * 0.04;

      const aX = rx + Math.sin(time * 0.9) * 0.12;
      const aY = ry + time;

      // Anchor prism nicely to the right on wide screens, subtle center-top on narrow
      const isCompact = width < 768;
      const cx = isCompact ? width * 0.5 : width * 0.84;
      const cy = isCompact ? height * 0.24 : height * 0.34;
      const scale = Math.min(isCompact ? 96 : 138, Math.max(70, Math.min(width, height) * 0.2));

      // Ambient soft radial halo behind 3D prism
      const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, scale * 2.2);
      glow.addColorStop(0, "rgba(79, 70, 229, 0.14)");
      glow.addColorStop(0.55, "rgba(13, 148, 136, 0.07)");
      glow.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, scale * 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Orbit ring (subtle teal dots)
      const projRing = ringVertices.map((v) => project(v, scale, cx, cy, aX * 0.65, -aY * 0.55));
      ctx.beginPath();
      for (let i = 0; i < projRing.length; i++) {
        const p = projRing[i];
        const next = projRing[(i + 1) % projRing.length];
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(next.x, next.y);
      }
      ctx.strokeStyle = "rgba(13, 148, 136, 0.16)";
      ctx.lineWidth = 1;
      ctx.stroke();

      for (let i = 0; i < projRing.length; i += 3) {
        const p = projRing[i];
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.2 * p.depth, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(13, 148, 136, 0.35)";
        ctx.fill();
      }

      // Outer cube lattice
      const projOuter = outerVertices.map((v) => project(v, scale, cx, cy, aX, aY));
      ctx.lineWidth = 1.25;
      for (const [i, j] of outerEdges) {
        const a = projOuter[i];
        const b = projOuter[j];
        const alpha = 0.14 + Math.min(0.22, Math.max(0, (2 - (a.z + b.z)) * 0.07));
        ctx.strokeStyle = `rgba(67, 56, 202, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // Inner octahedron (filled translucent front faces)
      const projInner = innerVertices.map((v) => project(v, scale * 0.92, cx, cy, aX * 1.15, -aY * 0.9));
      const faces: [number, number, number][] = [
        [0, 2, 4], [0, 4, 3], [0, 3, 5], [0, 5, 2],
        [1, 2, 4], [1, 4, 3], [1, 3, 5], [1, 5, 2],
      ];
      for (const [i, j, k] of faces) {
        const p1 = projInner[i];
        const p2 = projInner[j];
        const p3 = projInner[k];
        const avgZ = (p1.z + p2.z + p3.z) / 3;
        const fillAlpha = Math.max(0.02, 0.09 - avgZ * 0.03);
        ctx.fillStyle =
          avgZ < 0
            ? `rgba(79, 70, 229, ${fillAlpha.toFixed(3)})`
            : `rgba(13, 148, 136, ${(fillAlpha * 0.75).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.closePath();
        ctx.fill();
      }

      ctx.lineWidth = 1.15;
      for (const [i, j] of innerEdges) {
        const a = projInner[i];
        const b = projInner[j];
        ctx.strokeStyle = "rgba(13, 148, 136, 0.34)";
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // Outer corner nodes
      for (const p of projOuter) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.2 * p.depth, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(79, 70, 229, 0.48)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6.5 * p.depth, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(79, 70, 229, 0.1)";
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
    />
  );
}
