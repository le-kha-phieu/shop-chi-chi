'use client';

import { useEffect, useRef } from 'react';
import type { Season } from '@/lib/types';

interface Particle {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  rot?: number;
  rotSpeed?: number;
  phase?: number;
  alpha?: number;
  color?: string;
}

export default function SeasonCanvas({ season }: { season: Season }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const createParticle = (randomY: boolean): Particle => {
      const w = canvas.width;
      const h = canvas.height;
      if (season === 'spring') {
        return {
          x: Math.random() * w,
          y: randomY ? Math.random() * h : -20,
          size: 5 + Math.random() * 6,
          speedY: 0.7 + Math.random() * 1.1,
          speedX: -0.4 + Math.random() * 0.9,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.03,
          color: Math.random() > 0.35 ? '#FFB7C5' : '#FFD6E0',
        };
      }
      if (season === 'summer') {
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          size: 2.5 + Math.random() * 4.5,
          speedY: -0.25 - Math.random() * 0.55,
          speedX: (Math.random() - 0.5) * 0.6,
          phase: Math.random() * Math.PI * 2,
          color: Math.random() > 0.4 ? '#FBBF24' : '#F97316',
        };
      }
      if (season === 'autumn') {
        const colors = ['#E86F2C', '#D97706', '#C2410C', '#F59E0B'];
        return {
          x: Math.random() * w,
          y: randomY ? Math.random() * h : -24,
          size: 7 + Math.random() * 7,
          speedY: 0.9 + Math.random() * 1.3,
          speedX: -0.6 + Math.random() * 1.4,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.04,
          color: colors[Math.floor(Math.random() * colors.length)],
        };
      }
      return {
        x: Math.random() * w,
        y: randomY ? Math.random() * h : -15,
        size: 2.5 + Math.random() * 4.5,
        speedY: 0.6 + Math.random() * 1.1,
        speedX: (Math.random() - 0.5) * 0.5,
        alpha: 0.5 + Math.random() * 0.45,
      };
    };

    const count = season === 'summer' ? 36 : 44;
    const particles: Particle[] = Array.from({ length: count }, () => createParticle(true));
    let rafId = 0;

    const animate = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      if (season === 'summer') {
        const grad = ctx.createRadialGradient(w * 0.88, h * 0.08, 10, w * 0.88, h * 0.08, 260);
        grad.addColorStop(0, 'rgba(253, 224, 71, 0.25)');
        grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      particles.forEach((p, idx) => {
        if (season === 'spring') {
          p.x += p.speedX + Math.sin(p.y * 0.02) * 0.35;
          p.y += p.speedY;
          p.rot = (p.rot || 0) + (p.rotSpeed || 0);
          if (p.y > h + 20) particles[idx] = createParticle(false);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color || '#FFB7C5';
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.58, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (season === 'summer') {
          p.phase = (p.phase || 0) + 0.035;
          p.x += p.speedX + Math.cos(p.phase) * 0.25;
          p.y += p.speedY;
          if (p.y < -15) {
            p.y = h + 15;
            p.x = Math.random() * w;
          }
          ctx.save();
          ctx.globalAlpha = 0.35 + Math.abs(Math.sin(p.phase)) * 0.55;
          ctx.fillStyle = p.color || '#FBBF24';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (season === 'autumn') {
          p.x += p.speedX + Math.sin(p.y * 0.018) * 0.55;
          p.y += p.speedY;
          p.rot = (p.rot || 0) + (p.rotSpeed || 0);
          if (p.y > h + 24) particles[idx] = createParticle(false);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color || '#E86F2C';
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.quadraticCurveTo(p.size * 0.85, 0, 0, p.size);
          ctx.quadraticCurveTo(-p.size * 0.85, 0, 0, -p.size);
          ctx.fill();
          ctx.restore();
        } else {
          p.x += p.speedX + Math.sin(p.y * 0.02) * 0.3;
          p.y += p.speedY;
          if (p.y > h + 15) particles[idx] = createParticle(false);
          ctx.save();
          ctx.globalAlpha = p.alpha || 0.7;
          ctx.fillStyle = '#CBD5E1';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      });

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [season]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-screen h-screen pointer-events-none z-[1]"
    />
  );
}
