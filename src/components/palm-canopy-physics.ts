import { PALM_FROND_SPECS, type PalmFrondSpec } from "./palm-canopy-specs";

export interface FrondPhysicsState {
  bendPos: number;
  bendVel: number;
  tipPos: number;
  tipVel: number;
  flutterPos: number;
  flutterVel: number;
  energy: number;
}

export interface PointAngle {
  x: number;
  y: number;
  angle: number;
  t: number;
}

export function createInitialFrondStates(count = PALM_FROND_SPECS.length): FrondPhysicsState[] {
  return Array.from({ length: count }, () => ({
    bendPos: 0,
    bendVel: 0,
    tipPos: 0,
    tipVel: 0,
    flutterPos: 0,
    flutterVel: 0,
    energy: 0
  }));
}

export function resetFrondStates(states: FrondPhysicsState[]): void {
  for (const s of states) {
    s.bendPos = 0;
    s.bendVel = 0;
    s.tipPos = 0;
    s.tipVel = 0;
    s.flutterPos = 0;
    s.flutterVel = 0;
    s.energy = 0;
  }
}

/**
 * Seeds a smooth velocity-only opening breeze from rest (`pos = 0`) so the
 * 7 palm fronds start gliding fluidly from frame 0 with zero position jump.
 */
export function applyOpeningBreeze(
  states: FrondPhysicsState[],
  specs: readonly PalmFrondSpec[] = PALM_FROND_SPECS
): void {
  for (let i = 0; i < Math.min(states.length, specs.length); i++) {
    const dir = specs[i].windDir;
    const flex = specs[i].flexibility;
    states[i].bendPos = 0;
    states[i].bendVel = 1.05 * dir * flex;
    states[i].tipPos = 0;
    states[i].tipVel = 1.55 * dir * flex;
    states[i].flutterPos = 0;
    states[i].flutterVel = 3.0 * dir;
    states[i].energy = 0.62;
  }
}

export function isCanopySettled(states: readonly FrondPhysicsState[]): boolean {
  for (const s of states) {
    if (
      Math.abs(s.bendPos) > 0.002 ||
      Math.abs(s.bendVel) > 0.004 ||
      Math.abs(s.tipPos) > 0.0025 ||
      Math.abs(s.tipVel) > 0.0045 ||
      Math.abs(s.flutterPos) > 0.0025 ||
      Math.abs(s.flutterVel) > 0.005 ||
      s.energy > 0.004
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Advances coupled cantilever-frond physics for one palm branch:
 * Strictly motionless when idle; reacts actively to scroll motion and slowly
 * glides back to its exact resting position once scrolling stops.
 */
export function stepFrondPhysics(
  state: FrondPhysicsState,
  spec: PalmFrondSpec,
  scrollDeltaPx: number,
  dtSec: number
): void {
  const dt = Math.min(0.04, Math.max(0.001, dtSec));

  // Cap sudden scroll jumps (e.g. tab switch scrollTo(0)) into a smooth lively breeze.
  const safeDelta =
    Math.abs(scrollDeltaPx) > 260
      ? Math.sign(scrollDeltaPx) * 58
      : Math.max(-110, Math.min(110, scrollDeltaPx));

  const gust = Math.tanh(safeDelta / 14) * spec.windDir * spec.flexibility;

  // Slightly softer frequency & viscous damping give a slow, graceful return to rest.
  const wStem = spec.stemFreq * 0.78;
  const kStem = wStem * wStem;
  const cStem = 2 * 0.34 * wStem;
  const stemForce = gust * 9.8 - kStem * state.bendPos - cStem * state.bendVel;
  state.bendVel += stemForce * dt;
  state.bendPos = Math.max(-0.78, Math.min(0.78, state.bendPos + state.bendVel * dt));

  const wTip = wStem * 1.38;
  const kTip = wTip * wTip;
  const cTip = 2 * 0.3 * wTip;
  const tipForce =
    (state.bendPos * 0.98 + gust * 1.15 - state.tipPos) * kTip * 0.58 - cTip * state.tipVel;
  state.tipVel += tipForce * dt;
  state.tipPos = Math.max(-0.96, Math.min(0.96, state.tipPos + state.tipVel * dt));

  const wLeaf = 6.2 + (spec.phase % 1.3);
  const kLeaf = wLeaf * wLeaf;
  const cLeaf = 2 * 0.32 * wLeaf;
  const leafForce = gust * 17.5 - kLeaf * state.flutterPos - cLeaf * state.flutterVel;
  state.flutterVel += leafForce * dt;
  state.flutterPos = Math.max(-1.05, Math.min(1.05, state.flutterPos + state.flutterVel * dt));

  const targetEnergy = Math.min(1, Math.abs(gust) * 1.35);
  const rate = targetEnergy > state.energy ? 10.5 : 1.3;
  state.energy += (targetEnergy - state.energy) * Math.min(1, rate * dt);
}

/**
 * Integrates palm rachis spine from an off-screen trunk pivot (t=0 -> 0 displacement)
 * to a flexible whipping tip (t=1). Because the real trunk sits off-screen, even the
 * near-edge 10-20% of the frond pivots gently (`0.28 * bendPos`) while curvature
 * still grows strongly toward the tip.
 */
export function sampleCantileverSpine(
  rootX: number,
  rootY: number,
  baseAngle: number,
  naturalCurve: number,
  length: number,
  bendPos: number,
  tipPos: number,
  segments = 16
): PointAngle[] {
  const pts: PointAngle[] = [{ x: rootX, y: rootY, angle: baseAngle + bendPos * 0.28, t: 0 }];
  const stepLen = length / segments;
  let x = rootX;
  let y = rootY;

  for (let i = 1; i <= segments; i++) {
    const t = i / segments;
    const tMid = (i - 0.5) / segments;
    const midAngle =
      baseAngle +
      naturalCurve * tMid +
      bendPos * (0.28 + 0.72 * Math.pow(tMid, 1.15)) +
      tipPos * Math.pow(tMid, 1.9);
    x += Math.cos(midAngle) * stepLen;
    y += Math.sin(midAngle) * stepLen;
    const endAngle =
      baseAngle +
      naturalCurve * t +
      bendPos * (0.28 + 0.72 * Math.pow(t, 1.15)) +
      tipPos * Math.pow(t, 1.9);
    pts.push({ x, y, angle: endAngle, t });
  }

  return pts;
}
