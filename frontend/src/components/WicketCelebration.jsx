import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import CricketLottie from './CricketLottie';
import CricketNumberGraphic from './CricketNumberGraphic';
import { X, Zap } from 'lucide-react';

/**
 * Animated Shattering Stumps & Flying Bails SVG for Wicket Celebrations.
 */
function ShatteredStumpsSvg() {
  return (
    <svg viewBox="0 0 180 110" className="w-40 h-24 mx-auto overflow-visible" aria-hidden="true">
      {/* Pitch Crease Glow */}
      <ellipse cx="90" cy="98" rx="64" ry="8" fill="rgba(239, 68, 68, 0.28)" />

      {/* Impact Sparks */}
      <motion.g
        initial={{ scale: 0.2, opacity: 0 }}
        animate={{ scale: [0.3, 1.25, 1], opacity: [0, 1, 0.7] }}
        transition={{ duration: 0.45 }}
      >
        <path d="M90 48 L62 24 M90 48 L122 22 M90 48 L52 54 M90 48 L130 56" stroke="#FF7A1A" strokeWidth="3" strokeLinecap="round" />
        <circle cx="90" cy="50" r="14" fill="rgba(255,122,26,0.32)" />
      </motion.g>

      {/* Left Stump tilting left */}
      <motion.rect
        x="62"
        y="34"
        width="7"
        height="62"
        rx="3"
        fill="#F8FAFC"
        stroke="#FF7A1A"
        strokeWidth="1.5"
        initial={{ rotate: 0, x: 0 }}
        animate={{ rotate: -22, x: -12, y: 2 }}
        transition={{ type: 'spring', stiffness: 260, damping: 14 }}
        style={{ transformOrigin: '65px 96px' }}
      />

      {/* Middle Stump knocked back & flying */}
      <motion.rect
        x="86.5"
        y="32"
        width="7"
        height="62"
        rx="3"
        fill="#FFFFFF"
        stroke="#EF4444"
        strokeWidth="1.8"
        initial={{ rotate: 0, y: 0 }}
        animate={{ rotate: 34, x: 14, y: -12 }}
        transition={{ type: 'spring', stiffness: 280, damping: 13 }}
        style={{ transformOrigin: '90px 70px' }}
      />

      {/* Right Stump tilting right */}
      <motion.rect
        x="111"
        y="34"
        width="7"
        height="62"
        rx="3"
        fill="#F8FAFC"
        stroke="#00CFEA"
        strokeWidth="1.5"
        initial={{ rotate: 0, x: 0 }}
        animate={{ rotate: 16, x: 9 }}
        transition={{ type: 'spring', stiffness: 260, damping: 15 }}
        style={{ transformOrigin: '114px 96px' }}
      />

      {/* Left Bail spinning into air */}
      <motion.rect
        x="64"
        y="26"
        width="22"
        height="5"
        rx="2.5"
        fill="#FF7A1A"
        initial={{ y: 0, x: 0, rotate: 0 }}
        animate={{ y: -24, x: -24, rotate: -145 }}
        transition={{ duration: 0.55, ease: 'easeOut' }}
      />

      {/* Right Bail spinning into air */}
      <motion.rect
        x="94"
        y="26"
        width="22"
        height="5"
        rx="2.5"
        fill="#00CFEA"
        initial={{ y: 0, x: 0, rotate: 0 }}
        animate={{ y: -28, x: 26, rotate: 160 }}
        transition={{ duration: 0.55, ease: 'easeOut' }}
      />

      {/* Red Leather Cricket Ball smashing through middle stump */}
      <motion.g
        initial={{ x: -55, y: 12, scale: 0.7 }}
        animate={{ x: 6, y: -4, scale: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 18 }}
      >
        <circle cx="90" cy="54" r="11" fill="#DC2626" stroke="#FCA5A5" strokeWidth="1.8" />
        <path d="M82 49 C87 54, 93 54, 98 49" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="2 1.5" fill="none" />
      </motion.g>
    </svg>
  );
}

/**
 * Broadcast Wicket Fall Overlay — triggers once per resolved wicket delivery.
 * Auto-dismisses quickly (2.1s) or immediately on tap/Esc so gameplay never stalls.
 */
