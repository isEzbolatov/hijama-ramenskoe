import { describe, expect, it } from "vitest";
import {
  STEAM_REVEAL_DURATION_MS,
  computeMistVeilOpacity,
  computeSteamProgress,
  createSteamPlumes
} from "@/components/steam-reveal-engine";

describe("steam-reveal-engine (volumetric bathhouse steam dispersal)", () => {
  it("generates layered vapor and sunlit crest plumes with valid normalized bounds", () => {
    const plumes = createSteamPlumes();
    expect(plumes.length).toBeGreaterThanOrEqual(40);
    expect(plumes.some((p) => p.tone === "vapor")).toBe(true);
    expect(plumes.some((p) => p.tone === "crest")).toBe(true);

    for (const p of plumes) {
      expect(p.riseRatio).toBeGreaterThan(0);
      expect(p.peakAlpha).toBeGreaterThan(0);
      expect(p.peakAlpha).toBeLessThanOrEqual(1);
    }
  });

  it("clamps progress to [0, 1] and clears mist veil completely to 0 before completion", () => {
    expect(computeSteamProgress(-50)).toBe(0);
    expect(computeSteamProgress(STEAM_REVEAL_DURATION_MS / 2)).toBeCloseTo(0.5);
    expect(computeSteamProgress(STEAM_REVEAL_DURATION_MS * 2)).toBe(1);

    const startOpacity = computeMistVeilOpacity(0);
    const midOpacity = computeMistVeilOpacity(0.5);
    const endOpacity = computeMistVeilOpacity(1);

    expect(startOpacity).toBeGreaterThan(0.8);
    expect(midOpacity).toBeGreaterThan(0);
    expect(midOpacity).toBeLessThan(startOpacity);
    expect(endOpacity).toBe(0);
  });
});
