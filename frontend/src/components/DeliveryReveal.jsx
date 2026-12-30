import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import CricketLottie from './CricketLottie';
import { Lock, X } from 'lucide-react';

/**
 * Compact broadcast Delivery Reveal + mini pitch + clickable Recent Balls strip.
 * Keeps both Batter (Orange) and Bowler (Cyan) numbers unmistakable after resolution,
 * while strictly keeping opponent's pick hidden until both submit in multiplayer.
 */
export default function DeliveryReveal({
  latestDelivery,
  deliveries = [],
  deliveryKey,
  role = 'BATTING',
  isMultiplayer = false,
  moveLocked = false,
  myLockedNumber = null,
  opponentLocked = false,
  submitting = false,
  myName = 'You',
  opponentName = 'Opponent',
}) {
  const [selectedBall, setSelectedBall] = useState(null);

  const isWicket = Boolean(latestDelivery?.isWicket);
  const runs = latestDelivery?.runsScored || 0;
  const recentSix = deliveries.slice(-6);
  const showLockedState = isMultiplayer && moveLocked;
  const myAction = role === 'BATTING' ? 'bat' : 'bowl';
  const oppAction = role === 'BATTING' ? 'bowl' : 'bat';

  const userNumber = latestDelivery
    ? (role === 'BATTING' ? latestDelivery.batterNumber : latestDelivery.opponentNumber)
    : null;
  const oppNumber = latestDelivery
    ? (role === 'BATTING' ? latestDelivery.opponentNumber : latestDelivery.batterNumber)
    : null;

  const outcomeBadge = isWicket
    ? 'bg-red-500/20 border-red-400/70 text-red-200'
    : runs >= 6
      ? 'bg-[#FF7A1A]/25 border-[#FF7A1A]/70 text-[#FF9D42]'
      : 'bg-[#00CFEA]/20 border-[#00CFEA]/60 text-[#00CFEA]';

  return (
    <div className="glass-panel rounded-2xl p-3 sm:p-3.5 space-y-2.5 relative overflow-hidden">
      {/* Compact Header */}
      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest">
        <span className="text-[#00CFEA]">
          {showLockedState ? 'Delivery In Progress' : latestDelivery ? `Last Delivery · Ball #${latestDelivery.deliveryNumber}` : 'Ready For Delivery'}
        </span>
        {isMultiplayer && (
          <span className="flex items-center gap-1.5 text-[10px] font-semibold normal-case tracking-normal text-slate-300">
            <span className={`w-1.5 h-1.5 rounded-full ${opponentLocked ? 'bg-[#00CFEA] animate-pulse' : 'bg-[#FF7A1A]'}`} />
            {opponentLocked ? `${opponentName} locked in` : `${opponentName} choosing...`}
          </span>
        )}
      </div>

      {/* Mutual Live Turn & Choice Status Strip (Multiplayer) */}
      {isMultiplayer && role !== 'SPECTATOR' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-bold">
          <div className={`rounded-xl px-3 py-1.5 border flex items-center gap-2 ${
            showLockedState
              ? 'bg-[#00CFEA]/15 border-[#00CFEA]/55 text-[#00CFEA]'
              : 'bg-[#FF7A1A]/15 border-[#FF7A1A]/50 text-[#FF9D42]'
          }`}>
            {showLockedState ? (
              <span>✓ You locked in ({myLockedNumber ?? '•'}) to {myAction}</span>
            ) : (
              <span>⚡ Your turn — pick a number to {myAction}</span>
            )}
          </div>
          <div className={`rounded-xl px-3 py-1.5 border flex items-center gap-2 ${
            opponentLocked
              ? 'bg-[#00CFEA]/18 border-[#00CFEA]/65 text-[#00CFEA]'
              : 'bg-amber-500/12 border-amber-400/45 text-amber-300 animate-pulse'
          }`}>
            {opponentLocked ? (
              <span>🔒 {opponentName} has chosen ({oppAction})!</span>
            ) : (
              <span>⏳ {opponentName} is choosing to {oppAction}...</span>
            )}
          </div>
        </div>
      )}

      {/* Clear Opponent Locked Banner (fair-play hidden pick until you submit) */}
      {isMultiplayer && opponentLocked && !showLockedState && (
        <div className="rounded-xl px-3 py-2 bg-[#00CFEA]/15 border border-[#00CFEA]/55 flex items-center justify-center gap-2 text-xs font-bold text-[#00CFEA] animate-pulse">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>{opponentName} locked their {oppAction} number! Choose your number (1–10) to {myAction} and reveal!</span>
        </div>
      )}

      {/* Clear Waiting Banner when you locked first */}
      {isMultiplayer && showLockedState && !opponentLocked && (
        <div className="rounded-xl px-3 py-2 bg-[#FF7A1A]/12 border border-[#FF7A1A]/45 flex items-center justify-center gap-2 text-xs font-bold text-[#FF9D42]">
          <span>✓ Your {myAction} number ({myLockedNumber ?? '•'}) is locked — waiting for {opponentName} to {oppAction}...</span>
        </div>
      )}

      {/* Main Number Comparison Row (with compact inline pitch strip) */}
      <div className="relative py-1">
        <div
          className="hidden sm:block absolute inset-x-14 top-1/2 -translate-y-1/2 h-6 rounded-full bg-gradient-to-r from-[#FF7A1A]/12 via-[#00CFEA]/12 to-[#00CFEA]/12 border border-white/10 pointer-events-none"
          aria-hidden="true"
        />

        <AnimatePresence mode="wait">
          {showLockedState ? (
            <motion.div
              key="waiting"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="relative z-10 flex items-center justify-center gap-5 sm:gap-10 py-1"
            >
              <div className="text-center">
                <div className="text-[9px] font-bold uppercase tracking-widest text-[#FF7A1A]">Your Pick</div>
                <div className="font-scoreboard text-3xl sm:text-4xl font-extrabold text-[#FF7A1A] leading-none mt-0.5">
                  {myLockedNumber ?? '•'}
                </div>
              </div>
              <div className="flex flex-col items-center">
                <CricketLottie name="ball" className="w-9 h-9" />
                <span className="text-[10px] font-bold text-[#00CFEA]">Waiting for opponent...</span>
              </div>
              <div className="text-center">
                <div className="text-[9px] font-bold uppercase tracking-widest text-[#00CFEA]">Opponent</div>
                <div className="w-9 h-9 mx-auto mt-0.5 rounded-xl neu-inset border border-[#00CFEA]/40 flex items-center justify-center text-[#00CFEA]">
                  <Lock className="w-4 h-4" />
                </div>
              </div>
            </motion.div>
          ) : submitting ? (
            <motion.div
              key="submitting"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative z-10 flex items-center justify-center gap-3 py-2"
            >
              <CricketLottie name="ball" className="w-9 h-9" />
              <span className="text-xs font-bold text-[#00CFEA]">Bowling delivery...</span>
            </motion.div>
          ) : latestDelivery ? (
            <motion.div
              key={`rev-${deliveryKey || latestDelivery.deliveryNumber}`}
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              className="relative z-10 flex items-center justify-around sm:justify-center sm:gap-12"
            >
              <div className="text-center min-w-[68px]">
                <div className="text-[9px] font-extrabold uppercase tracking-widest text-[#FF7A1A]">BATTER</div>
                <div className="font-scoreboard text-4xl sm:text-5xl font-extrabold text-[#FF7A1A] leading-none">
                  {latestDelivery.batterNumber}
                </div>
              </div>

              <div className="flex flex-col items-center gap-1">
                <div className="flex items-center gap-1.5">
                  <CricketLottie name={isWicket ? 'stumps' : 'bat'} loop={false} className="w-8 h-8" />
                  <span className="font-display font-extrabold text-sm text-white">VS</span>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full border text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wide ${outcomeBadge}`}>
                  {isWicket ? 'WICKET · OUT!' : `+${runs} ${runs === 1 ? 'RUN' : 'RUNS'} · NOT OUT`}
                </span>
              </div>

              <div className="text-center min-w-[68px]">
                <div className="text-[9px] font-extrabold uppercase tracking-widest text-[#00CFEA]">BOWLER</div>
                <div className="font-scoreboard text-4xl sm:text-5xl font-extrabold text-[#00CFEA] leading-none">
                  {latestDelivery.opponentNumber}
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="idle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="relative z-10 flex items-center justify-center gap-3 py-2 text-xs text-slate-300"
            >
              <CricketLottie name="ball" className="w-8 h-8" />
              <span>Pick any number from <strong className="text-[#FF7A1A]">1 to 10</strong> below to start the delivery!</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Clear Human-Readable Summary */}
      {latestDelivery && !showLockedState && (
        <div className="text-center text-[11px] text-slate-300 border-t border-white/10 pt-1.5">
          {role !== 'SPECTATOR' && (
            <span className="mr-2">
              You selected <strong className="text-white">{userNumber}</strong> · Opponent selected <strong className="text-white">{oppNumber}</strong>.
            </span>
          )}
          <span className={isWicket ? 'text-red-300 font-semibold' : 'text-[#00CFEA] font-medium'}>
            {isWicket ? 'Matching numbers — Batter dismissed!' : `Not Out — ${runs} ${runs === 1 ? 'run' : 'runs'} scored.`}
          </span>
        </div>
      )}

      {/* Compact Recent Balls Strip (latest 6 valid deliveries, clickable for details) */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">Recent balls:</span>
          {recentSix.length === 0 ? (
            <span className="text-[11px] text-slate-500">No balls yet</span>
          ) : (
            recentSix.map((d) => {
              const label = d.isWicket ? 'W' : String(d.runsScored);
              const isSelected = selectedBall?.deliveryNumber === d.deliveryNumber;
              return (
                <button
                  key={d.deliveryNumber}
                  type="button"
                  onClick={() => setSelectedBall(isSelected ? null : d)}
                  aria-label={`Ball ${d.deliveryNumber}: ${d.isWicket ? 'Wicket' : `${d.runsScored} runs`}`}
                  className={`w-7 h-7 rounded-full font-scoreboard text-xs font-bold border transition cursor-pointer ${
                    d.isWicket
                      ? 'bg-red-500/25 border-red-400/75 text-red-200'
                      : d.runsScored >= 6
                        ? 'bg-[#FF7A1A]/30 border-[#FF7A1A]/80 text-white'
                        : d.runsScored === 4
                          ? 'bg-[#00CFEA]/28 border-[#00CFEA]/75 text-white'
                          : 'bg-white/5 border-white/20 text-slate-200'
                  } ${isSelected ? 'ring-2 ring-white scale-110' : 'hover:scale-105'}`}
                >
                  {label}
                </button>
              );
            })
          )}
        </div>
        <span className="text-[10px] font-scoreboard font-bold text-slate-400">
          {deliveries.length} ball{deliveries.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Inline Ball Detail Popover when clicking a recent ball */}
      {selectedBall && (
        <div className="rounded-xl p-2 bg-[#101820]/85 border border-[#00CFEA]/40 text-[11px] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="font-bold text-[#00CFEA] mr-2">Ball #{selectedBall.deliveryNumber}</span>
            <span className="text-slate-200">
              Batter <strong className="text-[#FF7A1A]">{selectedBall.batterNumber}</strong> vs Bowler <strong className="text-[#00CFEA]">{selectedBall.opponentNumber}</strong>
              {' — '}
              {selectedBall.isWicket ? <strong className="text-red-300">WICKET</strong> : `${selectedBall.runsScored} runs`}
            </span>
            {selectedBall.commentary && (
              <div className="text-slate-400 truncate mt-0.5">{selectedBall.commentary}</div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSelectedBall(null)}
            aria-label="Close ball details"
            className="text-slate-400 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
