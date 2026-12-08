"use client";

import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue
} from "framer-motion";
import Image from "next/image";

interface SwayConfig {
  freq: number;
  scrollRot: number;
  breezeRot: number;
  breezeX: number;
  breezeY: number;
}

function getBreeze(lead: number, tail: number): number {
  return Math.tanh((lead - tail) / 70);
}

function getWave(lead: number, freq: number): number {
  return Math.sin(Math.max(0, lead) * freq);
}

function useInPlaceOliveSway(
  leadY: MotionValue<number>,
  tailY: MotionValue<number>,
  prefersReduced: boolean | null,
  cfg: SwayConfig
) {
  const rotate = useTransform<number, number>([leadY, tailY], ([lead, tail]) => {
    if (prefersReduced) return 0;
    return getWave(lead, cfg.freq) * cfg.scrollRot + getBreeze(lead, tail) * cfg.breezeRot;
  });

  const x = useTransform<number, number>([leadY, tailY], ([lead, tail]) => {
    if (prefersReduced) return 0;
    return getWave(lead, cfg.freq) * (cfg.breezeX * 0.45) + getBreeze(lead, tail) * cfg.breezeX;
  });

  const y = useTransform<number, number>([leadY, tailY], ([lead, tail]) => {
    if (prefersReduced) return 0;
    return getWave(lead, cfg.freq * 0.75) * 4 + getBreeze(lead, tail) * cfg.breezeY;
  });

  const scale = useTransform<number, number>([leadY, tailY], ([lead, tail]) => {
    if (prefersReduced) return 1;
    return 1 + Math.abs(getBreeze(lead, tail)) * 0.032;
  });

  return { rotate, x, y, scale };
}

/**
 * Dynamic ambient background for all public booking and admin screens.
 * Locked to `h-lvh` so mobile URL-bar collapse never jumps anchored branches.
 * Branches remain anchored around frame edges and visibly rustle/sway in place
 * via dual-spring scroll inertia without sliding away with the scrollbar.
 */
export function AmbientOliveBackdrop() {
  const prefersReduced = useReducedMotion();
  const { scrollY } = useScroll();

  const leadY = useSpring(scrollY, { stiffness: 150, damping: 22, mass: 0.35 });
  const tailY = useSpring(scrollY, { stiffness: 52, damping: 8, mass: 0.9 });

  const topRightMotion = useInPlaceOliveSway(leadY, tailY, prefersReduced, {
    freq: 0.011,
    scrollRot: 5.0,
    breezeRot: -6.5,
    breezeX: -9,
    breezeY: -10
  });

  const topLeftMotion = useInPlaceOliveSway(leadY, tailY, prefersReduced, {
    freq: 0.012,
    scrollRot: -4.8,
    breezeRot: 6.2,
    breezeX: 9,
    breezeY: -9
  });

  const midLeftMotion = useInPlaceOliveSway(leadY, tailY, prefersReduced, {
    freq: 0.013,
    scrollRot: 5.4,
    breezeRot: 6.8,
    breezeX: 11,
    breezeY: -11
  });

  const midRightMotion = useInPlaceOliveSway(leadY, tailY, prefersReduced, {
    freq: 0.0115,
    scrollRot: -5.5,
    breezeRot: -6.8,
    breezeX: -11,
    breezeY: -11
  });

  const bottomLeftMotion = useInPlaceOliveSway(leadY, tailY, prefersReduced, {
    freq: 0.01,
    scrollRot: 5.2,
    breezeRot: 6.5,
    breezeX: 10,
    breezeY: -10
  });

  return (
    <div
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

      {/* Top-right dappled olive canopy */}
      <motion.div
        style={{ ...topRightMotion, transformOrigin: "84% 16%" }}
        className="absolute -right-6 -top-8 h-[310px] w-[290px] opacity-95 will-change-transform sm:-right-4 sm:-top-6 sm:h-[380px] sm:w-[356px] lg:h-[440px] lg:w-[412px]"
      >
        <Image
          src="/visuals/olive-shadow-top.webp"
          alt=""
          fill
          priority
          sizes="(max-width: 640px) 290px, 412px"
          className="object-contain object-right-top"
        />
      </motion.div>

      {/* Top-left overhanging olive twig */}
      <motion.div
        style={{ ...topLeftMotion, transformOrigin: "12% 16%" }}
        className="absolute -left-8 -top-3 h-[200px] w-[232px] opacity-90 will-change-transform sm:-left-5 sm:h-[245px] sm:w-[280px] lg:h-[285px] lg:w-[325px]"
      >
        <div className="relative h-full w-full -scale-y-100 rotate-[16deg]">
          <Image
            src="/visuals/olive-shadow-twig.webp"
            alt=""
            fill
            sizes="(max-width: 640px) 232px, 325px"
            className="object-contain object-left-top"
          />
        </div>
      </motion.div>

      {/* Mid-left organic olive branch */}
      <motion.div
        style={{ ...midLeftMotion, transformOrigin: "14% 40%" }}
        className="absolute -left-9 top-[33%] h-[215px] w-[248px] opacity-85 will-change-transform sm:-left-6 sm:h-[260px] sm:w-[300px]"
      >
        <Image
          src="/visuals/olive-shadow-twig.webp"
          alt=""
          fill
          sizes="(max-width: 640px) 248px, 300px"
          className="object-contain object-left"
        />
      </motion.div>

      {/* Mid-right prominent olive branch */}
      <motion.div
        style={{ ...midRightMotion, transformOrigin: "86% 42%" }}
        className="absolute -right-7 top-[44%] h-[235px] w-[268px] opacity-95 will-change-transform sm:-right-4 sm:h-[280px] sm:w-[320px]"
      >
        <div className="relative h-full w-full -scale-x-100 rotate-[8deg]">
          <Image
            src="/visuals/olive-shadow-twig.webp"
            alt=""
            fill
            sizes="(max-width: 640px) 268px, 320px"
            className="object-contain object-left"
          />
        </div>
      </motion.div>

      {/* Bottom-left sunlit olive canopy */}
      <motion.div
        style={{ ...bottomLeftMotion, transformOrigin: "16% 84%" }}
        className="absolute -bottom-10 -left-6 h-[300px] w-[278px] opacity-95 will-change-transform sm:-left-4 sm:h-[365px] sm:w-[338px] lg:h-[420px] lg:w-[390px]"
      >
        <Image
          src="/visuals/olive-shadow-bottom.webp"
          alt=""
          fill
          sizes="(max-width: 640px) 278px, 390px"
          className="object-contain object-left-bottom"
        />
      </motion.div>
    </div>
  );
}
