export interface SteamPlume {
  /** Normalized initial position across viewport (0..1). */
  xRatio: number;
  yRatio: number;
  /** Plume radii relative to min(width, height). */
  rxRatio: number;
  ryRatio: number;
  /** Upward thermal buoyancy travel across animation duration (fraction of height). */
  riseRatio: number;
  /** Outward curl drift away from center as steam disperses. */
  driftXRatio: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  rot: number;
  rotSpeed: number;
  /** Light sunlit crest vs deeper warm herbal vapor underside for volumetric 3D depth. */
  tone: "crest" | "vapor";
  peakAlpha: number;
  /** Center plumes thin slightly earlier (0..1) so the site emerges out of the heart of the steam. */
  disperseBias: number;
}

export const STEAM_REVEAL_DURATION_MS = 1050;

function seeded(index: number, salt: number): number {
  const x = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Deterministic set of 58 overlapping volumetric plumes:
 * 20 warm sage-linen vapor undersides + 38 bright sunlit steam crests
 * creating realistic curling bathhouse / phytobarrel steam depth.
 */
export function createSteamPlumes(count = 58): SteamPlume[] {
  const plumes: SteamPlume[] = [];
  for (let i = 0; i < count; i++) {
    const isVapor = i < 20;
    const xRatio = -0.08 + seeded(i, 1) * 1.16;
    // Slightly denser toward mid & bottom so steam visibly billows upward from below
    const yRatio = 0.06 + Math.pow(seeded(i, 2), 0.78) * 1.06;
    const distFromCenter = Math.hypot(xRatio - 0.5, yRatio - 0.48);
    const outwardSign = xRatio >= 0.5 ? 1 : -1;

    plumes.push({
      xRatio,
      yRatio,
      rxRatio: isVapor ? 0.34 + seeded(i, 3) * 0.24 : 0.24 + seeded(i, 3) * 0.22,
      ryRatio: isVapor ? 0.22 + seeded(i, 4) * 0.16 : 0.17 + seeded(i, 4) * 0.14,
      riseRatio: 0.26 + seeded(i, 5) * 0.34,
      driftXRatio: outwardSign * (0.06 + seeded(i, 6) * 0.16),
      swayAmp: 0.025 + seeded(i, 7) * 0.04,
      swayFreq: 2.2 + seeded(i, 8) * 2.4,
      phase: seeded(i, 9) * Math.PI * 2,
      rot: (seeded(i, 10) - 0.5) * 1.2,
      rotSpeed: (seeded(i, 11) - 0.5) * 0.75,
      tone: isVapor ? "vapor" : "crest",
      peakAlpha: isVapor ? 0.46 + seeded(i, 12) * 0.18 : 0.72 + seeded(i, 12) * 0.22,
      disperseBias: Math.min(1, distFromCenter * 1.15)
    });
  }
  return plumes;
}

export function computeSteamProgress(elapsedMs: number, durationMs = STEAM_REVEAL_DURATION_MS): number {
  if (durationMs <= 0) return 1;
  return Math.max(0, Math.min(1, elapsedMs / durationMs));
}

/**
 * Opacity of the soft frosted mist base beneath the rising plumes:
 * solid warm bathhouse fog initially so nothing peeks prematurely,
 * then swiftly clears between 24% and 78% before the page cascade begins.
 */
export function computeMistVeilOpacity(progress: number): number {
  const p = Math.max(0, Math.min(1, progress));
  if (p <= 0.18) return 0.98;
  if (p >= 0.68) return 0;
  const t = (p - 0.18) / 0.5;
  return 0.98 * Math.pow(1 - t, 1.7);
}

export function drawSteamFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  plumes: readonly SteamPlume[],
  progress: number
): void {
  ctx.clearRect(0, 0, width, height);
  if (progress >= 1) return;

  const minDim = Math.min(width, height);
  const easedRise = 1 - Math.pow(1 - progress, 1.55);

  for (let i = 0; i < plumes.length; i++) {
    const p = plumes[i];
    // Center plumes disperse cleanly first; outer wisps finish clearing before progress = 0.96
    const clearStart = 0.24 + p.disperseBias * 0.2;
    const clearEnd = Math.min(0.96, clearStart + 0.5);
    let alphaFactor = 1;
    if (progress > clearStart) {
      const local = Math.min(1, (progress - clearStart) / Math.max(0.01, clearEnd - clearStart));
      alphaFactor = Math.pow(1 - local, 1.75);
    }
    if (alphaFactor <= 0.008) continue;

    const curlX = Math.sin(progress * Math.PI * p.swayFreq + p.phase) * p.swayAmp * width;
    const cx = (p.xRatio + p.driftXRatio * Math.pow(progress, 1.35)) * width + curlX;
    const cy = (p.yRatio - p.riseRatio * easedRise) * height;

    // Plumes gently expand & thin as warm steam rises and dissipates
    const expand = 1 + easedRise * 0.42;
    const rx = p.rxRatio * minDim * expand;
    const ry = p.ryRatio * minDim * expand;
    const alpha = p.peakAlpha * alphaFactor;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(p.rot + p.rotSpeed * progress);
    ctx.scale(1, ry / Math.max(1, rx));

    const grad = ctx.createRadialGradient(0, 0, rx * 0.06, 0, 0, rx);
    if (p.tone === "vapor") {
      // Warm herbal cedar-sage shadow tone gives volumetric depth to the rising steam
      grad.addColorStop(0, `rgba(205, 214, 189, ${alpha})`);
      grad.addColorStop(0.55, `rgba(224, 230, 212, ${alpha * 0.56})`);
      grad.addColorStop(1, "rgba(244, 245, 238, 0)");
    } else {
      // Bright sunlit bathhouse steam crests
      grad.addColorStop(0, `rgba(255, 255, 251, ${alpha})`);
      grad.addColorStop(0.5, `rgba(247, 248, 241, ${alpha * 0.62})`);
      grad.addColorStop(1, "rgba(244, 245, 238, 0)");
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
