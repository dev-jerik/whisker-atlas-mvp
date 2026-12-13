import { useEffect, useRef, useState } from "react";

const COLORS = ["#ffb46b", "#ff7b93", "#7bd88f", "#ffd166", "#8ecae6", "#fff4e6"];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRotation: number;
  tilt: number;
}

export function ConfettiLayer() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;

    const reduceMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      setActive(false);
      return;
    }

    const context = canvas.getContext("2d");
    if (!context) {
      setActive(false);
      return;
    }

    let width = 0;
    let height = 0;
    let timer = 0;
    let last = 0;
    let started = 0;
    let particles: Particle[] = [];
    let seeded = false;
    const duration = 3200;

    const resize = () => {
      const rect = wrapper.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const seed = () => {
      const count = Math.max(
        40,
        Math.min(180, Math.round((width * height) / 14000)),
      );
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: -20 - Math.random() * height * 0.35,
        vx: -0.7 + Math.random() * 1.4,
        vy: 1.4 + Math.random() * 2.8,
        size: 5 + Math.random() * 7,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        vRotation: -0.18 + Math.random() * 0.36,
        tilt: Math.random() * Math.PI,
      }));
    };

    const tick = () => {
      const now = performance.now();
      if (!last) last = now;
      const dt = Math.min(2.5, (now - last) / 16.667);
      last = now;
      const elapsed = now - started;

      if (!seeded) {
        resize();
        if (width > 1 && height > 1) {
          seed();
          seeded = true;
        }
      }

      context.clearRect(0, 0, width, height);

      if (elapsed >= duration) {
        context.clearRect(0, 0, width, height);
        setActive(false);
        return;
      }

      for (const particle of particles) {
        particle.x += particle.vx * dt;
        particle.y += particle.vy * dt;
        particle.vy += 0.012 * dt;
        particle.vx *= 0.995;
        particle.rotation += particle.vRotation * dt;
        particle.tilt += 0.12 * dt;

        const alpha = Math.max(0, 1 - elapsed / duration);
        context.save();
        context.translate(particle.x, particle.y);
        context.rotate(particle.rotation);
        context.globalAlpha = alpha;
        context.fillStyle = particle.color;
        context.fillRect(
          -particle.size / 2,
          Math.sin(particle.tilt) * particle.size * 0.3,
          particle.size,
          particle.size * 0.6,
        );
        context.restore();
      }

      timer = window.setTimeout(tick, 16);
    };

    resize();
    seeded = width > 1 && height > 1;
    if (seeded) seed();
    started = performance.now();
    timer = window.setTimeout(tick, 16);

    const onResize = () => {
      const oldWidth = width;
      const oldHeight = height;
      resize();
      if (seeded && oldWidth > 1 && oldHeight > 1) {
        const scaleX = width / oldWidth;
        const scaleY = height / oldHeight;
        for (const particle of particles) {
          particle.x *= scaleX;
          particle.y *= scaleY;
        }
      }
    };
    window.addEventListener("resize", onResize);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", onResize);
      context.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, []);

  if (!active) return null;

  return (
    <div className="overlay-confetti" ref={wrapperRef} aria-hidden="true">
      <canvas ref={canvasRef} className="confetti-canvas" />
    </div>
  );
}