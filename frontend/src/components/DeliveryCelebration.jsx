import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { AlertCircle, Trophy } from 'lucide-react';

/**
 * DeliveryCelebration — dramatic outcome overlay for the ball just bowled.
 * Re-triggers animations by keying from the parent on delivery change.
 */
export default function DeliveryCelebration({ delivery }) {
  const isWicket = delivery?.isWicket;
  const runs = delivery?.runsScored || 0;

  useEffect(() => {
    if (!delivery) return;
    if (isWicket) {
      try {
        confetti({
          particleCount: 160,
          spread: 110,
          startVelocity: 42,
          origin: { y: 0.6 },
          colors: ['#EF4444', '#F97316', '#FBBF24', '#FFFFFF'],
        });
      } catch (_) {}
    } else if (runs >= 6) {
      try {
        confetti({
          particleCount: 220,
          spread: 140,
          startVelocity: 52,
          origin: { y: 0.55 },
          colors: ['#F59E0B', '#F97316', '#FBBF24', '#FDE68A', '#FFFFFF'],
        });
      } catch (_) {}
    } else if (runs >= 4) {
      try {
        confetti({
          particleCount: 90,
          spread: 90,
          startVelocity: 34,
          origin: { y: 0.6 },
          colors: ['#38BDF8', '#FBBF24', '#2563EB', '#FFFFFF'],
        });
      } catch (_) {}
    }
  }, [delivery, isWicket, runs]);

  if (!delivery) return null;

  const outcome = isWicket ? 'WICKET' : runs >= 6 ? 'SIX' : runs === 4 ? 'BOUNDARY' : runs === 10 ? 'BLASTER' : 'SINGLE';

  return (
    <div className="absolute inset-0 overflow-hidden rounded-3xl pointer-events-none" aria-live="polite">
      {/* Flash overlays */}
      {isWicket && <div className="absolute inset-0 bg-red-500/30 animate-flashRed rounded-3xl" />}
      {!isWicket && runs >= 4 && <div className="absolute inset-0 bg-sky-400/25 animate-flashGreen rounded-3xl" />}

      {/* Striking ball animation */}
      <div className="absolute left-1/2 top-1/2">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-200 via-orange-400 to-orange-600 border-2 border-amber-300 shadow-[0_0_40px_rgba(249,115,22,0.8)] animate-ballStrike flex items-center justify-center text-2xl">
          🏏
        </div>
      </div>

      {/* Outcome badge + runs burst */}
      <div className="absolute left-1/2 top-[38%] -translate-x-1/2 flex flex-col items-center gap-2 animate-popIn">
        {isWicket ? (
          <div className="flex items-center space-x-2 px-5 py-2 rounded-2xl bg-red-600/90 border border-red-400 shadow-[0_0_30px_rgba(239,68,68,0.8)]">
            <AlertCircle className="w-5 h-5 text-white" />
            <span className="font-display text-2xl uppercase tracking-wider text-white font-bold">Wicket!</span>
          </div>
        ) : (
          <div className="flex items-center space-x-2 px-5 py-2 rounded-2xl bg-gradient-to-r from-sky-500/90 to-blue-600/90 border border-sky-300 shadow-[0_0_30px_rgba(56,189,248,0.8)]">
            <Trophy className="w-5 h-5 text-white" />
            <span className="font-display text-2xl uppercase tracking-wider text-white font-bold">{outcome}</span>
          </div>
        )}

        {!isWicket && runs > 0 && (
          <div className="font-scoreboard text-6xl font-bold bg-gradient-to-r from-sky-300 via-blue-400 to-orange-300 bg-clip-text text-transparent animate-runPop">
            +{runs}
          </div>
        )}
      </div>
    </div>
  );
}
