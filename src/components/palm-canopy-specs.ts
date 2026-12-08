export interface PalmFrondSpec {
  id: string;
  /** Fixed clamped stem root in normalized viewport coordinates (0..1). */
  rootXRatio: number;
  rootYRatio: number;
  /** Pixel tuck beyond the viewport edge so the stem base stays hidden off-screen. */
  rootOffsetX: number;
  rootOffsetY: number;
  /** Base rachis exit angle in radians (0 = right, PI = left, +PI/2 = down). */
  baseAngle: number;
  /** Natural graceful resting arch along the palm rachis in radians. */
  naturalCurve: number;
  lengthScale: number;
  minLength: number;
  maxLength: number;
  baseWidth: number;
  /** +1 for right-edge fronds (angle ~PI), -1 for left-edge fronds (angle ~0), so swipe-up bends all fronds upward. */
  windDir: 1 | -1;
  flexibility: number;
  stemFreq: number;
  phase: number;
  opacity: number;
  leafletPairs: number;
  /** Peak leaflet length in px at base scale. */
  leafletMaxLen: number;
  /** Natural droop curvature of each long narrow palm leaflet. */
  leafletArch: number;
}

/**
 * 7 edge-clamped palm fronds framing mobile & desktop screens cleanly:
 * top-right (2 layered), top-left, mid-left, mid-right, bottom-right, bottom-left.
 */
export const PALM_FROND_SPECS: readonly PalmFrondSpec[] = [
  {
    id: "top-right-main",
    rootXRatio: 1,
    rootYRatio: 0.02,
    rootOffsetX: 22,
    rootOffsetY: -10,
    baseAngle: Math.PI - 0.34,
    naturalCurve: -0.34,
    lengthScale: 0.84,
    minLength: 270,
    maxLength: 420,
    baseWidth: 5.8,
    windDir: 1,
    flexibility: 1.05,
    stemFreq: 3.4,
    phase: 0.2,
    opacity: 0.29,
    leafletPairs: 22,
    leafletMaxLen: 72,
    leafletArch: -0.32
  },
  {
    id: "top-right-secondary",
    rootXRatio: 1,
    rootYRatio: 0.17,
    rootOffsetX: 24,
    rootOffsetY: 0,
    baseAngle: Math.PI - 0.1,
    naturalCurve: -0.26,
    lengthScale: 0.66,
    minLength: 215,
    maxLength: 330,
    baseWidth: 4.8,
    windDir: 1,
    flexibility: 1.24,
    stemFreq: 3.9,
    phase: 1.1,
    opacity: 0.2,
    leafletPairs: 18,
    leafletMaxLen: 60,
    leafletArch: -0.28
  },
  {
    id: "top-left",
    rootXRatio: 0,
    rootYRatio: 0.04,
    rootOffsetX: -22,
    rootOffsetY: -6,
    baseAngle: 0.34,
    naturalCurve: 0.32,
    lengthScale: 0.68,
    minLength: 220,
    maxLength: 340,
    baseWidth: 4.9,
    windDir: -1,
    flexibility: 1.16,
    stemFreq: 3.8,
    phase: 2.0,
    opacity: 0.25,
    leafletPairs: 19,
    leafletMaxLen: 62,
    leafletArch: 0.3
  },
  {
    id: "mid-left",
    rootXRatio: 0,
    rootYRatio: 0.39,
    rootOffsetX: -22,
    rootOffsetY: 0,
    baseAngle: -0.16,
    naturalCurve: 0.36,
    lengthScale: 0.68,
    minLength: 220,
    maxLength: 345,
    baseWidth: 4.8,
    windDir: -1,
    flexibility: 1.22,
    stemFreq: 3.6,
    phase: 3.1,
    opacity: 0.24,
    leafletPairs: 19,
    leafletMaxLen: 64,
    leafletArch: 0.3
  },
  {
    id: "mid-right",
    rootXRatio: 1,
    rootYRatio: 0.5,
    rootOffsetX: 22,
    rootOffsetY: 0,
    baseAngle: Math.PI + 0.16,
    naturalCurve: -0.36,
    lengthScale: 0.74,
    minLength: 240,
    maxLength: 375,
    baseWidth: 5.2,
    windDir: 1,
    flexibility: 1.18,
    stemFreq: 3.3,
    phase: 4.0,
    opacity: 0.28,
    leafletPairs: 21,
    leafletMaxLen: 68,
    leafletArch: -0.32
  },
  {
    id: "bottom-right",
    rootXRatio: 1,
    rootYRatio: 0.87,
    rootOffsetX: 22,
    rootOffsetY: 8,
    baseAngle: Math.PI + 0.42,
    naturalCurve: -0.3,
    lengthScale: 0.7,
    minLength: 225,
    maxLength: 350,
    baseWidth: 5.0,
    windDir: 1,
    flexibility: 1.2,
    stemFreq: 3.7,
    phase: 4.9,
    opacity: 0.23,
    leafletPairs: 19,
    leafletMaxLen: 64,
    leafletArch: -0.3
  },
  {
    id: "bottom-left",
    rootXRatio: 0,
    rootYRatio: 0.95,
    rootOffsetX: -22,
    rootOffsetY: 10,
    baseAngle: -0.44,
    naturalCurve: 0.34,
    lengthScale: 0.82,
    minLength: 265,
    maxLength: 410,
    baseWidth: 5.6,
    windDir: -1,
    flexibility: 1.08,
    stemFreq: 3.1,
    phase: 5.7,
    opacity: 0.29,
    leafletPairs: 22,
    leafletMaxLen: 72,
    leafletArch: 0.32
  }
];
