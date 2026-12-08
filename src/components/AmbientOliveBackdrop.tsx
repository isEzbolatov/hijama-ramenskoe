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

function softParallax(scroll: number, rate: number, maxShift: number): number {
  const clamped = Math.max(0, scroll);
  return -maxShift * Math.tanh((clamped * rate) / maxShift);
}

function useOliveBranchMotion(
  leadY: MotionValue<number>,
  tailY: MotionValue<number>,
  prefersReduced: boolean | null,
  cfg: { rate: number; maxShift: number; breezeShift: number; swayAmp: number; swayFreq: number; breezeRot: number }
) {
  const y = useTransform<number, number>([leadY, tailY], ([lead, tail]) => {
    if (prefersReduced) return 0;
    const breeze = Math.tanh((lead - tail) / 140);
    return softParallax(lead, cfg.rate, cfg.maxShift) - breeze * cfg.breezeShift;
  });

  const rotate = useTransform<number, number>([leadY, tailY], ([lead, tail]) => {
    if (prefersReduced) return 0;
    const breeze = Math.tanh((lead - tail) / 140);
    return Math.sin(Math.max(0, lead) * cfg.swayFreq) * cfg.swayAmp + breeze * cfg.breezeRot;
  });

  return { y, rotate };
}

/**
 * Dynamic ambient background for all public booking and admin screens.
 * Locked to `h-lvh` so mobile address-bar collapse never jumps branch positions,
 * and driven by dual-spring scroll lag for smooth velocity-spike-free rustling.
 */
export function AmbientOliveBackdrop() {
  const prefersReduced = useReducedMotion();
  const { scrollY } = useScroll();

  const leadY = useSpring(scrollY, { stiffness: 135, damping: 24, mass: 0.4 });
  const tailY = useSpring(scrollY, { stiffness: 48, damping: 14, mass: 0.95 });

  const glowY = useTransform(leadY, (y) => (prefersReduced ? 0 : softParallax(y, 0.08, 84)));

  const topMotion = useOliveBranchMotion(leadY, tailY, prefersReduced, {
    rate: 0.22,
    maxShift: 230,
    breezeShift: 18,
    swayAmp: 3.2,
    swayFreq: 0.0055,
    breezeRot: -4.2
  });

  const midLeftMotion = useOliveBranchMotion(leadY, tailY, prefersReduced, {
    rate: 0.28,
    maxShift: 270,
    breezeShift: 22,
    swayAmp: -3.6,
    swayFreq: 0.006,
    breezeRot: 4.8
  });

  const midRightMotion = useOliveBranchMotion(leadY, tailY, prefersReduced, {
    rate: 0.26,
    maxShift: 260,
    breezeShift: 20,
    swayAmp: 3.1,
    swayFreq: 0.005,
    breezeRot: -4.4
  });

  const bottomMotion = useOliveBranchMotion(leadY, tailY, prefersReduced, {
    rate: 0.24,
    maxShift: 245,
    breezeShift: 20,
    swayAmp: 3.4,
    swayFreq: 0.0045,
    breezeRot: 4.5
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
        style={{ ...topMotion, transformOrigin: "82% 18%" }}
        className="absolute -right-8 -top-9 h-[310px] w-[290px] opacity-90 will-change-transform sm:-right-6 sm:-top-8 sm:h-[380px] sm:w-[356px] lg:h-[440px] lg:w-[412px]"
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

      {/* Upper-mid left drifting twig */}
      <motion.div
        style={{ ...midLeftMotion, transformOrigin: "18% 35%" }}
        className="absolute -left-10 top-[260px] h-[215px] w-[248px] opacity-65 will-change-transform sm:-left-6 sm:top-[300px] sm:h-[260px] sm:w-[300px]"
      >
        <Image
          src="/visuals/olive-shadow-twig.webp"
          alt=""
          fill
          sizes="(max-width: 640px) 248px, 300px"
          className="object-contain object-left"
        />
      </motion.div>

      {/* Lower-mid right mirrored twig */}
      <motion.div
        style={{ ...midRightMotion, transformOrigin: "82% 35%" }}
        className="absolute -right-12 top-[530px] h-[210px] w-[242px] opacity-60 will-change-transform sm:-right-8 sm:top-[580px] sm:h-[250px] sm:w-[288px]"
      >
        <div className="relative h-full w-full -scale-x-100 rotate-[12deg]">
          <Image
            src="/visuals/olive-shadow-twig.webp"
            alt=""
            fill
            sizes="(max-width: 640px) 242px, 288px"
            className="object-contain object-left"
          />
        </div>
      </motion.div>

      {/* Bottom-left sunlit olive canopy */}
      <motion.div
        style={{ ...bottomMotion, transformOrigin: "18% 82%" }}
        className="absolute -bottom-12 -left-8 h-[300px] w-[278px] opacity-90 will-change-transform sm:-left-6 sm:h-[365px] sm:w-[338px] lg:h-[420px] lg:w-[390px]"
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
