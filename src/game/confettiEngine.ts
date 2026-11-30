import { SpinRecord } from './rouletteEngine';

export type CelebrationIntensity = 'standard' | 'grand' | 'jackpot';

export type ParticleShape = 'ribbon' | 'diamond' | 'coin';

export interface ConfettiParticle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  size: number;
  color: string;
  secondaryColor: string;
  shape: ParticleShape;
  rotation: number;
  rotationSpeed: number;
  tiltAngle: number;
  tiltSpeed: number;
  shimmerPhase: number;
  shimmerSpeed: number;
  opacity: number;
  lifeMs: number;
  maxLifeMs: number;
}

export interface BigWinEvaluation {
  isWin: boolean;
  isLargePayout: boolean;
  intensity: CelebrationIntensity | null;
  particleCount: number;
  durationMs: number;
  headline: string;
}

/** Monte Carlo luxury metallic gold, champagne, emerald, and ruby confetti palette */
export const MONTE_CARLO_CONFETTI_PALETTE: ReadonlyArray<{
  primary: string;
  secondary: string;
}> = [
  { primary: '#F4D27A', secondary: '#C8963E' }, // Champagne Gold
  { primary: '#E8C476', secondary: '#9E7325' }, // Brushed Brass
  { primary: '#FFF6DC', secondary: '#D4A44B' }, // Ivory Foil
  { primary: '#5CE1A4', secondary: '#077A52' }, // Monte Carlo Emerald
  { primary: '#F59E0B', secondary: '#B45309' }, // Warm Amber Gold
  { primary: '#EF4444', secondary: '#991B1B' }, // Casino Crimson Foil
];

/**
 * Evaluates a resolved spin record to determine whether it qualifies for a screen-wide
 * celebration burst and what intensity / particle count to spawn.
 *
 * Thresholds:
 * - Jackpot burst ('jackpot'): totalReturn >= $500 OR multiplier >= 18x (Straight / Split wins) OR has a Straight Up win
 * - Grand burst ('grand'): totalReturn >= $150 OR netProfit >= $100 OR multiplier >= 3x (Corner / Dozen / Column / multi-stack wins)
 * - Standard celebration ('standard'): any profitable win with netProfit >= $50 or totalReturn >= $75
 */
export function evaluateWinCelebration(record: SpinRecord): BigWinEvaluation {
  if (record.totalReturn <= 0 || record.netProfit <= 0) {
    return {
      isWin: record.totalReturn > 0,
      isLargePayout: false,
      intensity: null,
      particleCount: 0,
      durationMs: 0,
      headline: '',
    };
  }

  const returnMultiplier =
    record.totalBet > 0 ? record.totalReturn / record.totalBet : 0;
  const hasStraightUpWin = record.winningBetIds.some((id) => id.startsWith('num_'));
  const hasInsideSplitOrCorner = record.winningBetIds.some(
    (id) => id.startsWith('split_') || id.startsWith('corner_')
  );

  // Jackpot tier: Straight-up hit, 18x+ return multiplier, or $500+ payout
  if (
    hasStraightUpWin ||
    returnMultiplier >= 18 ||
    record.totalReturn >= 500 ||
    record.netProfit >= 350
  ) {
    return {
      isWin: true,
      isLargePayout: true,
      intensity: 'jackpot',
      particleCount: 135,
      durationMs: 3800,
      headline: `JACKPOT PAYOUT · +$${Math.round(record.totalReturn).toLocaleString('en-US')}`,
    };
  }

  // Grand tier: Split/Corner/Dozen/Column win (3x+ return), or $150+ total return, or $100+ net profit
  if (
    hasInsideSplitOrCorner ||
    returnMultiplier >= 3 ||
    record.totalReturn >= 150 ||
    record.netProfit >= 100
  ) {
    return {
      isWin: true,
      isLargePayout: true,
      intensity: 'grand',
      particleCount: 95,
      durationMs: 3200,
      headline: `BIG WIN · +$${Math.round(record.totalReturn).toLocaleString('en-US')}`,
    };
  }

  // Standard notable payout tier: netProfit >= $25 or totalReturn >= $50
  if (record.netProfit >= 25 || record.totalReturn >= 50) {
    return {
      isWin: true,
      isLargePayout: true,
      intensity: 'standard',
      particleCount: 64,
      durationMs: 2600,
      headline: `WINNING SPIN · +$${Math.round(record.totalReturn).toLocaleString('en-US')}`,
    };
  }

  return {
    isWin: true,
    isLargePayout: false,
    intensity: null,
    particleCount: 0,
    durationMs: 0,
    headline: '',
  };
}

