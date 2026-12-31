import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { sound } from '../utils/sound';
import CricketLottie from './CricketLottie';
import { X, Crown, Flame, Trophy } from 'lucide-react';

const TIER_META = {
  DOUBLE_CENTURY: { title: 'DOUBLE CENTURY!', subtitle: '200+ RUNS · ALL-TIME ARENA LEGEND!', duration: 3600, full: true, lottie: 'trophy', badge: 'LEGENDARY 200' },
  DADDY_HUNDRED: { title: '150! DADDY INNINGS!', subtitle: 'PURE BATTING MASTERCLASS!', duration: 3200, full: true, lottie: 'trophy', badge: 'COLOSSAL 150' },
  CENTURY: { title: 'CENTURY!', subtitle: 'A MAGNIFICENT HUNDRED · ABSOLUTE DOMINANCE!', duration: 3400, full: true, lottie: 'trophy', badge: 'TON UP · 100' },
  SEVENTY_FIVE: { title: 'FANTASTIC 75!', subtitle: 'RELENTLESS SCORING AT THE CREASE!', duration: 2500, full: false, lottie: 'bat', badge: 'SUPER 75' },
  HALF_CENTURY: { title: 'HALF CENTURY!', subtitle: 'WHAT A FANTASTIC INNINGS · KEEP GOING!', duration: 2900, full: true, lottie: 'bat', badge: 'FIFTY UP · 50' },
  QUARTER_CENTURY: { title: 'QUICKFIRE 25!', subtitle: 'GREAT MOMENTUM BUILDING!', duration: 2200, full: false, lottie: 'bat', badge: 'BLITZ 25' },
};

/**
 * Custom Animated SVG Stadium Milestone Crest (Crossed Cricket Bats, Laurels & Floodlight Rays)
 */
function MilestoneCrestSvg({ runs = 50 }) {
  const isHundredPlus = runs >= 100;
  return (
    <div className="relative w-44 h-36 mx-auto flex items-center justify-center select-none">
      {/* Rotating Stadium Floodlight Rays */}
      <motion.svg
        viewBox="0 0 200 200"
        className="absolute inset-0 w-full h-full opacity-45 pointer-events-none"
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 16, ease: 'linear' }}
        aria-hidden="true"
      >
        {Array.from({ length: 12 }).map((_, i) => (
          <line
            key={i}
            x1="100"
            y1="100"
            x2="100"
            y2="12"
            stroke={i % 2 === 0 ? '#FF7A1A' : '#00CFEA'}
            strokeWidth={isHundredPlus ? '4' : '2.5'}
            strokeLinecap="round"
            transform={`rotate(${i * 30} 100 100)`}
            opacity="0.55"
          />
        ))}
        <circle cx="100" cy="100" r="74" stroke="#FF7A1A" strokeWidth="1.8" strokeDasharray="6 5" fill="none" />
      </motion.svg>

      {/* Crossed Cricket Bats & Laurel Shield SVG */}
      <svg viewBox="0 0 180 140" className="relative z-10 w-44 h-36 overflow-visible" aria-hidden="true">
        {/* Left Bat */}
        <motion.g
          initial={{ rotate: -35, opacity: 0 }}
          animate={{ rotate: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 16 }}
          style={{ transformOrigin: '90px 80px' }}
        >
          <rect x="44" y="18" width="11" height="68" rx="4" transform="rotate(-32 50 52)" fill="#FF9D42" stroke="#FFFFFF" strokeWidth="1.5" />
          <rect x="26" y="2" width="5" height="22" rx="2" transform="rotate(-32 30 12)" fill="#00CFEA" />
        </motion.g>

        {/* Right Bat */}
        <motion.g
          initial={{ rotate: 35, opacity: 0 }}
          animate={{ rotate: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 16 }}
          style={{ transformOrigin: '90px 80px' }}
        >
          <rect x="125" y="18" width="11" height="68" rx="4" transform="rotate(32 130 52)" fill="#FF7A1A" stroke="#FFFFFF" strokeWidth="1.5" />
          <rect x="149" y="2" width="5" height="22" rx="2" transform="rotate(32 150 12)" fill="#00CFEA" />
        </motion.g>

        {/* Stadium Shield Backing */}
        <path
          d="M90 22 L140 40 V78 C140 104 116 122 90 130 C64 122 40 104 40 78 V40 L90 22 Z"
          fill="#101820"
          fillOpacity="0.92"
          stroke={isHundredPlus ? '#FF7A1A' : '#00CFEA'}
          strokeWidth="3"
        />

        {/* Crown Star Pips */}
        <circle cx="68" cy="38" r="3" fill="#00CFEA" />
        <circle cx="90" cy="33" r="4" fill="#FF7A1A" />
        <circle cx="112" cy="38" r="3" fill="#00CFEA" />
      </svg>

      {/* Center Animated 3D Milestone Numeral */}
      <motion.div
        initial={{ scale: 0.35, opacity: 0 }}
        animate={{ scale: [0.4, 1.18, 1], opacity: 1 }}
        transition={{ duration: 0.48, ease: 'easeOut' }}
        className="absolute inset-0 z-20 flex flex-col items-center justify-center pt-2"
      >
        <span className={`font-scoreboard font-black italic leading-none tracking-tight ${
          runs >= 100 ? 'text-5xl sm:text-6xl number-digit-mega' : 'text-5xl sm:text-6xl number-digit-orange'
        }`}>
          {runs}
        </span>
        <span className="text-[9px] font-extrabold uppercase tracking-widest text-[#00CFEA] mt-0.5">
          NOT OUT
        </span>
      </motion.div>
    </div>
  );
}

