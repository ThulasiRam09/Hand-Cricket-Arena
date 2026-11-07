import React from 'react';

/**
 * Animated stadium atmosphere background for the live arena.
 * Pure CSS radial glows + drifting light. pointer-events-none.
 */
export default function StadiumBg() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-none" aria-hidden="true">
      {/* Base night sky */}
      <div className="absolute inset-0 bg-gradient-night" />

      {/* Floodlight beams */}
      <div className="absolute -top-32 left-1/4 w-[46rem] h-[30rem] bg-amber-500/[0.07] rounded-full blur-[130px] animate-floatY" />
      <div className="absolute -top-24 right-1/5 w-[40rem] h-[28rem] bg-orange-500/[0.06] rounded-full blur-[120px] animate-floatY" style={{ animationDelay: '-3.5s' }} />
      <div className="absolute top-1/3 left-1/2 w-[34rem] h-[24rem] bg-cyan-500/[0.05] rounded-full blur-[110px] animate-floatY" style={{ animationDelay: '-1.8s' }} />

      {/* Deep field glows — using blue instead of emerald */}
      <div className="absolute bottom-0 left-0 w-full h-2/3 bg-gradient-to-t from-blue-950/[0.22] via-transparent to-transparent" />
      <div className="absolute -bottom-40 left-1/2 w-[44rem] h-[30rem] bg-blue-600/[0.08] rounded-full blur-[130px] animate-floatY" style={{ animationDelay: '-2.4s' }} />

      {/* Stadium floodlight glow pool */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[90rem] h-40 bg-gradient-to-b from-amber-400/[0.07] to-transparent blur-xl" />

      {/* Perspective pitch glow — blue tint */}
      <div className="absolute left-1/2 top-0 bottom-0 w-28 -translate-x-1/2 bg-gradient-to-b from-blue-900/30 via-indigo-800/15 to-blue-900/30 blur-[2px]" />

      {/* Subtle noise/grid texture via CSS */}
      <div className="absolute inset-0 opacity-[0.35] bg-[linear-gradient(rgba(56,189,248,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(56,189,248,0.03)_1px,transparent_1px)] bg-[size:44px_44px] [background-position:0_0] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_40%,black,transparent)]" />
    </div>
  );
}
