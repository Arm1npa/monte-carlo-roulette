import React, { useEffect, useRef, useState } from 'react';
import {
  BigWinEvaluation,
  ConfettiParticle,
  spawnCelebrationParticles,
  stepCelebrationParticles,
} from '../game/confettiEngine';

export interface CelebrationBurstRequest {
  burstId: number;
  evaluation: BigWinEvaluation;
  winningNumber: number;
}

interface ConfettiOverlayProps {
  burstRequest: CelebrationBurstRequest | null;
}

export const ConfettiOverlay: React.FC<ConfettiOverlayProps> = ({ burstRequest }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<ConfettiParticle[]>([]);
  const rafRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0);

  const [isActive, setIsActive] = useState<boolean>(false);
  const [activeIntensity, setActiveIntensity] = useState<string>('none');
  const [headline, setHeadline] = useState<string>('');

  useEffect(() => {
    if (!burstRequest || !burstRequest.evaluation.isLargePayout) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const width = window.innerWidth || 1440;
    const height = window.innerHeight || 900;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);

    particlesRef.current = spawnCelebrationParticles(
      width,
      height,
      burstRequest.evaluation.particleCount
    );

    setIsActive(true);
    setActiveIntensity(burstRequest.evaluation.intensity ?? 'grand');
    setHeadline(burstRequest.evaluation.headline);
    lastFrameTimeRef.current = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(48, Math.max(8, now - lastFrameTimeRef.current));
      lastFrameTimeRef.current = now;

      particlesRef.current = stepCelebrationParticles(particlesRef.current, dt);

      const ctx = canvas.getContext('2d');
      if (ctx) {
        const currentDpr = Math.min(window.devicePixelRatio || 1, 2);
        ctx.save();
        ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);
        ctx.clearRect(0, 0, width, height);

        for (const p of particlesRef.current) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);

          // 3D tumbling illusion & metallic glitter shimmer
          const tiltScale = Math.cos(p.tiltAngle);
          const shimmer = 0.5 + 0.5 * Math.sin(p.shimmerPhase);
          ctx.globalAlpha = Math.max(0, Math.min(1, p.opacity * (0.72 + 0.28 * shimmer)));
          ctx.fillStyle = tiltScale >= 0 ? p.color : p.secondaryColor;

          if (p.shape === 'ribbon') {
            const w = p.size * 1.45;
            const h = Math.max(2, Math.abs(p.size * 0.72 * tiltScale));
            ctx.fillRect(-w / 2, -h / 2, w, h);
          } else if (p.shape === 'diamond') {
            // 4-point sparkling glitter star / diamond
            const rOuter = p.size * (0.85 + 0.35 * shimmer);
            const rInner = rOuter * 0.32;
            ctx.beginPath();
            for (let i = 0; i < 8; i++) {
              const angle = (i * Math.PI) / 4;
              const radius = i % 2 === 0 ? rOuter : rInner;
              const px = Math.cos(angle) * radius;
              const py = Math.sin(angle) * radius;
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
          } else {
            // Spinning gold coin disc
            const rx = p.size * 0.65;
            const ry = Math.max(1.5, Math.abs(rx * tiltScale));
            ctx.beginPath();
            ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        }

        ctx.restore();
      }

      if (particlesRef.current.length > 0) {
        rafRef.current = window.requestAnimationFrame(renderFrame);
      } else {
        setIsActive(false);
        setActiveIntensity('none');
        setHeadline('');
        rafRef.current = null;
      }
    };

    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = window.requestAnimationFrame(renderFrame);

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [burstRequest]);

  return (
    <div
      aria-hidden="true"
      data-testid="confetti-celebration-overlay"
      data-active={isActive ? 'true' : 'false'}
      data-intensity={activeIntensity}
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        data-testid="confetti-canvas"
        className="h-full w-full block"
      />

      {/* Celebratory Golden Banner Pill at Top Center during Big Win Burst */}
      {isActive && headline && (
        <div
          data-testid="confetti-celebration-banner"
          className="absolute left-1/2 top-16 -translate-x-1/2 animate-fade-in"
        >
          <div className="inline-flex items-center gap-2.5 rounded-full border-2 border-[#F4D27A] bg-[#1A1207]/95 px-5 py-2 shadow-[0_14px_38px_rgba(0,0,0,0.85),0_0_28px_rgba(244,210,122,0.45)]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#5CE1A4]" />
            <span className="font-display text-sm sm:text-base font-bold tracking-[0.12em] text-[#F4D27A] whitespace-nowrap">
              {headline}
            </span>
            <span className="h-2.5 w-2.5 rounded-full bg-[#5CE1A4]" />
          </div>
        </div>
      )}
    </div>
  );
};
