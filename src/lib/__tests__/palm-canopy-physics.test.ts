import { describe, expect, it } from "vitest";
import {
  applyOpeningBreeze,
  createInitialFrondStates,
  isCanopySettled,
  sampleCantileverSpine,
  stepFrondPhysics
} from "@/components/palm-canopy-physics";
import { PALM_FROND_SPECS } from "@/components/palm-canopy-specs";

describe("palm-canopy-physics (cantilever root-to-tip frond & leaflet dynamics)", () => {
  it("defines 7 edge-clamped palm fronds and keeps root fixed while tip deflection grows monotonically", () => {
    expect(PALM_FROND_SPECS).toHaveLength(7);

    const rest = sampleCantileverSpine(400, 20, Math.PI - 0.34, -0.34, 320, 0, 0, 16);
    const bent = sampleCantileverSpine(400, 20, Math.PI - 0.34, -0.34, 320, 0.42, 0.56, 16);

    expect(bent[0].x).toBe(rest[0].x);
    expect(bent[0].y).toBe(rest[0].y);

    const dist = (i: number) => Math.hypot(bent[i].x - rest[i].x, bent[i].y - rest[i].y);
    const nearBase = dist(3);
    const middle = dist(8);
    const tip = dist(16);

    // Near-edge 10-20% still sways visibly, while deflection grows progressively stronger toward the tip
    expect(nearBase).toBeGreaterThan(8);
    expect(middle).toBeGreaterThan(nearBase * 2.5);
    expect(tip).toBeGreaterThan(middle * 2.2);
  });

  it("produces lively bend, tip whip, and leaflet flutter on scroll while clamping huge jumps safely", () => {
    const states = createInitialFrondStates(PALM_FROND_SPECS.length);
    const spec = PALM_FROND_SPECS[0];
    const st = states[0];

    for (let i = 0; i < 6; i++) {
      stepFrondPhysics(st, spec, 45, 0.016);
    }
    expect(Math.abs(st.bendPos)).toBeGreaterThan(0.02);
    expect(Math.abs(st.tipPos)).toBeGreaterThan(0.01);
    expect(Math.abs(st.flutterPos)).toBeGreaterThan(0.04);

    stepFrondPhysics(st, spec, -1500, 0.016);
    expect(Number.isFinite(st.bendPos)).toBe(true);
    expect(Math.abs(st.bendPos)).toBeLessThanOrEqual(0.78);
    expect(Math.abs(st.tipPos)).toBeLessThanOrEqual(0.96);
    expect(Math.abs(st.flutterPos)).toBeLessThanOrEqual(1.05);
  });

  it("stays strictly motionless when page is idle and slowly settles back to rest after motion", () => {
    const idleStates = createInitialFrondStates(PALM_FROND_SPECS.length);
    for (let frame = 0; frame < 60; frame++) {
      for (let i = 0; i < PALM_FROND_SPECS.length; i++) {
        stepFrondPhysics(idleStates[i], PALM_FROND_SPECS[i], 0, 0.016);
      }
    }
    expect(isCanopySettled(idleStates)).toBe(true);
    expect(idleStates[0].bendPos).toBe(0);
    expect(idleStates[0].flutterPos).toBe(0);
    expect(idleStates[0].energy).toBe(0);

    const activeStates = createInitialFrondStates(PALM_FROND_SPECS.length);
    applyOpeningBreeze(activeStates, PALM_FROND_SPECS);
    expect(activeStates[0].bendPos).toBe(0);
    expect(Math.abs(activeStates[0].bendVel)).toBeGreaterThan(1);
    expect(isCanopySettled(activeStates)).toBe(false);

    // After ~10 seconds without scrolling, all fronds smoothly settle back to rest.
    for (let frame = 0; frame < 620; frame++) {
      for (let i = 0; i < PALM_FROND_SPECS.length; i++) {
        stepFrondPhysics(activeStates[i], PALM_FROND_SPECS[i], 0, 0.016);
      }
    }
    expect(isCanopySettled(activeStates)).toBe(true);
  });
});
