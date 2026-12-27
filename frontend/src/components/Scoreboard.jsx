import React from 'react';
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

export default function Scoreboard({ matchState, disconnectedPlayerIds = [] }) {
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
  const {
    totalRuns = 0,
    wicketsLost = 0,
    oversNotation = '0.0',
    ballsFaced = 0,
    battingPlayerId,
    bowlingPlayerId,
    battingPlayerName = 'Batter',
    bowlingPlayerName = 'Bowler',
  } = currentInningsData;

  const animatedRuns = useCountUp(totalRuns);
  const animatedWickets = useCountUp(wicketsLost);

  if (!matchState) return null;

  const batterPlayer = players.find((p) => p.id === battingPlayerId) || { playerName: battingPlayerName };
  const bowlerPlayer = players.find((p) => p.id === bowlingPlayerId) || { playerName: bowlingPlayerName };

  const crr = ballsFaced > 0 ? ((totalRuns / ballsFaced) * 6).toFixed(2) : '0.00';
  const strikeRate = ballsFaced > 0 ? ((totalRuns / ballsFaced) * 100).toFixed(1) : '0.0';
  const rrr = currentInnings === 2 && ballsRemaining && ballsRemaining > 0 && runsNeeded != null
    ? ((runsNeeded / ballsRemaining) * 6).toFixed(2)
    : null;

  const maxWickets = wicketsLimit || 10;
  const wicketsLeft = Math.max(0, maxWickets - wicketsLost);
  const maxOvers = oversLimit ? `${oversLimit}.0` : null;
  const isChase = currentInnings === 2;
  const bowlerDisconnected = bowlerPlayer?.id && disconnectedPlayerIds.includes(bowlerPlayer.id);
  const batterDisconnected = batterPlayer?.id && disconnectedPlayerIds.includes(batterPlayer.id);

  return (
    <div className="glass-panel-glow rounded-2xl p-3 sm:p-4 relative overflow-hidden">
      {/* Top Broadcast Meta Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-white/10">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#00CFEA]">
            Current Score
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

      {/* Hero Score & Overs */}
      <div className="flex flex-col items-center justify-center py-0.5">
        <div
          className="font-scoreboard text-4xl sm:text-5xl xl:text-6xl font-extrabold leading-none tracking-tight flex items-baseline gap-1.5"
          key={`${totalRuns}-${wicketsLost}`}
        >
          <span className="text-[#FF7A1A]">{animatedRuns}</span>
          <span className="text-slate-500 text-2xl sm:text-3xl">/</span>
          <span className="text-white">{animatedWickets}</span>
        </div>
        <div className="font-scoreboard text-xs sm:text-sm font-bold text-slate-200 mt-1 flex items-center gap-1.5">
          <span className="text-[#00CFEA]">{oversNotation}</span>
          {maxOvers ? (
            <span className="text-slate-400">/ {maxOvers} OVERS</span>
          ) : (
            <span className="text-slate-400">OVERS ({ballsFaced} BALLS)</span>
          )}
        </div>
      </div>

      {/* Chase Strip (only visible in 2nd innings) */}
      {isChase && targetRuns != null && (
        <div className="mt-2 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#FF7A1A]/18 via-[#17212B]/80 to-[#00CFEA]/18 border border-[#FF7A1A]/40 flex flex-wrap items-center justify-between gap-2 text-xs">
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

      {/* Unmistakable BATTER vs BOWLER Player Cards */}
      <div className="grid grid-cols-2 gap-2.5 mt-2.5">
        {/* BATTER Card */}
        <div className="neu-inset rounded-xl p-2 sm:p-2.5 border border-[#FF7A1A]/35 flex items-center gap-2.5 min-w-0">
          <PlayerAvatar
            player={batterPlayer}
            fallbackEmoji="🏏"
            ringClass="bg-[#FF7A1A]/20 border-[#FF7A1A]/55 text-[#FF9D42]"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-extrabold uppercase tracking-widest text-[#FF7A1A]">
                BATTER
              </span>
              {matchMode === 'MULTIPLAYER' && (
                <span className={`w-1.5 h-1.5 rounded-full ${batterDisconnected ? 'bg-red-400' : 'bg-[#00CFEA]'}`} />
              )}
              {batterPlayer.isComputer && aiDifficulty && (
                <span className="px-1.5 rounded bg-[#FF7A1A]/15 text-[9px] font-bold text-[#FF9D42] hidden sm:inline">
                  {aiDifficulty}
                </span>
              )}
            </div>
            <div className="text-xs sm:text-sm font-bold text-white truncate">{battingPlayerName}</div>
            <div className="text-[10px] sm:text-[11px] text-slate-300 font-medium truncate">
              <strong className="text-white">{totalRuns}</strong> runs · {ballsFaced} balls
              <span className="hidden sm:inline"> · SR {strikeRate}</span>
            </div>
          </div>
        </div>

        {/* BOWLER Card */}
        <div className="neu-inset rounded-xl p-2 sm:p-2.5 border border-[#00CFEA]/35 flex items-center gap-2.5 min-w-0">
          <PlayerAvatar
            player={bowlerPlayer}
            fallbackEmoji="⚾"
            ringClass="bg-[#00CFEA]/20 border-[#00CFEA]/55 text-[#00CFEA]"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-extrabold uppercase tracking-widest text-[#00CFEA] flex items-center gap-0.5">
                <Shield className="w-2.5 h-2.5" /> BOWLER
              </span>
              {matchMode === 'MULTIPLAYER' && (
                <span className={`w-1.5 h-1.5 rounded-full ${bowlerDisconnected ? 'bg-red-400' : 'bg-[#00CFEA]'}`} />
              )}
              {bowlerPlayer.isComputer && aiDifficulty && (
                <span className="px-1.5 rounded bg-[#00CFEA]/15 text-[9px] font-bold text-[#00CFEA] hidden sm:inline">
                  {aiDifficulty}
                </span>
              )}
            </div>
            <div className="text-xs sm:text-sm font-bold text-white truncate">{bowlingPlayerName}</div>
            <div className="text-[10px] sm:text-[11px] text-slate-300 font-medium truncate">
              <strong className="text-white">{wicketsLost}</strong> wickets · {totalRuns} conceded
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
