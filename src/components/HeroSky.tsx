"use client";

import { useEffect, useRef } from "react";

type Variant = "hero" | "cta";

interface Star {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  phase: number;
  speed: number;
}

function mulberry32(seed: number) {
  let value = seed;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Full-bleed generative backdrop: a quiet starfield above a rising planet
 * limb, with two fine orbital tracks and a single travelling craft. It reads
 * as cinematic photography without shipping a megabyte of image assets, and
 * re-grades itself for light and dark themes.
 */
export function HeroSky({ variant = "hero" }: { variant?: Variant }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const random = mulberry32(variant === "hero" ? 20260214 : 987654321);

    let width = 0;
    let height = 0;
    let stars: Star[] = [];
    let light = document.documentElement.dataset.theme === "light";
    let frame = 0;
    let lastDraw = 0;
    let disposed = false;
    const start = performance.now();

    const foreground = () => (light ? "0, 0, 0" : "255, 255, 255");
    const surface = () => (light ? "#f4f4f7" : "#050505");

    function buildStars() {
      const count = Math.round(Math.min(360, Math.max(90, (width * height) / 5200)));
      stars = Array.from({ length: count }, () => {
        const depth = random();
        return {
          x: random() * width,
          y: random() * height,
          radius: 0.35 + depth * 1.15,
          alpha: 0.14 + depth * 0.5,
          phase: random() * Math.PI * 2,
          speed: 0.25 + random() * 0.9,
        };
      });
    }

    function resize() {
      const rect = canvas!.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      context!.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildStars();
    }

    function ellipsePoint(
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      rotation: number,
      angle: number,
    ): [number, number] {
      const x = Math.cos(angle) * rx;
      const y = Math.sin(angle) * ry;
      return [
        cx + x * Math.cos(rotation) - y * Math.sin(rotation),
        cy + x * Math.sin(rotation) + y * Math.cos(rotation),
      ];
    }

    function draw(now: number) {
      if (disposed) return;
      frame = requestAnimationFrame(draw);
      if (now - lastDraw < 32) return;
      lastDraw = now;

      const t = reduceMotion ? 0 : (now - start) / 1000;
      const fg = foreground();
      const ctx = context!;

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = light ? "#ffffff" : "#000000";
      ctx.fillRect(0, 0, width, height);

      /* --- stars ---------------------------------------------------------- */
      for (const star of stars) {
        const twinkle = reduceMotion ? 1 : 0.72 + 0.28 * Math.sin(t * star.speed + star.phase);
        ctx.beginPath();
        ctx.fillStyle = `rgba(${fg}, ${(star.alpha * twinkle).toFixed(3)})`;
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      /* --- rising planet limb -------------------------------------------- */
      const horizon = height * (variant === "hero" ? 0.2 : 0.17);
      const radius = Math.max(width * 1.15, height * 1.55);
      const planetY = height + radius - horizon;
      const planetX = width * 0.5;

      ctx.beginPath();
      ctx.arc(planetX, planetY, radius, 0, Math.PI * 2);
      ctx.fillStyle = surface();
      ctx.fill();

      // Two rim hairlines: the planet edge and a faint atmosphere track.
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${fg}, ${light ? 0.2 : 0.34})`;
      ctx.beginPath();
      ctx.arc(planetX, planetY, radius, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();

      ctx.strokeStyle = `rgba(${fg}, ${light ? 0.07 : 0.1})`;
      ctx.beginPath();
      ctx.arc(planetX, planetY, radius + 14, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();

      // Faint latitude tracks across the visible dome.
      for (const inset of [54, 128, 228]) {
        ctx.strokeStyle = `rgba(${fg}, ${light ? 0.045 : 0.065})`;
        ctx.beginPath();
        ctx.arc(planetX, planetY, radius - inset, Math.PI * 1.16, Math.PI * 1.84);
        ctx.stroke();
      }

      /* --- orbital tracks ------------------------------------------------- */
      const orbitCx = width * (variant === "hero" ? 0.5 : 0.5);
      const orbitCy = height * (variant === "hero" ? 0.43 : 0.46);
      const rx = Math.min(width * 0.46, variant === "hero" ? 600 : 520);
      const ry = rx * 0.31;

      ctx.save();
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(${fg}, ${light ? 0.13 : 0.15})`;
      ctx.beginPath();
      ctx.ellipse(orbitCx, orbitCy, rx, ry, -0.3, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(${fg}, ${light ? 0.07 : 0.085})`;
      ctx.beginPath();
      ctx.ellipse(orbitCx, orbitCy, rx * 0.74, ry * 1.52, 0.36, 0, Math.PI * 2);
      ctx.stroke();

      // Travelling craft on the main orbit, with a short fading trail.
      const travel = reduceMotion ? 0.7 : t * 0.085 + 0.7;
      for (let segment = 5; segment >= 0; segment -= 1) {
        const angle = travel - segment * 0.016;
        const [x, y] = ellipsePoint(orbitCx, orbitCy, rx, ry, -0.3, angle);
        const alpha = (light ? 0.45 : 0.72) * Math.pow(1 - segment / 6, 1.6);
        ctx.fillStyle = `rgba(${fg}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, segment === 0 ? 2.4 : 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      const [craftX, craftY] = ellipsePoint(orbitCx, orbitCy, rx, ry, -0.3, travel);
      ctx.fillStyle = `rgba(${fg}, ${light ? 0.08 : 0.12})`;
      ctx.beginPath();
      ctx.arc(craftX, craftY, 11, 0, Math.PI * 2);
      ctx.fill();

      // A small crosshair on the second track.
      const [tickX, tickY] = ellipsePoint(orbitCx, orbitCy, rx * 0.74, ry * 1.52, 0.36, -0.8);
      ctx.fillStyle = `rgba(${fg}, ${light ? 0.35 : 0.5})`;
      ctx.beginPath();
      ctx.arc(tickX, tickY, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (reduceMotion) {
        cancelAnimationFrame(frame);
      }
    }

    resize();
    frame = requestAnimationFrame(draw);

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    const themeObserver = new MutationObserver(() => {
      light = document.documentElement.dataset.theme === "light";
      lastDraw = 0;
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      themeObserver.disconnect();
    };
  }, [variant]);

  return <canvas ref={canvasRef} className={`sky-canvas sky-${variant}`} aria-hidden="true" />;
}
