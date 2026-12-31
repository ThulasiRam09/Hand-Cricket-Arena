import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import CricketLottie from './CricketLottie';
import CricketNumberGraphic from './CricketNumberGraphic';
import { Lock, X } from 'lucide-react';

/**
 * Broadcast Delivery Clash Arena:
 * - LEFT SIDE IS ALWAYS THE BATTER (status pill, locked preview, and resolved number graphic)
 * - RIGHT SIDE IS ALWAYS THE BOWLER (status pill, locked preview, and resolved number graphic)
 * - Hidden multiplayer selections remain strictly secret until both players submit.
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
  battingPlayerName,
  bowlingPlayerName,
}) {
  const [selectedBall, setSelectedBall] = useState(null);

  const isWicket = Boolean(latestDelivery?.isWicket);
  const runs = latestDelivery?.runsScored || 0;
  const recentSix = deliveries.slice(-6);
  const showLockedState = isMultiplayer && moveLocked;

  const isUserBatter = role === 'BATTING';
  const isUserBowler = role === 'BOWLING';

  const resolvedBatterName = battingPlayerName || (isUserBatter ? myName : opponentName);
  const resolvedBowlerName = bowlingPlayerName || (isUserBowler ? myName : opponentName);

  const batterLocked = isUserBatter ? moveLocked : opponentLocked;
  const bowlerLocked = isUserBowler ? moveLocked : opponentLocked;

  const myAction = isUserBatter ? 'bat' : 'bowl';
  const oppAction = isUserBatter ? 'bowl' : 'bat';

  const userNumber = latestDelivery
    ? (isUserBatter ? latestDelivery.batterNumber : latestDelivery.opponentNumber)
    : null;
  const oppNumber = latestDelivery
    ? (isUserBatter ? latestDelivery.opponentNumber : latestDelivery.batterNumber)
    : null;

  const outcomeBadge = isWicket
    ? 'bg-red-500/20 border-red-400/75 text-red-200'
    : runs >= 6
      ? 'bg-[#FF7A1A]/25 border-[#FF7A1A]/75 text-[#FF9D42]'
      : 'bg-[#00CFEA]/20 border-[#00CFEA]/65 text-[#00CFEA]';

  return (
    <div className="glass-panel rounded-2xl p-3 sm:p-3.5 space-y-2.5 relative overflow-hidden">
      {/* Compact Header */}
      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest">
        <span className="text-[#00CFEA]">
          {showLockedState
            ? 'Delivery In Progress'
            : latestDelivery
              ? `Last Delivery · Ball #${latestDelivery.deliveryNumber}`
              : 'Ready For Delivery'}
        </span>
        {isMultiplayer && (
          <span className="flex items-center gap-1.5 text-[10px] font-semibold normal-case tracking-normal text-slate-300">
            <span className={`w-1.5 h-1.5 rounded-full ${opponentLocked ? 'bg-[#00CFEA] animate-pulse' : 'bg-[#FF7A1A]'}`} />
            {opponentLocked ? `${opponentName} locked in` : `${opponentName} choosing...`}
          </span>
        )}
      </div>

      {/* Mutual Live Status Strip — STRICTLY BATTER ON LEFT, BOWLER ON RIGHT */}
      {isMultiplayer && role !== 'SPECTATOR' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-bold">
          {/* LEFT = ALWAYS BATTER STATUS */}
          <div
            data-testid="batter-status-left"
            className={`rounded-xl px-3 py-1.5 border flex items-center justify-between gap-2 ${
              batterLocked
                ? 'bg-[#FF7A1A]/18 border-[#FF7A1A]/65 text-[#FF9D42]'
                : isUserBatter
                  ? 'bg-[#FF7A1A]/15 border-[#FF7A1A]/50 text-[#FF9D42]'
                  : 'bg-amber-500/12 border-amber-400/45 text-amber-300 animate-pulse'
            }`}
          >
            <span className="truncate">
              {isUserBatter
                ? moveLocked
                  ? `✓ You locked in (${myLockedNumber ?? '•'}) to bat`
                  : '⚡ Your turn — pick a number to bat'
                : opponentLocked
                  ? `🔒 ${resolvedBatterName} has chosen (bat)!`
                  : `⏳ ${resolvedBatterName} is choosing to bat...`}
            </span>
            <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#FF7A1A]/20 text-[#FF9D42] shrink-0">
              Batter
            </span>
          </div>

          {/* RIGHT = ALWAYS BOWLER STATUS */}
          <div
            data-testid="bowler-status-right"
            className={`rounded-xl px-3 py-1.5 border flex items-center justify-between gap-2 ${
              bowlerLocked
                ? 'bg-[#00CFEA]/18 border-[#00CFEA]/65 text-[#00CFEA]'
                : isUserBowler
                  ? 'bg-[#00CFEA]/15 border-[#00CFEA]/50 text-[#00CFEA]'
                  : 'bg-amber-500/12 border-amber-400/45 text-amber-300 animate-pulse'
            }`}
          >
            <span className="truncate">
              {isUserBowler
                ? moveLocked
                  ? `✓ You locked in (${myLockedNumber ?? '•'}) to bowl`
                  : '⚡ Your turn — pick a number to bowl'
                : opponentLocked
                  ? `🔒 ${resolvedBowlerName} has chosen (bowl)!`
                  : `⏳ ${resolvedBowlerName} is choosing to bowl...`}
            </span>
            <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#00CFEA]/20 text-[#00CFEA] shrink-0">
              Bowler
            </span>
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

      {/* Main Number Comparison Arena — BATTER ALWAYS LEFT, BOWLER ALWAYS RIGHT */}
      <div className="relative py-1.5">
        <div
          className="hidden sm:block absolute inset-x-16 top-1/2 -translate-y-1/2 h-7 rounded-full bg-gradient-to-r from-[#FF7A1A]/14 via-white/[0.04] to-[#00CFEA]/14 border border-white/10 pointer-events-none"
          aria-hidden="true"
        />

        <AnimatePresence mode="wait">
          {showLockedState ? (
            <motion.div
              key="waiting"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="relative z-10 flex items-center justify-around sm:justify-center sm:gap-12 py-1"
            >
              {/* LEFT = ALWAYS BATTER */}
              <div className="flex flex-col items-center">
                <div className="text-[9px] font-extrabold uppercase tracking-widest text-[#FF7A1A] mb-1">
                  🏏 BATTER {isUserBatter ? '(YOU)' : ''}
                </div>
                {isUserBatter ? (
                  <CricketNumberGraphic number={myLockedNumber} variant="reveal" tone="batter" />
                ) : (
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl neu-inset border-2 border-[#FF7A1A]/45 flex flex-col items-center justify-center text-[#FF9D42]">
                    <Lock className="w-5 h-5 mb-1" />
                    <span className="text-[9px] font-extrabold uppercase tracking-wider">
                      {opponentLocked ? 'Locked' : 'Choosing'}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-col items-center">
                <CricketLottie name="ball" className="w-9 h-9" />
                <span className="text-[10px] font-bold text-[#00CFEA]">Waiting for opponent...</span>
              </div>

              {/* RIGHT = ALWAYS BOWLER */}
              <div className="flex flex-col items-center">
                <div className="text-[9px] font-extrabold uppercase tracking-widest text-[#00CFEA] mb-1">
                  ⚾ BOWLER {isUserBowler ? '(YOU)' : ''}
                </div>
                {isUserBowler ? (
                  <CricketNumberGraphic number={myLockedNumber} variant="reveal" tone="bowler" />
                ) : (
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl neu-inset border-2 border-[#00CFEA]/45 flex flex-col items-center justify-center text-[#00CFEA]">
                    <Lock className="w-5 h-5 mb-1" />
                    <span className="text-[9px] font-extrabold uppercase tracking-wider">
                      {opponentLocked ? 'Locked' : 'Choosing'}
                    </span>
                  </div>
                )}
              </div>
            </motion.div>
          ) : submitting ? (
            <motion.div
              key="submitting"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative z-10 flex items-center justify-center gap-3 py-3"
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
              className="relative z-10 flex items-center justify-around sm:justify-center sm:gap-10"
            >
              {/* LEFT = ALWAYS BATTER NUMBER GRAPHIC */}
              <div className="flex flex-col items-center" data-testid="reveal-batter-left">
                <div className="text-[9px] font-extrabold uppercase tracking-widest text-[#FF7A1A] mb-1">
                  🏏 BATTER {isUserBatter ? '· YOU' : ''}
                </div>
                <CricketNumberGraphic
                  number={latestDelivery.batterNumber}
                  variant="reveal"
                  tone={isWicket ? 'wicket' : 'batter'}
                />
              </div>

              {/* CENTER ANIMATED CLASH RESULT */}
              <div className="flex flex-col items-center gap-1.5">
                <div className="flex items-center gap-1.5">
                  <CricketLottie name={isWicket ? 'stumps' : 'bat'} loop={false} className="w-9 h-9" />
                  <span className="font-display font-black text-sm text-white">VS</span>
                </div>
                <motion.span
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 18 }}
                  className={`px-3 py-1 rounded-full border text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wide shadow-sm ${outcomeBadge}`}
                >
                  {isWicket ? 'WICKET · OUT!' : `+${runs} ${runs === 1 ? 'RUN' : 'RUNS'} · NOT OUT`}
                </motion.span>
              </div>

              {/* RIGHT = ALWAYS BOWLER NUMBER GRAPHIC */}
              <div className="flex flex-col items-center" data-testid="reveal-bowler-right">
                <div className="text-[9px] font-extrabold uppercase tracking-widest text-[#00CFEA] mb-1">
                  ⚾ BOWLER {isUserBowler ? '· YOU' : ''}
                </div>
                <CricketNumberGraphic
                  number={latestDelivery.opponentNumber}
                  variant="reveal"
                  tone={isWicket ? 'wicket' : 'bowler'}
                />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="idle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="relative z-10 flex items-center justify-center gap-3 py-3 text-xs text-slate-300"
            >
              <CricketLottie name="ball" className="w-8 h-8" />
              <span>Pick any number graphic from <strong className="text-[#FF7A1A]">1 to 10</strong> below to launch the delivery!</span>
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
                  className={`w-7 h-7 rounded-full font-scoreboard text-xs font-extrabold border transition cursor-pointer ${
                    d.isWicket
                      ? 'bg-red-600 border-red-400 text-white keep-white'
                      : d.runsScored >= 6
                        ? 'bg-[#FF7A1A] border-[#FF9D42] text-white keep-white'
                        : d.runsScored === 4
                          ? 'bg-[#00AFC8] border-[#00CFEA] text-white keep-white'
                          : 'bg-white/5 border-white/20 text-slate-200'
                  } ${isSelected ? 'ring-2 ring-[#00CFEA] scale-110' : 'hover:scale-105'}`}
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
