import React from 'react';
import { Shield, Target, Flame, Activity, Zap, Trophy } from 'lucide-react';
import RunTrendChart from './RunTrendChart';

function useCountUp(target, duration = 650) {
  const [value, setValue] = React.useState(target);

  React.useEffect(() => {
    const from = value;
    const to = target;
    if (from === to) {
      setValue(to);
      return;
    }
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

export default function Scoreboard({ matchState, deliveries = [] }) {
  const {
    formatType,
    oversLimit,
    wicketsLimit,
    currentInnings,
    innings = [],
    players = [],
    targetRuns,
    runsNeeded,
    ballsRemaining
  } = matchState || {};

  const currentInningsData = innings.find((i) => i.inningsNumber === currentInnings) || {};
  const {
    totalRuns = 0,
    wicketsLost = 0,
    oversNotation = '0.0',
    ballsFaced = 0,
    battingPlayerName = 'Batter',
    bowlingPlayerName = 'Bowler'
  } = currentInningsData;

  const animatedRuns = useCountUp(totalRuns);
  const animatedWickets = useCountUp(wicketsLost);

  const crr = ballsFaced > 0 ? ((totalRuns / ballsFaced) * 6).toFixed(2) : '0.00';
  const rrr = ballsRemaining && ballsRemaining > 0 && runsNeeded !== undefined && runsNeeded !== null
    ? ((runsNeeded / ballsRemaining) * 6).toFixed(2)
    : null;

  const maxWickets = wicketsLimit || 10;
  const maxOvers = oversLimit ? `${oversLimit}.0` : 'No Limit';
  const isChase = currentInnings === 2;

  if (!matchState) return null;

  return (
    <div className="glass-panel-glow rounded-2xl p-4 sm:p-6 mb-6 relative overflow-hidden">
      {/* Top Banner: Match Format & Innings */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-800/50 pb-3 mb-4">
        <div className="flex items-center space-x-2">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-600/20 text-sky-300 border border-blue-500/40">
            {formatType === 'OVERS' ? `${oversLimit} OVERS MATCH` : `${wicketsLimit} WICKETS MODE`}
          </span>
          <span className={`text-xs font-semibold uppercase tracking-wider ${
            isChase ? 'text-orange-400' : 'text-slate-400'
          }`}>
            {currentInnings === 1 ? '1st Innings' : '2nd Innings (Chase)'}
          </span>
        </div>

        <div className="flex items-center space-x-4 text-xs font-medium text-sky-300/80">
          <div className="flex items-center space-x-1">
            <Activity className="w-3.5 h-3.5 text-sky-400" />
            <span>CRR: <strong className="text-white font-scoreboard">{crr}</strong></span>
          </div>
          {rrr && (
            <div className="flex items-center space-x-1 text-orange-300">
              <Flame className="w-3.5 h-3.5 text-orange-400" />
              <span>RRR: <strong className="text-white font-scoreboard">{rrr}</strong></span>
            </div>
          )}
          <div className="flex items-center space-x-1 text-slate-300">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Balls: <strong className="text-white font-scoreboard">{ballsFaced}</strong></span>
          </div>
        </div>
      </div>

      {/* Main Scoreboard Display */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        {/* Batting Team Card */}
        <div className="bg-blue-950/60 border border-blue-700/40 rounded-xl p-3.5 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-sky-500/20 border border-sky-500/50 flex items-center justify-center text-lg shrink-0">
            🏏
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold uppercase tracking-widest text-sky-400 flex items-center space-x-1">
              <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse"></span>
              <span>Batting</span>
            </div>
            <div className="text-base font-bold text-white truncate">{battingPlayerName}</div>
            <div className="text-xs text-slate-400 font-scoreboard">
              Striking in Innings {currentInnings}
            </div>
          </div>
        </div>

        {/* Center Mega Score Counter */}
        <div className="text-center py-2">
          <div className="font-scoreboard text-5xl sm:text-6xl font-bold tracking-tight text-white flex items-baseline justify-center space-x-2 animate-scoreBump" key={`${animatedRuns}-${animatedWickets}`}>
            <span className="bg-gradient-to-r from-sky-400 to-blue-400 bg-clip-text text-transparent">{animatedRuns}</span>
            <span className="text-slate-500 text-3xl sm:text-4xl">/</span>
            <span className="text-orange-400">{animatedWickets}</span>
          </div>
          <div className="font-scoreboard text-sm sm:text-base font-semibold text-slate-300 mt-1">
            Overs: <span className="text-sky-300 font-bold">{oversNotation}</span>
            {formatType === 'OVERS' && (
              <span className="text-slate-500"> / {maxOvers}</span>
            )}
            <span className="mx-2 text-slate-600">•</span>
            Wickets Left: <span className="text-orange-300 font-bold">{Math.max(0, maxWickets - wicketsLost)}</span>
          </div>
        </div>

        {/* Bowling Team Card */}
        <div className="bg-orange-950/40 border border-orange-800/40 rounded-xl p-3.5 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-lg shrink-0">
            ⚾
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold uppercase tracking-widest text-orange-400 flex items-center space-x-1">
              <Shield className="w-3 h-3 text-orange-400" />
              <span>Bowling</span>
            </div>
            <div className="text-base font-bold text-white truncate">{bowlingPlayerName}</div>
            <div className="text-xs text-slate-400 font-scoreboard">
              Defending the target
            </div>
          </div>
        </div>
      </div>

      {/* Run Trend Analytics Chart */}
      <div className="mt-5 pt-4 border-t border-blue-800/50">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-1.5 text-[11px] font-bold uppercase tracking-widest text-slate-400">
            <Activity className="w-3.5 h-3.5 text-sky-400" />
            <span>Run Trend — deliveries</span>
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Live</span>
        </div>
        <RunTrendChart deliveries={deliveries} />
      </div>

      {/* Chasing Target Banner (Innings 2) */}
      {isChase && targetRuns && (
        <div className="mt-4 pt-3 border-t border-orange-800/40 bg-gradient-to-r from-orange-950/40 to-amber-950/30 rounded-xl p-3 text-center flex flex-wrap items-center justify-center gap-3 sm:gap-6">
          <div className="flex items-center space-x-2 text-sm font-semibold text-sky-200">
            <Target className="w-4 h-4 text-sky-400" />
            <span>Target: <strong className="text-white font-scoreboard text-base">{targetRuns}</strong></span>
          </div>
          <div className="text-sm font-medium text-orange-200">
            Need <strong className="text-orange-400 font-bold font-scoreboard text-base">{runsNeeded}</strong> runs
            {ballsRemaining !== null && ballsRemaining !== undefined && (
              <span> from <strong className="text-white font-bold font-scoreboard">{ballsRemaining}</strong> balls</span>
            )}
          </div>
        </div>
      )}

      {/* Trophy strip when match is close to finish — decorative */}
      {currentInningsData.wicketsLost >= Math.max(0, (wicketsLimit || 10) - 2) && currentInningsData.wicketsLost > 0 && (
        <div className="mt-3 flex items-center justify-center space-x-2 text-[11px] font-bold uppercase tracking-wider text-amber-300">
          <Trophy className="w-3.5 h-3.5 text-amber-400" />
          <span>Pressure situation — wicket watch active</span>
        </div>
      )}
    </div>
  );
}