export default function MilestoneCelebration({ milestone, matchId }) {
  const seenRef = useRef(new Set());
  const [active, setActive] = useState(null);

  useEffect(() => {
    if (!milestone) return;
    const key = `${matchId || 'm'}-${milestone.inningsNumber}-${milestone.matchPlayerId || milestone.playerName}-${milestone.milestoneRuns}`;
    if (seenRef.current.has(key)) return;
    seenRef.current.add(key);

    const meta = TIER_META[milestone.tier] || TIER_META.HALF_CENTURY;
    setActive({ ...milestone, ...meta });

    sound.playMilestone(milestone.milestoneRuns);
    try {
      const reduced = document.documentElement.classList.contains('reduce-motion');
      if (!reduced && milestone.milestoneRuns >= 50) {
        confetti({
          particleCount: milestone.milestoneRuns >= 100 ? 110 : 75,
          spread: milestone.milestoneRuns >= 100 ? 95 : 70,
          colors: ['#FF7A1A', '#00CFEA', '#FFFFFF', '#FF9D42'],
          origin: { y: 0.55 },
        });
        if (milestone.milestoneRuns >= 100) {
          setTimeout(() => {
            try {
              confetti({ particleCount: 70, angle: 60, spread: 60, origin: { x: 0.1, y: 0.6 }, colors: ['#FF7A1A', '#00CFEA', '#FFFFFF'] });
              confetti({ particleCount: 70, angle: 120, spread: 60, origin: { x: 0.9, y: 0.6 }, colors: ['#FF7A1A', '#00CFEA', '#FFFFFF'] });
            } catch (_) {}
          }, 240);
        }
      }
    } catch (_) {}
  }, [milestone, matchId]);

  useEffect(() => {
    if (!active) return undefined;
    const timer = setTimeout(() => setActive(null), active.duration || 2800);
    const onKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') setActive(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [active]);

  const strikeRate = active?.ballsAtMilestone > 0
    ? (((active.scoreAtMilestone || active.milestoneRuns) / active.ballsAtMilestone) * 100).toFixed(1)
    : null;

  return (
    <AnimatePresence>
      {active && (
        active.full ? (
          <motion.div
            key={`ms-${active.milestoneRuns}-${active.inningsNumber}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActive(null)}
            role="dialog"
            aria-label={`${active.title} ${active.milestoneRuns} runs`}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#101820]/78 backdrop-blur-md cursor-pointer"
          >
            <motion.div
              initial={{ scale: 0.7, y: 24 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.85, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 310, damping: 21 }}
              className="relative max-w-md w-full glass-panel-glow rounded-3xl p-7 text-center border-2 border-[#FF7A1A]/80 shadow-[0_0_52px_-8px_rgba(255,122,26,0.6)] overflow-hidden"
            >
              <div className="absolute -top-12 -left-12 w-44 h-44 rounded-full bg-[#FF7A1A]/28 blur-3xl pointer-events-none" />
              <div className="absolute -bottom-12 -right-12 w-44 h-44 rounded-full bg-[#00CFEA]/28 blur-3xl pointer-events-none" />

              <button
                type="button"
                onClick={() => setActive(null)}
                aria-label="Close celebration"
                className="absolute top-3 right-3 p-1.5 rounded-full text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="relative z-10 flex flex-col items-center space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF7A1A]/20 border border-[#FF7A1A]/55 text-[11px] font-extrabold uppercase tracking-widest text-[#FF9D42]">
                  {active.milestoneRuns >= 150 ? <Crown className="w-3.5 h-3.5" /> : active.milestoneRuns >= 100 ? <Trophy className="w-3.5 h-3.5" /> : <Flame className="w-3.5 h-3.5" />}
                  <span>{active.playerName}{active.isComputer ? ' (AI)' : ''} · {active.badge}</span>
                </div>

                <h2 className="font-display font-black text-3xl sm:text-4xl tracking-tight text-white">
                  {active.title}
                </h2>

                {/* Animated Crossed-Bats & Floodlight Stadium Crest */}
                <MilestoneCrestSvg runs={active.milestoneRuns} />

                <div className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest text-[#00CFEA]">
                  <CricketLottie name={active.lottie} loop={false} className="w-7 h-7" />
                  <span>
                    {active.milestoneRuns} RUNS IN {active.ballsAtMilestone} BALLS
                    {strikeRate ? ` · SR ${strikeRate}` : ''}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-200 max-w-xs">{active.subtitle}</p>
                <span className="text-[10px] text-slate-400 pt-1">Tap anywhere or press Esc to continue</span>
              </div>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key={`ms-toast-${active.milestoneRuns}-${active.inningsNumber}`}
            initial={{ opacity: 0, y: -28, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -18 }}
            onClick={() => setActive(null)}
            role="status"
            className="fixed top-16 left-1/2 -translate-x-1/2 z-50 glass-panel-glow rounded-2xl px-5 py-3 border-2 border-[#00CFEA]/70 flex items-center gap-3.5 cursor-pointer shadow-2xl"
          >
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#FF7A1A]/30 to-[#00CFEA]/25 border border-[#FF7A1A]/60 flex items-center justify-center font-scoreboard text-2xl font-black italic number-digit-orange shrink-0">
              {active.milestoneRuns}
            </div>
            <div>
              <div className="font-display font-extrabold text-sm text-white flex items-center gap-1.5">
                <span>{active.title}</span>
                <CricketLottie name="bat" loop={false} className="w-6 h-6 shrink-0" />
              </div>
              <div className="text-[11px] text-[#00CFEA] font-semibold">
                {active.playerName}{active.isComputer ? ' (AI)' : ''} · {active.ballsAtMilestone} balls
                {strikeRate ? ` · SR ${strikeRate}` : ''}
              </div>
            </div>
          </motion.div>
        )
      )}
    </AnimatePresence>
  );
}
