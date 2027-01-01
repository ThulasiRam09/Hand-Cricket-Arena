import React from 'react';
import { Link } from 'react-router-dom';
import { Play, ArrowRight, Radio, FileBarChart2, Target, Flame } from 'lucide-react';
import CricketLottie from '../CricketLottie';

function PitchOverlaySvg() {
  return (
    <svg
      viewBox="0 0 640 240"
      className="absolute inset-0 w-full h-full pointer-events-none opacity-60"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <ellipse cx="320" cy="120" rx="285" ry="102" fill="none" stroke="var(--hub-pitch-line)" strokeWidth="1.5" strokeDasharray="8 6" />
      <rect x="200" y="96" width="240" height="48" rx="6" fill="none" stroke="var(--hub-pitch-line)" strokeWidth="1.2" />
      <line x1="226" y1="88" x2="226" y2="152" stroke="var(--hub-pitch-line)" strokeWidth="1.4" />
      <line x1="414" y1="88" x2="414" y2="152" stroke="var(--hub-pitch-line)" strokeWidth="1.4" />
      <circle cx="212" cy="120" r="3" fill="var(--hub-orange)" opacity="0.55" />
      <circle cx="428" cy="120" r="3" fill="var(--hub-cyan)" opacity="0.55" />
    </svg>
  );
}

