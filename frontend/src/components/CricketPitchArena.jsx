import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap } from 'lucide-react';
import CricketLottie from './CricketLottie';

/**
 * Animated cricket pitch arena showing batter vs bowler duel, colorful delivery outcomes,
 * bat swing animation for runs, and shattering stumps Lottie for wickets.
 */
export default function CricketPitchArena({
  batterName = 'Batter',
  bowlerName = 'Bowler',
  latestDelivery,
  isMultiplayer = false,
  opponentLocked = false,
  submitting = false,
  deliveryKey,
}) {
  const isWicket = Boolean(latestDelivery?.isWicket);
  const runs = latestDelivery?.runsScored || 0;

  const outcomeStyle = isWicket
    ? 'from-red-600/35 via-rose-600/30 to-orange-600/30 border-red-400/70 text-red-200'
    : runs === 10
      ? 'from-violet-600/35 via-fuchsia-600/30 to-orange-500/30 border-fuchsia-400/70 text-fuchsia-100'
      : runs >= 6
        ? 'from-orange-500/35 via-amber-500/30 to-[#00CFEA]/20 border-orange-400/70 text-amber-100'
        : runs === 4
          ? 'from-cyan-500/35 via-blue-500/30 to-[#00CFEA]/25 border-cyan-400/70 text-cyan-100'
          : 'from-[#00CFEA]/25 via-[#00AFC8]/20 to-[#FF7A1A]/18 border-[#00CFEA]/60 text-white';

  return (
    <div className="glass-panel-glow rounded-3xl p-4 sm:p-6 relative overflow-hidden">
      {/* Pitch Turf Background Strip */}
      <div
        className="absolute inset-x-4 sm:inset-x-10 top-1/2 -translate-y-1/2 h-14 rounded-full bg-gradient-to-r from-[#00CFEA]/15 via-[#FF7A1A]/18 to-[#00CFEA]/15 border border-[#00CFEA]/25 pointer-events-none"
        aria-hidden="true"
      />
      <div className="relative z-10 flex flex-col gap-4">
        {/* Duel Row: Batter - Pitch - Bowler */}
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          {/* Batter Avatar */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-gradient-to-br from-[#FF7A1A]/25 to-[#00CFEA]/20 border border-[#00CFEA]/50 flex items-center justify-center text-xl shadow-lg shrink-0">
              🏏
            </div>
            <div className="min-w-0 text-left">
              <div className="text-[10px] font-bold uppercase tracking-widest text-[#00CFEA]">Batting</div>
              <div className="text-xs sm:text-sm font-bold text-white truncate max-w-[100px] sm:max-w-[160px]">{batterName}</div>
            </div>
          </div>

          {/* Center Delivery Visual */}
          <div className="flex-1 flex flex-col items-center justify-center min-w-[90px]">
            <AnimatePresence mode="wait">
              {submitting ? (
                <motion.div
                  key="bowling"
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.7 }}
                  className="flex flex-col items-center"
                >
                  <CricketLottie name="ball" className="w-12 h-12" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#00CFEA]">Delivering...</span>
                </motion.div>
              ) : latestDelivery ? (
                <motion.div
                  key={`del-${deliveryKey || latestDelivery.deliveryNumber}`}
                  initial={{ opacity: 0, scale: 0.72, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                  className="flex items-center gap-2 sm:gap-5"
                >
                  <div className="text-center">
                    <div className="text-[9px] uppercase tracking-wider text-cyan-300 font-bold">Bat</div>
                    <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-cyan-500/35 to-blue-600/25 border border-cyan-400/60 flex items-center justify-center font-scoreboard text-2xl sm:text-3xl font-bold text-white shadow-lg">
                      {latestDelivery.batterNumber}
                    </div>
                  </div>
                  <div className="flex flex-col items-center">
                    <CricketLottie name={isWicket ? 'stumps' : 'bat'} loop={false} className="w-11 h-11 sm:w-14 sm:h-14" />
                    <span className="font-scoreboard text-[10px] font-bold text-slate-400 -mt-1">VS</span>
                  </div>
                  <div className="text-center">
                    <div className="text-[9px] uppercase tracking-wider text-orange-300 font-bold">Bowl</div>
                    <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-orange-500/35 to-amber-500/25 border border-orange-400/60 flex items-center justify-center font-scoreboard text-2xl sm:text-3xl font-bold text-white shadow-lg">
                      {latestDelivery.opponentNumber}
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="ready"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center"
                >
                  <CricketLottie name="ball" className="w-12 h-12" />
                  <span className="text-[11px] font-bold text-[#00CFEA]">Ready on the pitch</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Bowler Avatar */}
          <div className="flex items-center gap-2.5 min-w-0 flex-row-reverse text-right">
            <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-gradient-to-br from-orange-500/30 to-rose-500/20 border border-orange-400/50 flex items-center justify-center text-xl shadow-lg shrink-0">
              ⚾
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-widest text-orange-400">Bowling</div>
              <div className="text-xs sm:text-sm font-bold text-white truncate max-w-[100px] sm:max-w-[160px]">{bowlerName}</div>
            </div>
          </div>
        </div>

        {/* Outcome Strip */}
        <div className="text-center">
          {latestDelivery ? (
            <motion.div
              key={`badge-${deliveryKey || latestDelivery.deliveryNumber}`}
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className={`inline-flex flex-col items-center px-5 py-2.5 rounded-2xl bg-gradient-to-r border ${outcomeStyle}`}
            >
              <div className="flex items-center gap-2 font-display font-bold text-lg sm:text-2xl tracking-wide">
                <Zap className="w-4 h-4 shrink-0" />
                <span>
                  {isWicket
                    ? 'WICKET! TIMBER!'
                    : runs === 10
                      ? 'BLASTER +10 RUNS!'
                      : runs >= 6
                        ? `HUGE +${runs} RUNS!`
                        : runs === 4
                          ? 'FOUR! +4 RUNS!'
                          : `+${runs} ${runs === 1 ? 'RUN' : 'RUNS'}`}
                </span>
              </div>
              <span className="text-[11px] opacity-90 font-medium mt-0.5">{latestDelivery.commentary}</span>
            </motion.div>
          ) : (
            <p className="text-xs text-slate-300">
              Pick a number from <strong className="text-[#00CFEA]">1 to 10</strong> below. Matching numbers dismiss the batter!
            </p>
          )}

          {isMultiplayer && (
            <div className="mt-3 flex justify-center">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold glass-panel border border-[#00CFEA]/30">
                <span className={`w-2 h-2 rounded-full ${opponentLocked ? 'bg-[#00CFEA] animate-pulse' : 'bg-amber-400'}`} />
                <span>{opponentLocked ? 'Opponent locked in! Reveals once both pick.' : 'Opponent is choosing...'}</span>
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