/**
 * Generates an initial array of screen-wide confetti & glitter particles originating from
 * dual side-cannon bursts and a top champagne glitter shower across the viewport.
 */
export function spawnCelebrationParticles(
  viewportWidth: number,
  viewportHeight: number,
  count: number,
  rng: () => number = Math.random
): ConfettiParticle[] {
  const safeW = Math.max(320, viewportWidth);
  const safeH = Math.max(320, viewportHeight);
  const particles: ConfettiParticle[] = [];
  const shapes: ParticleShape[] = ['ribbon', 'diamond', 'coin'];

  for (let i = 0; i < count; i++) {
    const swatch =
      MONTE_CARLO_CONFETTI_PALETTE[
        Math.floor(rng() * MONTE_CARLO_CONFETTI_PALETTE.length)
      ];
    const shape = shapes[i % shapes.length];

    // 3 emitter zones:
    // 0: Left golden cannon (firing up-right across the wheel & table)
    // 1: Right golden cannon (firing up-left across the table)
    // 2: Top canopy glitter cascade across the full screen width
    const emitterMode = i % 3;
    let x = 0;
    let y = 0;
    let vx = 0;
    let vy = 0;

    if (emitterMode === 0) {
      x = safeW * (0.04 + rng() * 0.16);
      y = safeH * (0.55 + rng() * 0.25);
      const speed = 420 + rng() * 520;
      const angle = -Math.PI * (0.24 + rng() * 0.22); // up and right
      vx = Math.cos(angle) * speed;
      vy = Math.sin(angle) * speed;
    } else if (emitterMode === 1) {
      x = safeW * (0.8 + rng() * 0.16);
      y = safeH * (0.55 + rng() * 0.25);
      const speed = 420 + rng() * 520;
      const angle = -Math.PI * (0.54 + rng() * 0.22); // up and left
      vx = Math.cos(angle) * speed;
      vy = Math.sin(angle) * speed;
    } else {
      x = safeW * (0.08 + rng() * 0.84);
      y = -20 - rng() * (safeH * 0.18);
      vx = (rng() - 0.5) * 220;
      vy = 90 + rng() * 210;
    }

    const maxLifeMs = 2300 + rng() * 1400;

    particles.push({
      id: i,
      x,
      y,
      vx,
      vy,
      gravity: 360 + rng() * 180,
      drag: 0.985,
      size: shape === 'ribbon' ? 8 + rng() * 6 : 6 + rng() * 5,
      color: swatch.primary,
      secondaryColor: swatch.secondary,
      shape,
      rotation: rng() * Math.PI * 2,
      rotationSpeed: (rng() - 0.5) * 7,
      tiltAngle: rng() * Math.PI * 2,
      tiltSpeed: 3 + rng() * 6,
      shimmerPhase: rng() * Math.PI * 2,
      shimmerSpeed: 5 + rng() * 7,
      opacity: 1,
      lifeMs: 0,
      maxLifeMs,
    });
  }

  return particles;
}

/**
 * Steps all active confetti & glitter particles forward by `dtMs` milliseconds.
 * Pure deterministic update function for smooth 60fps canvas animation and unit testing.
 */
export function stepCelebrationParticles(
  particles: readonly ConfettiParticle[],
  dtMs: number
): ConfettiParticle[] {
  const dtSec = Math.max(0, Math.min(0.1, dtMs / 1000));
  const next: ConfettiParticle[] = [];

  for (const p of particles) {
    const nextLife = p.lifeMs + dtMs;
    if (nextLife >= p.maxLifeMs) {
      continue;
    }

    const dragFactor = Math.pow(p.drag, dtMs / 16.67);
    const vx = p.vx * dragFactor + Math.sin(nextLife * 0.004 + p.id) * 6 * dtSec;
    const vy = p.vy * dragFactor + p.gravity * dtSec;

    const x = p.x + vx * dtSec;
    const y = p.y + vy * dtSec;

    const lifeProgress = nextLife / p.maxLifeMs;
    // Fade smoothly during final 28% of lifetime
    const fadeAlpha =
      lifeProgress > 0.72 ? Math.max(0, 1 - (lifeProgress - 0.72) / 0.28) : 1;

    next.push({
      ...p,
      x,
      y,
      vx,
      vy,
      rotation: p.rotation + p.rotationSpeed * dtSec,
      tiltAngle: p.tiltAngle + p.tiltSpeed * dtSec,
      shimmerPhase: p.shimmerPhase + p.shimmerSpeed * dtSec,
      opacity: fadeAlpha,
      lifeMs: nextLife,
    });
  }

  return next;
}
