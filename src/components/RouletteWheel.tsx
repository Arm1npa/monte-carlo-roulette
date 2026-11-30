import React, { useEffect, useRef } from 'react';
import { WHEEL_NUMBERS, getNumberColor } from '../game/rouletteEngine';
import {
  POCKET_COUNT,
  SLICE_ANGLE,
  SpinKinematics,
  createSpinKinematics,
  sampleSpinPose,
} from '../game/wheelPhysics';
import { soundEngine } from '../game/soundEngine';

export interface SpinRequest {
  spinId: number;
  winningNumber: number;
  fastMode: boolean;
}

interface RouletteWheelProps {
  spinRequest: SpinRequest | null;
  lastWinningNumber: number | null;
  celebrationTrigger: number;
  idleShowcase?: boolean;
  onSpinComplete: (winningNumber: number) => void;
  sizeClassName?: string;
}

interface GoldParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

const CANVAS_SIZE = 760;
const CX = CANVAS_SIZE / 2;
const CY = CANVAS_SIZE / 2;
const PARTICLE_POOL_SIZE = 36;
const POCKET_OUTER_R = 296;
const NUMBER_INNER_R = 232;
const POCKET_INNER_R = 176;

function createOffscreenBowl(): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = CANVAS_SIZE;
  off.height = CANVAS_SIZE;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  // Ambient ground shadow under wheel bowl
  ctx.beginPath();
  ctx.arc(CX, CY + 6, 368, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fill();

  // Outer Mahogany/Walnut Wood Rim
  const rimGrad = ctx.createRadialGradient(CX - 60, CY - 70, 260, CX, CY, 370);
  rimGrad.addColorStop(0, '#5A2B12');
  rimGrad.addColorStop(0.55, '#3B1A0A');
  rimGrad.addColorStop(0.86, '#1E0C04');
  rimGrad.addColorStop(0.96, '#8B5E2A');
  rimGrad.addColorStop(1, '#3A1E0B');

  ctx.beginPath();
  ctx.arc(CX, CY, 368, 0, Math.PI * 2);
  ctx.fillStyle = rimGrad;
  ctx.fill();

  // Wood bevel brass accent ring
  ctx.beginPath();
  ctx.arc(CX, CY, 344, 0, Math.PI * 2);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(232, 196, 118, 0.45)';
  ctx.stroke();

  // Ball Track Channel
  const trackGrad = ctx.createRadialGradient(CX, CY, 294, CX, CY, 342);
  trackGrad.addColorStop(0, '#121820');
  trackGrad.addColorStop(0.55, '#1F2933');
  trackGrad.addColorStop(0.9, '#0F141A');
  trackGrad.addColorStop(1, '#2D1A0E');

  ctx.beginPath();
  ctx.arc(CX, CY, 340, 0, Math.PI * 2);
  ctx.fillStyle = trackGrad;
  ctx.fill();

  // 8 Brushed Brass Diamond Deflectors
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const dx = CX + Math.cos(a) * 320;
    const dy = CY + Math.sin(a) * 320;
    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(a + (i % 2 === 0 ? 0 : Math.PI / 2));

    const defGrad = ctx.createLinearGradient(-10, -5, 10, 5);
    defGrad.addColorStop(0, '#F6DDA0');
    defGrad.addColorStop(0.5, '#C8963E');
    defGrad.addColorStop(1, '#7A541C');

    ctx.fillStyle = defGrad;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(5.5, 0);
    ctx.lineTo(0, 11);
    ctx.lineTo(-5.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  return off;
}

function createOffscreenRotor(): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = CANVAS_SIZE;
  off.height = CANVAS_SIZE;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  ctx.save();
  ctx.translate(CX, CY);

  for (let idx = 0; idx < POCKET_COUNT; idx++) {
    const num = WHEEL_NUMBERS[idx];
    const startA = idx * SLICE_ANGLE;
    const endA = startA + SLICE_ANGLE;
    const midA = startA + SLICE_ANGLE / 2;
    const col = getNumberColor(num);

    // Outer number band sector
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, POCKET_OUTER_R, startA, endA);
    ctx.closePath();

    if (col === 'green') ctx.fillStyle = '#067A54';
    else if (col === 'red') ctx.fillStyle = '#B91C1C';
    else ctx.fillStyle = '#121821';
    ctx.fill();

    // Recessed inner pocket well
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, NUMBER_INNER_R, startA, endA);
    ctx.closePath();

    if (col === 'green') ctx.fillStyle = '#045D3F';
    else if (col === 'red') ctx.fillStyle = '#8F1616';
    else ctx.fillStyle = '#0A0E14';
    ctx.fill();

    // Brass fret divider wall
    ctx.beginPath();
    ctx.moveTo(Math.cos(startA) * POCKET_INNER_R, Math.sin(startA) * POCKET_INNER_R);
    ctx.lineTo(Math.cos(startA) * POCKET_OUTER_R, Math.sin(startA) * POCKET_OUTER_R);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#D9B15E';
    ctx.stroke();

    // Pocket Numeral
    ctx.save();
    ctx.rotate(midA);
    ctx.translate(POCKET_OUTER_R - 31, 0);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#F7F3EB';
    ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), 0, 0);
    ctx.restore();
  }

  // Concentric Brass Ring Borders on Rotor
  ctx.beginPath();
  ctx.arc(0, 0, POCKET_OUTER_R, 0, Math.PI * 2);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#D4A44B';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, NUMBER_INNER_R, 0, Math.PI * 2);
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = 'rgba(232, 196, 118, 0.8)';
  ctx.stroke();

  // Inner Cone Dish
  const coneGrad = ctx.createRadialGradient(-28, -32, 16, 0, 0, POCKET_INNER_R);
  coneGrad.addColorStop(0, '#5E3418');
  coneGrad.addColorStop(0.55, '#2E1609');
  coneGrad.addColorStop(0.88, '#1B0C04');
  coneGrad.addColorStop(1, '#D4A44B');

  ctx.beginPath();
  ctx.arc(0, 0, POCKET_INNER_R, 0, Math.PI * 2);
  ctx.fillStyle = coneGrad;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, POCKET_INNER_R, 0, Math.PI * 2);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#D4A44B';
  ctx.stroke();

  // Decorative inner brass inlay ring
  ctx.beginPath();
  ctx.arc(0, 0, 128, 0, Math.PI * 2);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(232, 196, 118, 0.35)';
  ctx.stroke();

  // Sculpted Turret Cross Spokes
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);

    const spokeGrad = ctx.createLinearGradient(-8, -112, 8, -112);
    spokeGrad.addColorStop(0, '#8A5D20');
    spokeGrad.addColorStop(0.45, '#F6DC9B');
    spokeGrad.addColorStop(1, '#9E6E28');

    ctx.beginPath();
    ctx.moveTo(-6, -112);
    ctx.lineTo(6, -112);
    ctx.lineTo(9, -28);
    ctx.lineTo(-9, -28);
    ctx.closePath();
    ctx.fillStyle = spokeGrad;
    ctx.fill();

    // Rounded brass finial knob
    const knobGrad = ctx.createRadialGradient(-4, -118, 2, 0, -114, 14);
    knobGrad.addColorStop(0, '#FFF7DF');
    knobGrad.addColorStop(0.45, '#E3B962');
    knobGrad.addColorStop(1, '#7D5116');
    ctx.beginPath();
    ctx.arc(0, -114, 13, 0, Math.PI * 2);
    ctx.fillStyle = knobGrad;
    ctx.fill();

    ctx.restore();
  }

  // Central Brass Spindle Cap
  const hubGrad = ctx.createRadialGradient(-10, -10, 4, 0, 0, 44);
  hubGrad.addColorStop(0, '#FFFDF5');
  hubGrad.addColorStop(0.32, '#EBC779');
  hubGrad.addColorStop(0.75, '#A67326');
  hubGrad.addColorStop(1, '#58380F');

  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.fillStyle = hubGrad;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 244, 214, 0.55)';
  ctx.stroke();

  ctx.restore();
  return off;
}

