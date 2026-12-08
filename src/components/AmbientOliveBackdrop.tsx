"use client";

import { useEffect, useRef } from "react";
import {
  applyOpeningBreeze,
  createInitialFrondStates,
  isCanopySettled,
  resetFrondStates,
  stepFrondPhysics
} from "./palm-canopy-physics";
import { drawPalmCanopy } from "./palm-canopy-renderer";
import { PALM_FROND_SPECS } from "./palm-canopy-specs";

/**
 * Dynamic ambient background for all public booking and admin screens.
 * Renders 7 edge-clamped palm fronds onto a soft-blurred GPU-composited canvas.
 * Completely still (0% CPU) when the page is not scrolling; reacts dynamically to
 * scroll motion and initial link reveal, then slowly settles back to exact rest.
 */
export function AmbientOliveBackdrop() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const states = createInitialFrondStates(PALM_FROND_SPECS.length);
    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    let width = 0;
    let height = 0;
    let rafId: number | null = null;
    let lastTime = performance.now();
    let prevScrollY = window.scrollY;

    function syncSize(): void {
      if (!container || !canvas || !ctx) return;
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      const scale = Math.min(1, Math.max(0.65, (window.devicePixelRatio || 1) * 0.65));
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      drawPalmCanopy(ctx, width, height, states, reducedQuery.matches ? 0 : performance.now() / 1000);
    }

    function stopLoop(): void {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function tick(now: number): void {
      rafId = null;
      if (!ctx || document.hidden || reducedQuery.matches) return;

      const dt = (now - lastTime) / 1000;
      lastTime = now;
      const curScrollY = window.scrollY;
      const scrollDelta = curScrollY - prevScrollY;
      prevScrollY = curScrollY;
      const timeSec = now / 1000;

      for (let i = 0; i < PALM_FROND_SPECS.length; i++) {
        stepFrondPhysics(states[i], PALM_FROND_SPECS[i], scrollDelta, dt);
      }

      if (scrollDelta === 0 && isCanopySettled(states)) {
        resetFrondStates(states);
        drawPalmCanopy(ctx, width, height, states, 0);
        return;
      }

      drawPalmCanopy(ctx, width, height, states, timeSec);
      rafId = window.requestAnimationFrame(tick);
    }

    function wakeLoop(): void {
      if (reducedQuery.matches || document.hidden || rafId !== null) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    }

    function handleMotionChange(): void {
      if (reducedQuery.matches) {
        stopLoop();
        resetFrondStates(states);
        if (ctx) drawPalmCanopy(ctx, width, height, states, 0);
      } else if (!isCanopySettled(states)) {
        wakeLoop();
      }
    }

    function handleVisibility(): void {
      if (document.hidden) {
        stopLoop();
      } else {
        prevScrollY = window.scrollY;
        if (!isCanopySettled(states)) wakeLoop();
      }
    }

    syncSize();

    // Start smooth velocity-driven breeze immediately on initial link load (no delayed snap).
    if (!reducedQuery.matches && document.documentElement.dataset.steamDone !== "true") {
      applyOpeningBreeze(states, PALM_FROND_SPECS);
      wakeLoop();
    }

    const resizeObserver = new ResizeObserver(syncSize);
    resizeObserver.observe(container);
    window.addEventListener("scroll", wakeLoop, { passive: true });
    reducedQuery.addEventListener("change", handleMotionChange);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      stopLoop();
      resizeObserver.disconnect();
      window.removeEventListener("scroll", wakeLoop);
      reducedQuery.removeEventListener("change", handleMotionChange);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 h-lvh min-h-screen overflow-hidden select-none"
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(205deg, #E5E8D5 0%, #EEF0E4 26%, #F5F5EE 58%, #ECEBE0 100%)"
        }}
      />

      <div className="absolute -right-24 -top-28 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(255,253,242,0.92)_0%,rgba(255,253,242,0)_70%)]" />
      <div className="absolute -bottom-32 -left-24 h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(140,90,60,0.065)_0%,rgba(229,232,213,0)_72%)]" />

      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full blur-[3.2px] will-change-transform"
      />
    </div>
  );
}
