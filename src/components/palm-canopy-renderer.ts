import {
  sampleCantileverSpine,
  type FrondPhysicsState,
  type PointAngle
} from "./palm-canopy-physics";
import { PALM_FROND_SPECS } from "./palm-canopy-specs";

function interpSpine(pts: PointAngle[], t: number): PointAngle {
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (pts.length - 1);
  const idx = Math.min(pts.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const a = pts[idx];
  const b = pts[idx + 1];
  return {
    x: a.x + (b.x - a.x) * frac,
    y: a.y + (b.y - a.y) * frac,
    angle: a.angle + (b.angle - a.angle) * frac,
    t: clamped
  };
}

/**
 * Draws a long, narrow, gracefully curving palm leaflet (pinna) whose own tip
 * bends dynamically with wind flutter rather than rotating as a rigid stick.
 */
function drawPalmLeaflet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  baseAngle: number,
  length: number,
  width: number,
  bendCurve: number,
  twist: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(baseAngle);

  // 3D shadow foreshortening as thin palm blade twists slightly in airflow
  const w = width * (1 - 0.28 * Math.abs(Math.sin(twist)));
  const midX = length * 0.52;
  const midY = length * 0.22 * bendCurve;
  const tipX = length * (1 - Math.min(0.18, bendCurve * bendCurve * 0.14));
  const tipY = length * 0.62 * bendCurve;

  // Normal vector along the arched midpoint for clean sword-like tapering blade
  const nx = -midY;
  const ny = midX;
  const nLen = Math.hypot(nx, ny) || 1;
  const ux = (nx / nLen) * w;
  const uy = (ny / nLen) * w;

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(midX * 0.85 + ux * 0.85, midY * 0.85 + uy * 0.85, tipX, tipY);
  ctx.quadraticCurveTo(midX * 0.85 - ux * 0.85, midY * 0.85 - uy * 0.85, 0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawPalmCanopy(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  states: readonly FrondPhysicsState[],
  timeSec: number
): void {
  ctx.clearRect(0, 0, width, height);
  const minDim = Math.min(width, height);
  const scale = Math.max(0.78, Math.min(1.18, minDim / 410));

  for (let i = 0; i < PALM_FROND_SPECS.length; i++) {
    const spec = PALM_FROND_SPECS[i];
    const state = states[i];
    const rootX = spec.rootXRatio * width + spec.rootOffsetX;
    const rootY = spec.rootYRatio * height + spec.rootOffsetY;
    const frondLen = Math.max(spec.minLength, Math.min(spec.maxLength, minDim * spec.lengthScale));

    ctx.fillStyle = `rgba(54, 70, 23, ${spec.opacity})`;
    ctx.strokeStyle = `rgba(54, 70, 23, ${spec.opacity * 0.96})`;

    const spine = sampleCantileverSpine(
      rootX,
      rootY,
      spec.baseAngle,
      spec.naturalCurve,
      frondLen,
      state.bendPos,
      state.tipPos,
      16
    );

    // Draw tapering central palm rachis (stem)
    for (let s = 0; s < spine.length - 1; s++) {
      const a = spine[s];
      const b = spine[s + 1];
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineWidth = Math.max(1.0, spec.baseWidth * (1 - a.t * 0.82));
      ctx.lineCap = "round";
      ctx.stroke();
    }

    // Draw pinnate opposite pairs of long narrow arching palm leaflets
    const pairs = spec.leafletPairs;
    for (let p = 0; p < pairs; p++) {
      const baseFrac = 0.09 + (p / Math.max(1, pairs - 1)) * 0.87;
      // Classic palm envelope: shorter near base, lush long sword blades across middle, fine tapered tip
      const env = Math.sin(Math.pow(baseFrac, 0.78) * Math.PI);
      const bladeLen = spec.leafletMaxLen * scale * (0.34 + 0.76 * env);
      const bladeWid = (4.4 + 2.6 * env) * scale;

      for (const side of [-1, 1] as const) {
        const seed = (i + 1) * 4.3 + p * 0.73 + side * 0.9;
        const frac = Math.min(0.97, Math.max(0.07, baseFrac + side * 0.008));
        const node = interpSpine(spine, frac);

        // Leaflets fan wider near base/mid and sweep tighter forward toward the pointed tip
        const spreadAngle = side * (1.02 - frac * 0.56);
        const tipGain = 0.56 + frac * 1.32;
        // Traveling wave cascades outward ONLY while moving (0 when page is still)
        const ripple =
          Math.sin(timeSec * 7.2 - frac * 5.2 + seed) * (state.energy * 0.36) * tipGain;
        const flutterAngle = state.flutterPos * 0.44 * tipGain + ripple;
        const dynamicBladeArch =
          spec.leafletArch * (0.65 + 0.55 * env) +
          side * 0.14 +
          state.flutterPos * 0.42 * tipGain +
          ripple * 0.95;

        drawPalmLeaflet(
          ctx,
          node.x,
          node.y,
          node.angle + spreadAngle + flutterAngle,
          bladeLen * (0.94 + Math.sin(seed * 3.1) * 0.08),
          bladeWid,
          dynamicBladeArch,
          flutterAngle * 2.5 + seed
        );
      }
    }

    // Slender pointed terminal leaflet at the very tip
    const tip = spine[spine.length - 1];
    const tipWave =
      state.flutterPos * 0.72 + Math.sin(timeSec * 7.8 + i * 1.9) * (state.energy * 0.4);
    drawPalmLeaflet(
      ctx,
      tip.x,
      tip.y,
      tip.angle + tipWave * 0.65,
      spec.leafletMaxLen * scale * 0.48,
      3.8 * scale,
      spec.leafletArch * 0.5 + tipWave * 0.8,
      tipWave * 2.4
    );
  }
}
