import React from 'react';
import { Shield, Target, Flame, Activity } from 'lucide-react';

export default function Scoreboard({ matchState }) {
  if (!matchState) return null;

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
  } = matchState;

  const currentInningsData = innings.find(i => i.inningsNumber === currentInnings) || {};
  const {
    totalRuns = 0,
    wicketsLost = 0,
    oversNotation = '0.0',
    ballsFaced = 0,
    battingPlayerName = 'Batter',
    bowlingPlayerName = 'Bowler'
  } = currentInningsData;

  // Run rates
  const crr = ballsFaced > 0 ? ((totalRuns / ballsFaced) * 6).toFixed(2) : '0.00';
  const rrr = (ballsRemaining && ballsRemaining > 0 && runsNeeded !== undefined && runsNeeded !== null)
    ? ((runsNeeded / ballsRemaining) * 6).toFixed(2)
    : null;

  const maxWickets = wicketsLimit || 10;
  const maxOvers = oversLimit ? `${oversLimit}.0` : 'No Limit';

  return (
    <div className="glass-panel-glow rounded-2xl p-4 sm:p-6 mb-6">
      {/* Top Banner: Match Format & Innings */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-800/50 pb-3 mb-4">
        <div className="flex items-center space-x-2">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
            {formatType === 'OVERS' ? `${oversLimit} OVERS MATCH` : `${wicketsLimit} WICKETS MODE`}
          </span>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {currentInnings === 1 ? '1st Innings' : '2nd Innings (Chase)'}
          </span>
        </div>

        <div className="flex items-center space-x-4 text-xs font-medium text-emerald-300/80">
          <div className="flex items-center space-x-1">
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
            <span>CRR: <strong className="text-white">{crr}</strong></span>
          </div>
          {rrr && (
            <div className="flex items-center space-x-1 text-amber-300">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              <span>RRR: <strong className="text-white">{rrr}</strong></span>
            </div>
          )}
        </div>
      </div>

      {/* Main Scoreboard Display */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        {/* Batting Team Card */}
        <div className="bg-emerald-950/60 border border-emerald-700/40 rounded-xl p-3.5 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-600/30 border border-emerald-500/50 flex items-center justify-center text-lg">
            🏏
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-400 flex items-center space-x-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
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
          <div className="font-scoreboard text-5xl sm:text-6xl font-bold tracking-tight text-white flex items-baseline justify-center space-x-2">
            <span className="text-emerald-400">{totalRuns}</span>
            <span className="text-slate-500 text-3xl sm:text-4xl">/</span>
            <span className="text-slate-200">{wicketsLost}</span>
          </div>
          <div className="font-scoreboard text-sm sm:text-base font-semibold text-slate-300 mt-1">
            Overs: <span className="text-emerald-300 font-bold">{oversNotation}</span>
            {formatType === 'OVERS' && (
              <span className="text-slate-500"> / {maxOvers}</span>
            )}
            <span className="mx-2 text-slate-600">•</span>
            Wickets Left: <span className="text-amber-300 font-bold">{Math.max(0, maxWickets - wicketsLost)}</span>
          </div>
        </div>

        {/* Bowling Team Card */}
        <div className="bg-emerald-950/60 border border-emerald-700/40 rounded-xl p-3.5 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-lg">
            ⚾
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold uppercase tracking-widest text-amber-400 flex items-center space-x-1">
              <Shield className="w-3 h-3 text-amber-400" />
              <span>Bowling</span>
            </div>
            <div className="text-base font-bold text-white truncate">{bowlingPlayerName}</div>
            <div className="text-xs text-slate-400 font-scoreboard">
              Defending the target
            </div>
          </div>
        </div>
      </div>

      {/* Chasing Target Banner (Innings 2) */}
      {currentInnings === 2 && targetRuns && (
        <div className="mt-4 pt-3 border-t border-emerald-800/40 bg-emerald-950/40 rounded-xl p-3 text-center flex flex-wrap items-center justify-center gap-3 sm:gap-6">
          <div className="flex items-center space-x-2 text-sm font-semibold text-emerald-200">
            <Target className="w-4 h-4 text-emerald-400" />
            <span>Target: <strong className="text-white font-scoreboard text-base">{targetRuns}</strong></span>
          </div>
          <div className="text-sm font-medium text-amber-200">
            Need <strong className="text-amber-400 font-bold font-scoreboard text-base">{runsNeeded}</strong> runs
            {ballsRemaining !== null && ballsRemaining !== undefined && (
              <span> from <strong className="text-white font-bold font-scoreboard">{ballsRemaining}</strong> balls</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
