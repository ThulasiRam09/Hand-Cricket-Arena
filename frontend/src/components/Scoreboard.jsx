import React from 'react';
import { motion } from 'framer-motion';
import { Shield, Target, Flame, Activity, Zap, Bot } from 'lucide-react';

function useCountUp(target, duration = 380) {
  const [value, setValue] = React.useState(target);
  React.useEffect(() => {
    const from = value;
    const to = target;
    if (from === to) return;
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(from + (to - from) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
      else setValue(to);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, duration]);
  return value;
}

function PlayerAvatar({ player, fallbackEmoji, ringClass }) {
  if (player?.avatarUrl) {
    return (
      <img
        src={player.avatarUrl}
        alt={player.playerName || 'Player'}
        className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover border ${ringClass} shrink-0`}
      />
    );
  }
  const initials = (player?.playerName || fallbackEmoji)
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  return (
    <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-sm font-extrabold border ${ringClass} shrink-0`}>
      {player?.isComputer ? <Bot className="w-4 h-4" /> : (initials || fallbackEmoji)}
    </div>
  );
}

/**
 * Broadcast Stadium Scoreboard:
 * - LEFT SCORECARD is ALWAYS the BATTER SCORECARD (Orange crest)
 * - CENTER is the Live Stadium Total, Overs & Chase Target
 * - RIGHT SCORECARD is ALWAYS the BOWLER SCORECARD (Cyan crest)
 */
export default function Scoreboard({ matchState, disconnectedPlayerIds = [], myPlayerId = null }) {
  const {
    formatType,
    oversLimit,
    wicketsLimit,
    currentInnings,
    innings = [],
    players = [],
    targetRuns,
    runsNeeded,
    ballsRemaining,
    aiDifficulty,
    matchMode,
  } = matchState || {};

  const currentInningsData = innings.find((i) => i.inningsNumber === currentInnings) || {};
  const firstInningsData = innings.find((i) => i.inningsNumber === 1) || null;
  const {
    totalRuns = 0,
    wicketsLost = 0,
    oversNotation = '0.0',
    ballsFaced = 0,
    battingPlayerId,
    bowlingPlayerId,
    battingPlayerName = 'Batter',
    bowlingPlayerName = 'Bowler',
    deliveries = [],
  } = currentInningsData;

  const animatedRuns = useCountUp(totalRuns);
  const animatedWickets = useCountUp(wicketsLost);

  if (!matchState) return null;

  const batterPlayer = players.find((p) => p.id === battingPlayerId) || { playerName: battingPlayerName };
  const bowlerPlayer = players.find((p) => p.id === bowlingPlayerId) || { playerName: bowlingPlayerName };

  const isBatterMe = myPlayerId != null && battingPlayerId != null && Number(myPlayerId) === Number(battingPlayerId);
  const isBowlerMe = myPlayerId != null && bowlingPlayerId != null && Number(myPlayerId) === Number(bowlingPlayerId);

  const crr = ballsFaced > 0 ? ((totalRuns / ballsFaced) * 6).toFixed(2) : '0.00';
  const economy = ballsFaced > 0 ? ((totalRuns / ballsFaced) * 6).toFixed(2) : '0.00';
  const strikeRate = ballsFaced > 0 ? ((totalRuns / ballsFaced) * 100).toFixed(1) : '0.0';
  const rrr = currentInnings === 2 && ballsRemaining && ballsRemaining > 0 && runsNeeded != null
    ? ((runsNeeded / ballsRemaining) * 6).toFixed(2)
    : null;

  const bigHits = Array.isArray(deliveries)
    ? deliveries.filter((d) => !d.isWicket && (d.runsScored === 4 || d.runsScored === 6 || d.runsScored === 10)).length
    : 0;

  const maxWickets = wicketsLimit || 10;
  const wicketsLeft = Math.max(0, maxWickets - wicketsLost);
  const maxOvers = oversLimit ? `${oversLimit}.0` : null;
  const isChase = currentInnings === 2;
  const bowlerDisconnected = bowlerPlayer?.id && disconnectedPlayerIds.includes(bowlerPlayer.id);
  const batterDisconnected = batterPlayer?.id && disconnectedPlayerIds.includes(batterPlayer.id);

  return (
    <div className="glass-panel-glow rounded-2xl p-3 sm:p-4 relative overflow-hidden">
      {/* Top Broadcast Meta Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2.5 border-b border-white/10">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#00CFEA]">
            Live Broadcast Scoreboard
          </span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#00CFEA]/18 text-[#00CFEA] border border-[#00CFEA]/35">
            {formatType === 'OVERS' ? `${oversLimit} OVERS` : `${wicketsLimit} WICKETS`}
          </span>
          <span className={`text-[10px] font-bold uppercase tracking-wider ${isChase ? 'text-[#FF7A1A]' : 'text-slate-300'}`}>
            {isChase ? '2nd Innings · Chase' : '1st Innings'}
          </span>
        </div>

        <div className="flex items-center gap-3 text-[11px] font-medium text-slate-300">
          <span className="flex items-center gap-1">
            <Activity className="w-3 h-3 text-[#00CFEA]" />
            CRR <strong className="text-white font-scoreboard text-sm ml-0.5">{crr}</strong>
          </span>
          {rrr && (
            <span className="flex items-center gap-1 text-[#FF9D42]">
              <Flame className="w-3 h-3 text-[#FF7A1A]" />
              RRR <strong className="text-white font-scoreboard text-sm ml-0.5">{rrr}</strong>
            </span>
          )}
          <span className="flex items-center gap-1">
            <Zap className="w-3 h-3 text-[#00CFEA]" />
            Wkts Left <strong className="text-white font-scoreboard text-sm ml-0.5">{wicketsLeft}</strong>
          </span>
        </div>
      </div>

      {/* Center Score on Mobile + Strict 3-Column Broadcast Layout on Tablet/Desktop:
          LEFT = ALWAYS BATTER SCORECARD | CENTER = STADIUM TOTAL | RIGHT = ALWAYS BOWLER SCORECARD */}
      <div className="grid grid-cols-2 md:grid-cols-12 gap-2.5 items-stretch">
        {/* CENTER STADIUM SCORE (Full-width top row on small phones, center 4 cols on md+) */}
        <div className="col-span-2 md:col-span-4 md:order-2 flex flex-col items-center justify-center py-1 px-2 rounded-xl bg-gradient-to-b from-white/[0.04] to-transparent border border-white/5">
          <motion.div
            key={`${totalRuns}-${wicketsLost}`}
            initial={{ scale: 1.12 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 360, damping: 20 }}
            className="font-scoreboard text-4xl sm:text-5xl xl:text-6xl font-black italic leading-none tracking-tight flex items-baseline gap-1.5"
          >
            <span className="number-digit-orange">{animatedRuns}</span>
            <span className="text-slate-500 text-2xl sm:text-3xl not-italic">/</span>
            <span className="text-white not-italic">{animatedWickets}</span>
          </motion.div>
          <div className="font-scoreboard text-xs sm:text-sm font-bold text-slate-200 mt-1 flex items-center gap-1.5">
            <span className="text-[#00CFEA]">{oversNotation}</span>
            {maxOvers ? (
              <span className="text-slate-400">/ {maxOvers} OVERS</span>
            ) : (
              <span className="text-slate-400">OVERS ({ballsFaced} BALLS)</span>
            )}
          </div>
        </div>

        {/* LEFT SCORECARD — ALWAYS BATTER SCORECARD */}
        <div
          data-testid="batter-scorecard-left"
          className="col-span-1 md:col-span-4 md:order-1 neu-inset rounded-xl p-2.5 sm:p-3 border-l-4 border border-[#FF7A1A]/45 border-l-[#FF7A1A] flex flex-col justify-between min-w-0"
        >
          <div className="flex items-center justify-between gap-1.5 mb-1.5">
            <span className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest text-[#FF7A1A] flex items-center gap-1">
              <span>🏏 BATTER</span>
              {matchMode === 'MULTIPLAYER' && (
                <span className={`w-1.5 h-1.5 rounded-full ${batterDisconnected ? 'bg-red-400' : 'bg-[#00CFEA]'}`} />
              )}
            </span>
            {isBatterMe && (
              <span className="px-1.5 py-0.5 rounded bg-[#FF7A1A]/25 border border-[#FF7A1A]/60 text-[9px] font-extrabold uppercase text-[#FF9D42]">
                YOU
              </span>
            )}
            {batterPlayer.isComputer && aiDifficulty && (
              <span className="px-1.5 py-0.5 rounded bg-[#FF7A1A]/15 text-[9px] font-bold text-[#FF9D42] hidden sm:inline">
                {aiDifficulty}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 min-w-0">
            <PlayerAvatar
              player={batterPlayer}
              fallbackEmoji="🏏"
              ringClass="bg-[#FF7A1A]/20 border-[#FF7A1A]/60 text-[#FF9D42]"
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs sm:text-sm font-extrabold text-white truncate">{battingPlayerName}</div>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="font-scoreboard text-lg sm:text-xl font-black text-[#FF7A1A] leading-none">
                  {totalRuns}<span className="text-xs text-slate-400 font-bold ml-0.5">({ballsFaced})</span>
                </span>
                <span className="text-[10px] text-slate-300 font-semibold truncate">
                  SR {strikeRate}
                </span>
              </div>
              {bigHits > 0 && (
                <div className="text-[9px] text-[#FF9D42] font-bold mt-0.5">
                  Boundaries/Max: {bigHits}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT SCORECARD — ALWAYS BOWLER SCORECARD */}
        <div
          data-testid="bowler-scorecard-right"
          className="col-span-1 md:col-span-4 md:order-3 neu-inset rounded-xl p-2.5 sm:p-3 border-r-4 border border-[#00CFEA]/45 border-r-[#00CFEA] flex flex-col justify-between min-w-0"
        >
          <div className="flex items-center justify-between gap-1.5 mb-1.5">
            <span className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-widest text-[#00CFEA] flex items-center gap-1">
              <Shield className="w-2.5 h-2.5" />
              <span>⚾ BOWLER</span>
              {matchMode === 'MULTIPLAYER' && (
                <span className={`w-1.5 h-1.5 rounded-full ${bowlerDisconnected ? 'bg-red-400' : 'bg-[#00CFEA]'}`} />
              )}
            </span>
            {isBowlerMe && (
              <span className="px-1.5 py-0.5 rounded bg-[#00CFEA]/22 border border-[#00CFEA]/60 text-[9px] font-extrabold uppercase text-[#00CFEA]">
                YOU
              </span>
            )}
            {bowlerPlayer.isComputer && aiDifficulty && (
              <span className="px-1.5 py-0.5 rounded bg-[#00CFEA]/15 text-[9px] font-bold text-[#00CFEA] hidden sm:inline">
                {aiDifficulty}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 min-w-0">
            <PlayerAvatar
              player={bowlerPlayer}
              fallbackEmoji="⚾"
              ringClass="bg-[#00CFEA]/20 border-[#00CFEA]/60 text-[#00CFEA]"
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs sm:text-sm font-extrabold text-white truncate">{bowlingPlayerName}</div>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="font-scoreboard text-lg sm:text-xl font-black text-[#00CFEA] leading-none">
                  {wicketsLost}-{totalRuns}
                </span>
                <span className="text-[10px] text-slate-300 font-semibold truncate">
                  Econ {economy}
                </span>
              </div>
              {isChase && firstInningsData && (
                <div className="text-[9px] text-[#00CFEA] font-bold mt-0.5">
                  1st Inn Score: {firstInningsData.totalRuns}/{firstInningsData.wicketsLost}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Chase Strip (only visible in 2nd innings) */}
      {isChase && targetRuns != null && (
        <div className="mt-2.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#FF7A1A]/18 via-[#17212B]/80 to-[#00CFEA]/18 border border-[#FF7A1A]/40 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="flex items-center gap-1.5 font-semibold text-slate-200">
            <Target className="w-3.5 h-3.5 text-[#FF7A1A]" />
            Target: <strong className="text-white font-scoreboard text-sm">{targetRuns}</strong>
          </span>
          <span className="font-bold text-[#00CFEA]">
            <strong className="font-scoreboard text-sm text-white">{runsNeeded}</strong> needed
            {ballsRemaining != null && (
              <> · <strong className="font-scoreboard text-sm text-white">{ballsRemaining}</strong> balls</>
            )}
          </span>
        </div>
      )}
    </div>
  );
}