export default function MatchArena({
  activeMatch = null,
  latestMatch = null,
  latestScorecard = null,
  loading = false,
  onStartAI,
}) {
  if (loading) {
    return (
      <div className="hub-pitch-arena">
        <div className="h-5 w-44 hub-skeleton mb-4" />
        <div className="h-20 w-64 hub-skeleton mb-4" />
        <div className="h-10 w-full hub-skeleton" />
      </div>
    );
  }

  // Case 1: Real Active Match in Progress
  if (activeMatch) {
    const overs = activeMatch.userOvers || '0.0';
    const score = activeMatch.userScore ?? 0;
    const wickets = activeMatch.userWickets ?? 0;
    const oppScore = activeMatch.opponentScore ?? 0;
    const oppWickets = activeMatch.opponentWickets ?? 0;
    return (
      <div className="hub-pitch-arena">
        <PitchOverlaySvg />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00C8D8]/18 border border-[#00C8D8]/55 text-[#00C8D8] text-[10px] font-extrabold uppercase tracking-widest">
            <Radio className="w-3.5 h-3.5 hub-pulse-dot" />
            <span>Active Match · Resume Live</span>
          </div>
          <span className="font-scoreboard text-xs font-bold uppercase tracking-wider text-slate-300">
            vs {activeMatch.opponentName || 'Opponent'}
          </span>
        </div>

        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center my-auto">
          <div className="sm:col-span-7">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#FF8A1D] mb-1">
              Current Innings Score
            </div>
            <div className="hub-scoreboard-total flex items-baseline gap-1.5 hub-score-transition">
              <span className="text-[#FF8A1D]">{score}</span>
              <span className="text-slate-400 text-3xl sm:text-4xl">/</span>
              <span className="text-white">{wickets}</span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs font-scoreboard font-bold">
              <span className="text-[#00C8D8]">{overs} OVERS</span>
              <span className="text-slate-400">|</span>
              <span className="text-slate-300">OPP: {oppScore}/{oppWickets}</span>
            </div>
          </div>

          <div className="sm:col-span-5 flex flex-col sm:items-end gap-2.5">
            <Link
              to={`/match/${activeMatch.matchId}`}
              className="hub-mode-cta-ai hub-btn-press w-full sm:w-auto"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Resume Match</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Case 2: Latest Completed Match (real scorecard data)
  if (latestMatch) {
    const inningsList = Array.isArray(latestScorecard?.innings) ? latestScorecard.innings : [];
    const lastInnings = inningsList[inningsList.length - 1] || null;
    const recentDeliveries = Array.isArray(lastInnings?.deliveries)
      ? lastInnings.deliveries.slice(-6)
      : [];
    const targetRuns = inningsList[0]?.totalRuns != null ? inningsList[0].totalRuns + 1 : null;
    const isWin = latestMatch.result === 'WON';
    const isTie = latestMatch.result === 'TIED';
    const required = targetRuns != null && inningsList.length > 1
      ? Math.max(0, targetRuns - (inningsList[1]?.totalRuns ?? 0))
      : null;

    return (
      <div className="hub-pitch-arena">
        <PitchOverlaySvg />

        {/* Header Meta */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#00C8D8]/15 border border-[#00C8D8]/45 text-[#00C8D8] text-[10px] font-extrabold uppercase tracking-wider">
              <FileBarChart2 className="w-3 h-3" />
              Last Innings · Verified Result
            </span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider ${
              isWin
                ? 'bg-[#00C8D8]/20 text-[#00C8D8]'
                : isTie
                  ? 'bg-[#FFC247]/20 text-[#FFC247]'
                  : 'bg-red-500/20 text-red-300'
            }`}>
              {isWin ? 'VICTORY' : isTie ? 'TIED' : 'DEFEAT'}
            </span>
          </div>
          <span className="text-xs font-bold text-slate-300">
            vs <strong className="text-white">{latestMatch.opponentName}</strong>
          </span>
        </div>

        {/* Main Scoreboard Display */}
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-4 items-center py-4 my-auto">
          <div className="md:col-span-6">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#FF8A1D] mb-1">
              {inningsList.length > 1 ? '2nd Innings Final' : 'Final Innings Score'}
            </div>
            <div className="hub-scoreboard-total flex items-baseline gap-1.5 hub-score-transition">
              <span className="text-[#FF8A1D]">{latestMatch.userScore ?? 0}</span>
              <span className="text-slate-400 text-3xl">/</span>
              <span className="text-white">{latestMatch.userWickets ?? 0}</span>
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs font-scoreboard font-bold">
              <span className="text-[#00C8D8]">{latestMatch.userOvers || '0.0'} OVERS</span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-300">
                OPP: {latestMatch.opponentScore ?? 0}/{latestMatch.opponentWickets ?? 0}
              </span>
            </div>
          </div>

          <div className="md:col-span-6 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl p-3 bg-[#0D171C]/75 border border-[#29404B]">
              <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Target className="w-3 h-3 text-[#FF8A1D]" /> Target
              </div>
              <div className="font-scoreboard text-2xl font-extrabold text-white mt-0.5">
                {targetRuns != null ? targetRuns : '—'}
              </div>
            </div>
            <div className="rounded-xl p-3 bg-[#0D171C]/75 border border-[#29404B]">
              <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Flame className="w-3 h-3 text-[#00C8D8]" /> Required
              </div>
              <div className="font-scoreboard text-2xl font-extrabold text-[#00C8D8] mt-0.5">
                {required != null ? `${required} runs` : isWin ? 'Achieved' : 'Closed'}
              </div>
            </div>
            <div className="col-span-2 text-[11px] text-slate-300 truncate">
              {latestMatch.resultSummary || 'Completed match scorecard available.'}
            </div>
          </div>
        </div>

        {/* Bottom Strip: Recent Numbers + Actions */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
              Recent Numbers:
            </span>
            {recentDeliveries.length > 0 ? (
              recentDeliveries.map((d) => {
                const chipClass = d.isWicket
                  ? 'hub-ball-chip hub-ball-chip-wicket'
                  : d.runsScored >= 6
                    ? 'hub-ball-chip hub-ball-chip-six'
                    : d.runsScored === 4
                      ? 'hub-ball-chip hub-ball-chip-four'
                      : 'hub-ball-chip';
                return (
                  <span key={d.deliveryNumber} className={chipClass}>
                    {d.isWicket ? 'W' : d.runsScored}
                  </span>
                );
              })
            ) : (
              <span className="text-[11px] text-slate-400">Open scorecard for ball-by-ball log</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link to={`/match/${latestMatch.matchId}/result`} className="hub-link-btn">
              View Scorecard
            </Link>
            <button type="button" onClick={onStartAI} className="hub-mode-cta-ai py-2 px-4 text-[11px] cursor-pointer hub-btn-press">
              <span>New Match</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Case 3: No Active or Past Matches Yet (clearly labeled ready-state preview — zero fabricated stats)
  return (
    <div className="hub-pitch-arena">
      <PitchOverlaySvg />

      {/* Header */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFC247]/15 border border-[#FFC247]/45 text-[#FFC247] text-[10px] font-extrabold uppercase tracking-wider">
          Scoreboard Preview · No Active Match
        </span>
        <span className="text-[11px] font-scoreboard font-bold uppercase tracking-wider text-[#00C8D8]">
          1st / 2nd Innings · Overs or Wickets
        </span>
      </div>

      {/* Ready-State Stadium Scoreboard */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-5 items-center py-4 my-auto">
        <div className="md:col-span-7 flex items-center gap-4">
          <CricketLottie name="ball" className="w-20 h-20 sm:w-24 sm:h-24 shrink-0" />
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#FF8A1D] mb-0.5">
              Pitch Ready For First Ball
            </div>
            <div className="hub-scoreboard-total flex items-baseline gap-1.5">
              <span className="text-[#FF8A1D]">0</span>
              <span className="text-slate-400 text-3xl">/</span>
              <span className="text-white">0</span>
            </div>
            <div className="text-xs font-scoreboard font-bold text-[#00C8D8] mt-1">
              0.0 OVERS · TARGET — · PICK 1 TO 10
            </div>
          </div>
        </div>

        <div className="md:col-span-5 space-y-2">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Delivery Number Deck (1–10)
          </div>
          <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <div
                key={n}
                className={`hub-ball-chip w-full ${
                  n === 10 || n === 6 ? 'hub-ball-chip-six' : n === 4 ? 'hub-ball-chip-four' : ''
                }`}
              >
                {n}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer Notice + CTA */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
        <p className="text-xs text-slate-300">
          No match in progress yet. Start an innings to track live scores, milestones, and ball history here.
        </p>
        <button
          type="button"
          onClick={onStartAI}
          className="hub-mode-cta-ai cursor-pointer hub-btn-press shrink-0"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>Start First Innings</span>
        </button>
      </div>
    </div>
  );
}
