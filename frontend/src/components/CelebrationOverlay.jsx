import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { sound } from '../utils/sound';
import { Flame, Trophy, Crown, Sparkles, AlertTriangle, Zap, X } from 'lucide-react';

/**
 * CelebrationOverlay — renders high-end cinema animations for:
 * 1. DUCK OUT (dismissed on 0 runs) 🦆
 * 2. WICKET / CLEAN BOWLED 💥 (stumps flying animation)
 * 3. 50 HALF-CENTURY 👏
 * 4. 100 CENTURY 💯
 * 5. 150 DADDY INNINGS 👑
 * 6. 200+ DOUBLE CENTURY 🌟
 * 7. Boundaries (4, 6, 10)
 *
 * User can tap anywhere on screen, click the X button, or press Escape/Space to close.
 * Auto-dismisses after 3.5 seconds so it never blocks the player's view.
 */
export default function CelebrationOverlay({ delivery, inningsRunsBefore = 0, currentInningsTotal = 0 }) {
  const [activeCelebration, setActiveCelebration] = useState(null);

  useEffect(() => {
    if (!delivery) return;

    const isWicket = delivery.isWicket;
    const runs = delivery.runsScored || 0;
    const runsBefore = inningsRunsBefore;
    const runsAfter = currentInningsTotal;

    // Check Duck Out: Wicket fell and batter was on 0 runs
    if (isWicket && runsBefore === 0) {
      sound.playDuck();
      setActiveCelebration({
        type: 'DUCK',
        title: 'DUCK OUT! 🦆',
        subtitle: 'Dismissed for a Golden Duck! Quack quack!',
        color: 'from-amber-600 via-yellow-500 to-orange-600',
        badge: '0 Runs • Gone First Ball'
      });
      return;
    }

    // Check Regular Wicket: Clean Bowled
    if (isWicket) {
      sound.playWicket();
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          colors: ['#EF4444', '#DC2626', '#F87171', '#F97316'],
          origin: { y: 0.6 }
        });
      } catch (_) {}
      setActiveCelebration({
        type: 'WICKET',
        title: 'CLEAN BOWLED! 💥',
        subtitle: 'Timber rattled! Stumps sent flying!',
        color: 'from-red-600 via-rose-600 to-orange-600',
        badge: 'Timber Down'
      });
      return;
    }

    // Check Milestones (runs crossed 50, 100, 150, 200)
    if (runsBefore < 200 && runsAfter >= 200) {
      sound.playMilestone(200);
      fireConfetti(['#FBBF24', '#38BDF8', '#F97316', '#FFFFFF', '#A855F7']);
      setActiveCelebration({
        type: 'DOUBLE_CENTURY',
        title: 'DOUBLE CENTURY! 🌟',
        subtitle: '200+ Runs! All-Time Arena Legend!',
        color: 'from-amber-400 via-purple-500 to-sky-400',
        badge: '200+ Milestones'
      });
      return;
    }

    if (runsBefore < 150 && runsAfter >= 150) {
      sound.playMilestone(150);
      fireConfetti(['#FBBF24', '#F97316', '#38BDF8', '#FFFFFF']);
      setActiveCelebration({
        type: 'DADDY_HUNDRED',
        title: '150! DADDY INNINGS 👑',
        subtitle: 'Pure batting masterclass! 150 on the board!',
        color: 'from-orange-500 via-amber-400 to-yellow-300',
        badge: '150 Runs Crossed'
      });
      return;
    }

    if (runsBefore < 100 && runsAfter >= 100) {
      sound.playMilestone(100);
      fireConfetti(['#F97316', '#FBBF24', '#38BDF8', '#2563EB', '#FFFFFF']);
      setActiveCelebration({
        type: 'CENTURY',
        title: 'CENTURY! TON UP! 💯',
        subtitle: 'Take a bow! Magnificent 100 in the Arena!',
        color: 'from-sky-400 via-blue-500 to-orange-500',
        badge: '100 Landmark Achieved'
      });
      return;
    }

    if (runsBefore < 50 && runsAfter >= 50) {
      sound.playMilestone(50);
      fireConfetti(['#FBBF24', '#F59E0B', '#38BDF8', '#FFFFFF']);
      setActiveCelebration({
        type: 'FIFTY',
        title: 'HALF CENTURY! 👏',
        subtitle: 'Fifty runs on the board! Bat raised to the turf!',
        color: 'from-amber-400 via-orange-400 to-sky-400',
        badge: '50 Runs Milestone'
      });
      return;
    }

    // Boundary Celebrations
    if (runs === 10) {
      fireConfetti(['#F97316', '#EA580C', '#FBBF24']);
      setActiveCelebration({
        type: 'BLASTER',
        title: 'BLASTER 10! 🚀',
        subtitle: 'Maximum power! 10 runs in a single strike!',
        color: 'from-orange-600 to-amber-500',
        badge: '10-Run Masterblast'
      });
      return;
    }

    if (runs >= 6) {
      fireConfetti(['#38BDF8', '#2563EB', '#F97316']);
      setActiveCelebration({
        type: 'SIX',
        title: 'MAXIMUM SIX! 💥',
        subtitle: 'Towering shot clean into the arena stands!',
        color: 'from-blue-600 via-sky-500 to-orange-500',
        badge: 'Maximum'
      });
      return;
    }

    if (runs === 4) {
      setActiveCelebration({
        type: 'FOUR',
        title: 'FOUR! CRACKING BOUNDARY! ⚡',
        subtitle: 'Pierces the field with razor precision!',
        color: 'from-sky-500 to-blue-600',
        badge: 'Boundary'
      });
      return;
    }

    // For singles/dots, clear overlay
    setActiveCelebration(null);
  }, [delivery, inningsRunsBefore, currentInningsTotal]);

  // Auto-dismiss after 3.5s and allow keyboard dismiss (Escape, Space, Enter)
  useEffect(() => {
    if (!activeCelebration) return;

    const timer = setTimeout(() => {
      setActiveCelebration(null);
    }, 3500);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        setActiveCelebration(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeCelebration]);

  const fireConfetti = (colors) => {
    try {
      confetti({
        particleCount: 140,
        spread: 100,
        origin: { y: 0.55 },
        colors: colors || ['#F97316', '#38BDF8', '#FBBF24']
      });
    } catch (_) {}
  };

  const handleDismiss = () => {
    sound.playClick();
    setActiveCelebration(null);
  };

  if (!activeCelebration) return null;

  return (
    <div
      onClick={handleDismiss}
      className="fixed inset-0 z-50 pointer-events-auto cursor-pointer flex items-center justify-center p-4 select-none animate-fade-in"
      role="button"
      tabIndex={0}
      aria-label="Dismiss celebration"
    >
      {/* Darkened atmospheric backdrop - tap anywhere to dismiss */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />

      {/* Main Celebration Card */}
      <div
        onClick={(e) => {
          // Clicking the card itself also dismisses it as requested ("tap on screen anywhere to continue")
          handleDismiss();
        }}
        className="relative z-10 max-w-lg w-full rounded-3xl p-6 sm:p-8 text-center glass-panel-glow border border-blue-400/50 shadow-2xl overflow-hidden animate-pop-bounce cursor-pointer group"
      >
        {/* Glowing background radial */}
        <div className="absolute -top-20 -left-20 w-52 h-52 bg-blue-600/30 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 w-52 h-52 bg-orange-500/30 rounded-full blur-3xl pointer-events-none" />

        {/* Prominent Close (X) button at top-right */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleDismiss();
          }}
          className="absolute top-4 right-4 p-2 rounded-full bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 transition-all hover:scale-110 active:scale-95 z-20"
          title="Close celebration (or tap anywhere)"
        >
          <X className="w-5 h-5 text-slate-200" />
        </button>

        {/* Dynamic Icon / Mascot Animation */}
        <div className="relative mb-4">
          {activeCelebration.type === 'DUCK' && (
            <div className="text-7xl animate-bounce">
              🦆
              <div className="text-2xl mt-1 animate-pulse">🏏❌</div>
            </div>
          )}

          {activeCelebration.type === 'WICKET' && (
            <div className="relative flex items-center justify-center space-x-2 py-2">
              <div className="w-2.5 h-14 bg-amber-400 rounded-sm -rotate-12 animate-fall-left shadow-lg" />
              <div className="w-2.5 h-16 bg-amber-300 rounded-sm -translate-y-2 animate-bounce-short shadow-lg" />
              <div className="w-2.5 h-14 bg-amber-400 rounded-sm rotate-12 animate-fall-right shadow-lg" />
              <div className="absolute top-0 w-8 h-2 bg-red-500 rounded-full animate-spin shadow-red-500 shadow-md" />
            </div>
          )}

          {activeCelebration.type === 'FIFTY' && (
            <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-tr from-amber-500 via-orange-400 to-yellow-300 flex items-center justify-center text-4xl shadow-2xl shadow-orange-950/80 animate-bounce">
              👏
            </div>
          )}

          {activeCelebration.type === 'CENTURY' && (
            <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-tr from-sky-400 via-blue-500 to-orange-500 flex items-center justify-center text-4xl shadow-2xl shadow-blue-950/80 animate-pulse">
              💯
            </div>
          )}

          {activeCelebration.type === 'DADDY_HUNDRED' && (
            <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-tr from-amber-400 via-orange-500 to-yellow-300 flex items-center justify-center text-4xl shadow-2xl shadow-orange-950/80 animate-bounce">
              👑
            </div>
          )}

          {activeCelebration.type === 'DOUBLE_CENTURY' && (
            <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-tr from-purple-500 via-sky-400 to-amber-400 flex items-center justify-center text-4xl shadow-2xl shadow-purple-950/80 animate-spin-slow">
              🌟
            </div>
          )}

          {(activeCelebration.type === 'BLASTER' || activeCelebration.type === 'SIX' || activeCelebration.type === 'FOUR') && (
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-tr from-blue-600 to-orange-500 flex items-center justify-center text-3xl shadow-xl shadow-orange-950/60 animate-bounce">
              🏏
            </div>
          )}
        </div>

        {/* Badge */}
        <div className="inline-flex items-center space-x-1.5 px-3.5 py-1 rounded-full bg-blue-950/90 border border-blue-600/50 text-[11px] font-bold uppercase tracking-widest text-sky-300 mb-2">
          <Sparkles className="w-3.5 h-3.5 text-orange-400" />
          <span>{activeCelebration.badge}</span>
        </div>

        {/* Title */}
        <h2 className={`text-3xl sm:text-4xl font-display uppercase tracking-wider font-bold mb-2 bg-gradient-to-r ${activeCelebration.color} bg-clip-text text-transparent`}>
          {activeCelebration.title}
        </h2>

        {/* Subtitle */}
        <p className="text-sm font-semibold text-slate-200">
          {activeCelebration.subtitle}
        </p>

        {/* Tap anywhere to continue callout */}
        <div className="mt-6 flex flex-col items-center justify-center space-y-1">
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-orange-500/20 to-amber-500/20 border border-orange-500/50 text-orange-300 text-xs font-bold animate-pulse">
            <span>👆 Tap anywhere on screen to continue</span>
          </div>
          <div className="text-[10px] text-slate-400 uppercase tracking-widest pt-1">
            Delivery {delivery.deliveryNumber} • Auto-dismissing in 3s
          </div>
        </div>
      </div>
    </div>
  );
}
