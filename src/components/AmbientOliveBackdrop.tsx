"use client";

import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity
} from "framer-motion";
import Image from "next/image";

/**
 * Dynamic ambient background for all public booking and admin screens.
 * Combines a warm non-monotone sunlit plaster wash with parallax olive-branch
 * shadows that gently drift and breeze-rustle on vertical scroll/swipe.
 */
export function AmbientOliveBackdrop() {
  const prefersReduced = useReducedMotion();
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);

  const smoothScrollY = useSpring(scrollY, {
    stiffness: 165,
    damping: 24,
    mass: 0.35
  });

  const clampedVelocity = useTransform(scrollVelocity, (v) =>
    Math.max(-2400, Math.min(2400, v))
  );

  // Underdamped spring gives a brief, organic rustle-and-settle when swiping.
  const breeze = useSpring(clampedVelocity, {
    stiffness: 85,
    damping: 11,
    mass: 0.85
  });

  const glowY = useTransform(smoothScrollY, (y) => (prefersReduced ? 0 : -Math.min(72, y * 0.06)));

  const topY = useTransform<number, number>([smoothScrollY, breeze], ([y, vel]) =>
    prefersReduced ? 0 : -Math.min(120, y * 0.14) - vel * 0.011
  );
  const topRotate = useTransform<number, number>([smoothScrollY, breeze], ([y, vel]) =>
    prefersReduced ? 0 : Math.sin(y * 0.0045) * 2.1 - vel * 0.0022
  );

  const midY = useTransform<number, number>([smoothScrollY, breeze], ([y, vel]) =>
    prefersReduced ? 0 : -Math.min(180, y * 0.22) - vel * 0.014
  );
  const midRotate = useTransform<number, number>([smoothScrollY, breeze], ([y, vel]) =>
    prefersReduced ? 0 : -Math.sin(y * 0.005) * 2.4 + vel * 0.0025
  );

  const bottomY = useTransform<number, number>([smoothScrollY, breeze], ([y, vel]) =>
    prefersReduced ? 0 : -Math.min(150, y * 0.16) - vel * 0.012
  );
  const bottomRotate = useTransform<number, number>([smoothScrollY, breeze], ([y, vel]) =>
    prefersReduced ? 0 : Math.sin(y * 0.004) * 2.2 + vel * 0.0023
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden select-none"
    >
      {/* Non-monotone warm sunlit plaster + subtle sage/cedar atmospheric gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(205deg, #E5E8D5 0%, #EEF0E4 26%, #F5F5EE 58%, #ECEBE0 100%)"
        }}
      />

      <motion.div
        style={{ y: glowY }}
        className="absolute -right-24 -top-28 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(255,253,242,0.92)_0%,rgba(255,253,242,0)_70%)] will-change-transform"
      />
      <motion.div
        style={{ y: glowY }}
        className="absolute -bottom-32 -left-24 h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(140,90,60,0.065)_0%,rgba(229,232,213,0)_72%)] will-change-transform"
      />

      {/* Top-right dappled olive canopy */}
      <motion.div
        style={{ y: topY, rotate: topRotate, transformOrigin: "88% 12%" }}
        className="absolute -right-5 -top-6 h-[290px] w-[274px] opacity-90 will-change-transform sm:-right-3 sm:-top-5 sm:h-[360px] sm:w-[340px] lg:h-[425px] lg:w-[400px]"
      >
        <Image
          src="/visuals/olive-shadow-top.webp"
          alt=""
          fill
          priority
          sizes="(max-width: 640px) 274px, 400px"
          className="object-contain object-right-top"
        />
      </motion.div>

      {/* Subtle mid-left secondary depth branch visible while scrolling longer pages */}
      <motion.div
        style={{ y: midY, rotate: midRotate, transformOrigin: "8% 35%" }}
        className="absolute -left-14 top-[42%] h-[224px] w-[210px] opacity-45 will-change-transform sm:-left-10 sm:h-[276px] sm:w-[260px]"
      >
        <div className="relative h-full w-full -scale-x-100 rotate-[20deg]">
          <Image
            src="/visuals/olive-shadow-top.webp"
            alt=""
            fill
            sizes="260px"
            className="object-contain object-left-top"
          />
        </div>
      </motion.div>

      {/* Bottom-left sunlit olive branch */}
      <motion.div
        style={{ y: bottomY, rotate: bottomRotate, transformOrigin: "12% 88%" }}
        className="absolute -bottom-12 -left-5 h-[284px] w-[260px] opacity-85 will-change-transform sm:-bottom-10 sm:-left-3 sm:h-[360px] sm:w-[330px] lg:h-[425px] lg:w-[390px]"
      >
        <Image
          src="/visuals/olive-shadow-bottom.webp"
          alt=""
          fill
          sizes="(max-width: 640px) 260px, 390px"
          className="object-contain object-left-bottom"
        />
      </motion.div>
    </div>
  );
}
