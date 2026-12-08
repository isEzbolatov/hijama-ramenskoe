"use client";

import { useEffect, useRef, useState } from "react";
import {
  STEAM_REVEAL_DURATION_MS,
  computeMistVeilOpacity,
  computeSteamProgress,
  createSteamPlumes,
  drawSteamFrame
} from "./steam-reveal-engine";

/**
 * Brief (~1.35s) volumetric bathhouse / cedar-phytobarrel steam entrance:
 * warm herbal mist billows upward, curls, and parts from the center to reveal
 * the live page underneath. Completely non-blocking (`pointer-events-none`),
 * auto-unmounts on finish, and skipped under `prefers-reduced-motion: reduce`.
 */
export function SteamOpeningReveal() {
  const [mounted, setMounted] = useState(true);
  const mistRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const markDone = () => {
      document.documentElement.dataset.steamDone = "true";
      setMounted(false);
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      markDone();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) {
      markDone();
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      markDone();
      return;
    }

    const plumes = createSteamPlumes();
    let width = Math.max(1, window.innerWidth);
    let height = Math.max(1, window.innerHeight);

    function syncSize(): void {
      if (!canvas || !ctx) return;
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      // Half-resolution backing buffer keeps volumetric steam silky 60-120fps on mobile.
      const scale = 0.45;
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    }

    syncSize();
    const startMs = performance.now();
    let rafId: number | null = null;
    let active = true;

    function tick(now: number): void {
      rafId = null;
      if (!active || !ctx) return;

      const progress = computeSteamProgress(now - startMs, STEAM_REVEAL_DURATION_MS);
      drawSteamFrame(ctx, width, height, plumes, progress);

      if (mistRef.current) {
        mistRef.current.style.opacity = String(computeMistVeilOpacity(progress));
      }

      if (progress >= 1) {
        active = false;
        markDone();
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    }

    drawSteamFrame(ctx, width, height, plumes, 0);
    rafId = window.requestAnimationFrame(tick);

    const safetyTimer = window.setTimeout(() => {
      active = false;
      markDone();
    }, STEAM_REVEAL_DURATION_MS + 350);

    window.addEventListener("resize", syncSize, { passive: true });

    return () => {
      active = false;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.clearTimeout(safetyTimer);
      window.removeEventListener("resize", syncSize);
    };
  }, []);

  if (!mounted) return null;

  return (
    <div
      aria-hidden="true"
      className="steam-reveal-layer pointer-events-none fixed inset-0 z-[70] overflow-hidden select-none"
    >
      {/* Solid warm bathhouse mist base that fully clears before content cascades */}
      <div
        ref={mistRef}
        className="absolute inset-0 bg-[#F4F5EE]/94 backdrop-blur-[10px] will-change-[opacity]"
        style={{ opacity: 0.98 }}
      />

      {/* Volumetric billowing steam clouds rising & dispersing */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full blur-[10px] will-change-transform"
      />
    </div>
  );
}
