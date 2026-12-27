import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { sound } from '../utils/sound';
import CricketLottie from './CricketLottie';
import { X, Crown, Flame, Trophy } from 'lucide-react';

const TIER_META = {
  DOUBLE_CENTURY: { title: 'DOUBLE CENTURY!', subtitle: '200+ RUNS · ALL-TIME ARENA LEGEND!', duration: 3400, full: true, lottie: 'trophy', accent: 'from-[#FF7A1A] via-[#FFFFFF] to-[#00CFEA]' },
  DADDY_HUNDRED: { title: '150! DADDY INNINGS!', subtitle: 'PURE BATTING MASTERCLASS!', duration: 3000, full: true, lottie: 'trophy', accent: 'from-[#FF7A1A] via-[#FF9D42] to-[#00CFEA]' },
  CENTURY: { title: 'CENTURY!', subtitle: 'A MAGNIFICENT HUNDRED · ABSOLUTE DOMINANCE!', duration: 3200, full: true, lottie: 'trophy', accent: 'from-[#FF7A1A] via-[#FFFFFF] to-[#00CFEA]' },
  SEVENTY_FIVE: { title: 'FANTASTIC 75!', subtitle: 'RELENTLESS SCORING AT THE CREASE!', duration: 2400, full: false, lottie: 'bat', accent: 'from-[#00CFEA] to-[#FF7A1A]' },
  HALF_CENTURY: { title: 'HALF CENTURY!', subtitle: 'WHAT A FANTASTIC INNINGS · KEEP GOING!', duration: 2700, full: true, lottie: 'bat', accent: 'from-[#FF7A1A] to-[#00CFEA]' },
  QUARTER_CENTURY: { title: 'QUICKFIRE 25!', subtitle: 'GREAT MOMENTUM BUILDING!', duration: 2100, full: false, lottie: 'bat', accent: 'from-[#00CFEA] to-[#00AFC8]' },
};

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
          particleCount: milestone.milestoneRuns >= 100 ? 130 : 75,
          spread: milestone.milestoneRuns >= 100 ? 95 : 65,
          colors: ['#FF7A1A', '#00CFEA', '#FFFFFF', '#FF9D42'],
          origin: { y: 0.52 },
        });
      }
    } catch (_) {}
  }, [milestone, matchId]);

  useEffect(() => {
    if (!active) return undefined;
    const timer = setTimeout(() => setActive(null), active.duration || 2600);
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
        active.full ? (
          <motion.div
            key={`ms-${active.milestoneRuns}-${active.inningsNumber}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActive(null)}
            role="dialog"
            aria-label={`${active.title} ${active.milestoneRuns} runs`}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#101820]/75 backdrop-blur-md cursor-pointer"
          >
            <motion.div
              initial={{ scale: 0.72, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.85, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 22 }}
              className="relative max-w-md w-full glass-panel-glow rounded-3xl p-7 text-center border-2 border-[#FF7A1A]/70 overflow-hidden"
            >
              <div className="absolute -top-12 -left-12 w-40 h-40 rounded-full bg-[#FF7A1A]/25 blur-3xl pointer-events-none" />
              <div className="absolute -bottom-12 -right-12 w-40 h-40 rounded-full bg-[#00CFEA]/25 blur-3xl pointer-events-none" />

              <button
                type="button"
                onClick={() => setActive(null)}
                aria-label="Close celebration"
                className="absolute top-3 right-3 p-1.5 rounded-full text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="relative z-10 flex flex-col items-center space-y-2.5">
                <CricketLottie name={active.lottie} loop={false} className="w-20 h-20" />

                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF7A1A]/20 border border-[#FF7A1A]/50 text-[11px] font-bold uppercase tracking-widest text-[#FF9D42]">
                  {active.milestoneRuns >= 150 ? <Crown className="w-3.5 h-3.5" /> : active.milestoneRuns >= 100 ? <Trophy className="w-3.5 h-3.5" /> : <Flame className="w-3.5 h-3.5" />}
                  <span>{active.playerName}{active.isComputer ? ' (AI)' : ''}</span>
                </div>

                <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-white">
                  {active.title}
                </h2>

                <div className={`font-scoreboard text-6xl sm:text-7xl font-extrabold bg-gradient-to-r ${active.accent} bg-clip-text text-transparent leading-none`}>
                  {active.milestoneRuns}
                </div>
                <div className="text-xs font-bold uppercase tracking-widest text-[#00CFEA]">
                  RUNS IN {active.ballsAtMilestone} BALLS
                </div>
                <p className="text-xs font-semibold text-slate-200 max-w-xs">{active.subtitle}</p>
                <span className="text-[10px] text-slate-400 pt-1">Tap anywhere or press Esc to continue</span>
              </div>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key={`ms-toast-${active.milestoneRuns}-${active.inningsNumber}`}
            initial={{ opacity: 0, y: -24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16 }}
            onClick={() => setActive(null)}
            role="status"
            className="fixed top-16 left-1/2 -translate-x-1/2 z-50 glass-panel-glow rounded-2xl px-5 py-3 border border-[#00CFEA]/60 flex items-center gap-3 cursor-pointer shadow-2xl"
          >
            <CricketLottie name="bat" loop={false} className="w-10 h-10 shrink-0" />
            <div>
              <div className="font-display font-extrabold text-sm text-white">
                {active.title} · <span className="text-[#FF7A1A] font-scoreboard text-lg">{active.milestoneRuns}</span>
              </div>
              <div className="text-[11px] text-[#00CFEA] font-semibold">
                {active.playerName}{active.isComputer ? ' (AI)' : ''} · {active.ballsAtMilestone} balls
              </div>
            </div>
          </motion.div>
        )
      )}
    </AnimatePresence>
  );
}