export const RouletteWheel: React.FC<RouletteWheelProps> = ({
  spinRequest,
  lastWinningNumber,
  celebrationTrigger,
  idleShowcase = false,
  onSpinComplete,
  sizeClassName = 'w-[300px] h-[300px] sm:w-[356px] sm:h-[356px] xl:w-[400px] xl:h-[400px]',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onSpinCompleteRef = useRef(onSpinComplete);
  onSpinCompleteRef.current = onSpinComplete;

  const lastWinningNumberRef = useRef<number | null>(lastWinningNumber);
  lastWinningNumberRef.current = lastWinningNumber;

  const idleShowcaseRef = useRef<boolean>(idleShowcase);
  idleShowcaseRef.current = idleShowcase;

  const animRef = useRef<{
    wheelAngle: number;
    ballAngle: number;
    ballRadius: number;
    activeSpin: {
      kinematics: SpinKinematics;
      startTimeMs: number;
      lastTickPocket: number;
      settledSoundPlayed: boolean;
    } | null;
    handledSpinId: number;
    particles: GoldParticle[];
    hasActiveParticles: boolean;
    lastFrameMs: number;
    lastPaintMs: number;
    winFlashAlpha: number;
  }>({
    wheelAngle: -Math.PI / 2 - SLICE_ANGLE / 2,
    ballAngle: -Math.PI / 2,
    ballRadius: 316,
    activeSpin: null,
    handledSpinId: 0,
    particles: Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 3,
    })),
    hasActiveParticles: false,
    lastFrameMs: 0,
    lastPaintMs: 0,
    winFlashAlpha: 0,
  });

  useEffect(() => {
    if (!spinRequest || spinRequest.spinId === animRef.current.handledSpinId) return;
    animRef.current.handledSpinId = spinRequest.spinId;

    const kinematics = createSpinKinematics(
      animRef.current.wheelAngle,
      spinRequest.winningNumber,
      spinRequest.fastMode
    );
    animRef.current.activeSpin = {
      kinematics,
      startTimeMs: performance.now(),
      lastTickPocket: -1,
      settledSoundPlayed: false,
    };
    animRef.current.winFlashAlpha = 0;
  }, [spinRequest]);

  useEffect(() => {
    if (celebrationTrigger <= 0) return;
    const state = animRef.current;
    const bx = CX + Math.cos(state.ballAngle) * state.ballRadius;
    const by = CY + Math.sin(state.ballAngle) * state.ballRadius;
    state.winFlashAlpha = 1;
    state.hasActiveParticles = true;

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = state.particles[i];
      const angle = (Math.PI * 2 * i) / PARTICLE_POOL_SIZE + (Math.random() - 0.5) * 0.25;
      const speed = 65 + Math.random() * 145;
      p.active = true;
      p.x = bx;
      p.y = by;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.life = 0;
      p.maxLife = 0.65 + Math.random() * 0.45;
      p.size = 2.5 + Math.random() * 3.5;
    }
  }, [celebrationTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Pre-render heavy gradients & 37 pocket paths once into offscreen bitmaps
    const bowlCanvas = createOffscreenBowl();
    const rotorCanvas = createOffscreenRotor();

    let rafId = 0;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderFrame = (nowMs: number) => {
      const state = animRef.current;
      const isBusy =
        state.activeSpin !== null || state.hasActiveParticles || state.winFlashAlpha > 0;

      // Throttle gentle idle drift to ~24fps to keep CPU/compositor ultra-light; run full 60fps during spins
      if (!isBusy && state.lastPaintMs > 0 && nowMs - state.lastPaintMs < 42) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      const rawDt = state.lastFrameMs ? (nowMs - state.lastFrameMs) / 1000 : 0.016;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      state.lastFrameMs = nowMs;
      state.lastPaintMs = nowMs;

      // 1. Update kinematics
      if (state.activeSpin) {
        const spin = state.activeSpin;
        const elapsed = nowMs - spin.startTimeMs;
        const t = Math.min(elapsed / spin.kinematics.durationMs, 1);
        const pose = sampleSpinPose(spin.kinematics, t);

        state.wheelAngle = pose.wheelAngle;
        state.ballAngle = pose.ballAngle;
        state.ballRadius = pose.ballRadius;

        if (pose.ballPocketIndex !== spin.lastTickPocket && t < 0.88) {
          spin.lastTickPocket = pose.ballPocketIndex;
          soundEngine.playFretTick(1 - t * 0.65);
        }

        if (t >= 0.86 && !spin.settledSoundPlayed) {
          spin.settledSoundPlayed = true;
          soundEngine.playPocketSettle();
        }

        if (t >= 1) {
          const finalNum = spin.kinematics.winningNumber;
          state.activeSpin = null;
          state.winFlashAlpha = 0.85;
          onSpinCompleteRef.current(finalNum);
        }
      } else if (!reducedMotion) {
        const idleSpeed = idleShowcaseRef.current ? 0.2 : 0.08;
        const deltaAngle = idleSpeed * dt;
        state.wheelAngle += deltaAngle;
        state.ballAngle += deltaAngle;
      }

      if (state.winFlashAlpha > 0) {
        state.winFlashAlpha = Math.max(0, state.winFlashAlpha - dt * 0.85);
      }

      // 2. Fast composited draw (2 offscreen blits + ball)
      ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      ctx.drawImage(bowlCanvas, 0, 0);

      ctx.save();
      ctx.translate(CX, CY);
      ctx.rotate(state.wheelAngle);
      ctx.drawImage(rotorCanvas, -CX, -CY);

      // Winning pocket highlight overlay (annular pocket ring only, never overlapping inner cone)
      const highlightedNum = !state.activeSpin ? lastWinningNumberRef.current : null;
      if (highlightedNum !== null) {
        const winIdx = WHEEL_NUMBERS.indexOf(highlightedNum);
        if (winIdx !== -1) {
          const startA = winIdx * SLICE_ANGLE;
          const endA = startA + SLICE_ANGLE;
          ctx.beginPath();
          ctx.arc(0, 0, POCKET_OUTER_R, startA, endA);
          ctx.arc(0, 0, POCKET_INNER_R, endA, startA, true);
          ctx.closePath();
          ctx.fillStyle = `rgba(246, 213, 140, ${0.24 + state.winFlashAlpha * 0.28})`;
          ctx.fill();
        }
      }
      ctx.restore();

      // 3. Ivory Pearl Roulette Ball
      const bx = CX + Math.cos(state.ballAngle) * state.ballRadius;
      const by = CY + Math.sin(state.ballAngle) * state.ballRadius;

      ctx.beginPath();
      ctx.arc(bx + 3.5, by + 4.5, 11.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fill();

      const ballGrad = ctx.createRadialGradient(bx - 4, by - 4, 1.5, bx, by, 11.5);
      ballGrad.addColorStop(0, '#FFFFFF');
      ballGrad.addColorStop(0.55, '#EFECE4');
      ballGrad.addColorStop(0.88, '#B8B1A3');
      ballGrad.addColorStop(1, '#7D766B');

      ctx.beginPath();
      ctx.arc(bx, by, 11, 0, Math.PI * 2);
      ctx.fillStyle = ballGrad;
      ctx.fill();

      // 4. Pooled Gold Win Particles
      if (state.hasActiveParticles) {
        let stillAlive = false;
        for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
          const p = state.particles[i];
          if (!p.active) continue;
          p.life += dt;
          if (p.life >= p.maxLife) {
            p.active = false;
            continue;
          }
          stillAlive = true;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.94;
          p.vy *= 0.94;

          const alpha = 1 - p.life / p.maxLife;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(246, 213, 140, ${alpha.toFixed(3)})`;
          ctx.fill();
        }
        state.hasActiveParticles = stillAlive;
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className={`relative flex items-center justify-center shrink-0 ${sizeClassName}`}>
      <canvas
        ref={canvasRef}
        width={CANVAS_SIZE}
        height={CANVAS_SIZE}
        data-testid="roulette-wheel-canvas"
        data-spinning={spinRequest && animRef.current.activeSpin ? 'true' : 'false'}
        data-winning-number={lastWinningNumber ?? ''}
        className="w-full h-full block select-none"
        aria-label="European Roulette Wheel"
      />
    </div>
  );
};