export default function WicketCelebration({
  delivery,
  matchId,
  inningsNumber = 1,
  batterName = 'Batter',
  bowlerName = 'Bowler',
  scoreText = '',
}) {
  const seenRef = useRef(new Set());
  const [active, setActive] = useState(null);

  useEffect(() => {
    if (!delivery || !delivery.isWicket || !delivery.deliveryNumber) return;
    const key = `${matchId || 'm'}-${inningsNumber}-${delivery.deliveryNumber}`;
    if (seenRef.current.has(key)) return;
    seenRef.current.add(key);

    setActive({
      key,
      number: delivery.batterNumber,
      deliveryNumber: delivery.deliveryNumber,
      commentary: delivery.commentary,
      batterName,
      bowlerName,
      scoreText,
    });
  }, [delivery, matchId, inningsNumber, batterName, bowlerName, scoreText]);

  useEffect(() => {
    if (!active) return undefined;
    const timer = setTimeout(() => setActive(null), 2150);
    const onKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') setActive(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [active]);

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          key={active.key}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setActive(null)}
          role="dialog"
          aria-label="Wicket fallen celebration"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#101820]/75 backdrop-blur-md cursor-pointer"
        >
          <motion.div
            initial={{ scale: 0.68, y: 24 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.88, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 330, damping: 21 }}
            className="relative max-w-md w-full glass-panel-glow rounded-3xl p-6 text-center border-2 border-red-500/80 shadow-[0_0_48px_-8px_rgba(239,68,68,0.65)] overflow-hidden"
          >
            <div className="absolute -top-12 -left-12 w-40 h-40 rounded-full bg-red-500/25 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-12 -right-12 w-40 h-40 rounded-full bg-[#FF7A1A]/25 blur-3xl pointer-events-none" />

            <button
              type="button"
              onClick={() => setActive(null)}
              aria-label="Close wicket overlay"
              className="absolute top-3 right-3 p-1.5 rounded-full text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="relative z-10 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/20 border border-red-400/60 text-[10px] font-extrabold uppercase tracking-widest text-red-200">
                <Zap className="w-3.5 h-3.5 text-[#FF7A1A]" />
                <span>HOWZAT · BALL #{active.deliveryNumber}</span>
              </div>

              <h2 className="font-display font-black text-3xl sm:text-4xl tracking-wider uppercase text-red-400 drop-shadow">
                WICKET! OUT!
              </h2>

              {/* Animated Shattering Stumps SVG */}
              <ShatteredStumpsSvg />

              {/* Batter (Left) vs Bowler (Right) Matched Number Clash */}
              <div className="flex items-center justify-center gap-4 pt-1">
                <div className="flex flex-col items-center">
                  <span className="text-[9px] font-extrabold uppercase tracking-widest text-[#FF7A1A] mb-1">
                    🏏 {active.batterName}
                  </span>
                  <CricketNumberGraphic number={active.number} variant="reveal" tone="wicket" />
                </div>

                <div className="flex flex-col items-center gap-1">
                  <CricketLottie name="stumps" loop={false} className="w-9 h-9" />
                  <span className="px-2 py-0.5 rounded-full bg-red-500/25 border border-red-400/60 text-[9px] font-black uppercase tracking-wider text-red-200">
                    MATCHED!
                  </span>
                </div>

                <div className="flex flex-col items-center">
                  <span className="text-[9px] font-extrabold uppercase tracking-widest text-[#00CFEA] mb-1">
                    ⚾ {active.bowlerName}
                  </span>
                  <CricketNumberGraphic number={active.number} variant="reveal" tone="wicket" />
                </div>
              </div>

              {active.scoreText && (
                <div className="text-xs font-scoreboard font-bold text-[#00CFEA] pt-1">
                  Score: {active.scoreText}
                </div>
              )}
              <p className="text-xs text-slate-200 font-semibold max-w-xs mx-auto">
                {active.commentary || `${active.bowlerName} dismissed ${active.batterName} with matching ${active.number}s!`}
              </p>
              <div className="text-[10px] text-slate-400">Tap anywhere to continue</div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
