import { WHEEL_NUMBERS } from './rouletteEngine';

export const POCKET_COUNT = WHEEL_NUMBERS.length;
export const SLICE_ANGLE = (Math.PI * 2) / POCKET_COUNT;

export interface SpinKinematics {
  winningNumber: number;
  winningIndex: number;
  durationMs: number;
  startWheelAngle: number;
  targetWheelAngle: number;
  startBallAngle: number;
  targetBallAngle: number;
  outerTrackRadius: number;
  pocketRestRadius: number;
}

export interface WheelFramePose {
  wheelAngle: number;
  ballAngle: number;
  ballRadius: number;
  /** Progress normalized [0, 1] */
  progress: number;
  /** Pocket index currently directly beneath the ball */
  ballPocketIndex: number;
}

export function normalizeAngle(angle: number): number {
  const tau = Math.PI * 2;
  return ((angle % tau) + tau) % tau;
}

export function easeOutQuart(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 4);
}

export function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

/**
 * Computes deterministic spin kinematics so that at progress = 1.0,
 * the ball settles squarely inside the center of the winningNumber pocket.
 */
export function createSpinKinematics(
  currentWheelAngle: number,
  winningNumber: number,
  fastMode: boolean,
  rng: () => number = Math.random
): SpinKinematics {
  const winningIndex = WHEEL_NUMBERS.indexOf(winningNumber);
  if (winningIndex === -1) {
    throw new Error(`Invalid European roulette number: ${winningNumber}`);
  }

  const startWheelAngle = normalizeAngle(currentWheelAngle);
  const wheelTurns = fastMode ? 3 + rng() * 1.2 : 5.2 + rng() * 1.8;
  const targetWheelAngle = startWheelAngle + wheelTurns * Math.PI * 2;

  // Exact world-space angle of the center of the winning pocket when the wheel stops
  const finalPocketWorldAngle = targetWheelAngle + (winningIndex + 0.5) * SLICE_ANGLE;

  // Ball spins counter-clockwise (decreasing angle) several turns and lands on finalPocketWorldAngle
  const ballTurns = fastMode ? 5 + Math.floor(rng() * 2) : 8 + Math.floor(rng() * 3);
  const startBallAngle = finalPocketWorldAngle + ballTurns * Math.PI * 2;
  const targetBallAngle = finalPocketWorldAngle;

  return {
    winningNumber,
    winningIndex,
    durationMs: fastMode ? 1550 : 4600,
    startWheelAngle,
    targetWheelAngle,
    startBallAngle,
    targetBallAngle,
    outerTrackRadius: 316,
    pocketRestRadius: 206,
  };
}

/**
 * Samples the exact wheel & ball coordinates at normalized spin progress t in [0, 1].
 */
export function sampleSpinPose(kinematics: SpinKinematics, tRaw: number): WheelFramePose {
  const t = Math.max(0, Math.min(1, tRaw));
  const wheelEase = easeOutCubic(t);
  const ballEase = easeOutQuart(t);

  const wheelAngle =
    kinematics.startWheelAngle +
    (kinematics.targetWheelAngle - kinematics.startWheelAngle) * wheelEase;

  // Ball rotates fast on track, then drops into the pocket ring, then rides with the pocket
  let ballAngle: number;
  if (t < 0.86) {
    ballAngle =
      kinematics.startBallAngle +
      (kinematics.targetBallAngle - kinematics.startBallAngle) * ballEase;
  } else {
    // Smooth lock-in rattle into the exact moving pocket center for the final 14%
    const lockT = (t - 0.86) / 0.14;
    const rawBall =
      kinematics.startBallAngle +
      (kinematics.targetBallAngle - kinematics.startBallAngle) * ballEase;
    const exactMovingPocketAngle =
      wheelAngle + (kinematics.winningIndex + 0.5) * SLICE_ANGLE;
    // Shortest angular delta from rawBall to exactMovingPocketAngle
    let delta = normalizeAngle(exactMovingPocketAngle - rawBall);
    if (delta > Math.PI) delta -= Math.PI * 2;
    const dampedRattle = Math.sin(lockT * Math.PI * 3) * (1 - lockT) * 0.018;
    ballAngle = rawBall + delta * easeOutCubic(lockT) + dampedRattle;
  }

  let ballRadius: number;
  if (t < 0.58) {
    // High on outer brass ball track
    ballRadius = kinematics.outerTrackRadius;
  } else if (t < 0.86) {
    // Drop inward past diamond deflectors with realistic damped bounces
    const dropT = (t - 0.58) / (0.86 - 0.58);
    const bounce = Math.abs(Math.sin(dropT * Math.PI * 2.5)) * (1 - dropT) * 20;
    ballRadius =
      kinematics.outerTrackRadius -
      (kinematics.outerTrackRadius - kinematics.pocketRestRadius) * dropT +
      bounce;
  } else {
    // Micro-settle inside the pocket well
    const settleT = (t - 0.86) / 0.14;
    const microBounce = Math.abs(Math.sin(settleT * Math.PI * 2)) * (1 - settleT) * 4;
    ballRadius = kinematics.pocketRestRadius + microBounce;
  }

  const relativeAngle = normalizeAngle(ballAngle - wheelAngle);
  const ballPocketIndex = Math.floor(relativeAngle / SLICE_ANGLE) % POCKET_COUNT;

  return {
    wheelAngle,
    ballAngle,
    ballRadius,
    progress: t,
    ballPocketIndex,
  };
}

/**
 * Given a final wheelAngle and ballAngle, returns which pocket index the ball visually occupies.
 */
export function getPocketIndexAtAngle(wheelAngle: number, ballAngle: number): number {
  const rel = normalizeAngle(ballAngle - wheelAngle);
  return Math.floor(rel / SLICE_ANGLE) % POCKET_COUNT;
}
