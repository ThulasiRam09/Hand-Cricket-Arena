import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { sound } from '../utils/sound';
import confetti from 'canvas-confetti';
import { Trophy, RotateCcw, Home, Award, ChevronDown, ChevronUp } from 'lucide-react';

export default function MatchResultPage() {
  const { matchId } = useParams();
  const navigate = useNavigate();

  const [scorecard, setScorecard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showFullScorecard, setShowFullScorecard] = useState(true);

  useEffect(() => {
    async function loadScorecard() {
      try {
        const data = await api.getScorecard(matchId);
        setScorecard(data);

        if (typeof window !== 'undefined') {
          sound.playCheer();
          try {
            confetti({
              particleCount: 100,
              spread: 80,
              colors: ['#2563EB', '#06B6D4', '#F97316', '#FBBF24', '#38BDF8'],
              origin: { y: 0.6 }
            });
          } catch (_) {}
        }
      } catch (err) {
        console.error('Failed to load scorecard:', err);
      } finally {
        setLoading(false);
      }
    }
    loadScorecard();
  }, [matchId]);

  if (loading) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="animate-spin text-3xl mb-3">🏏</div>
        <p className="text-sm text-slate-300">Calculating final scorecard...</p>
      </div>
    );
  }

  const {
    winnerName,
    resultSummary,
    matchMode,
    formatType,
    oversLimit,
    wicketsLimit,
    players = [],
    innings = []
  } = scorecard || {};

  // Find winning player from players list
  const winningPlayer = players.find(p => p.result === 'WON');

  // Parse winner directly from result summary if needed (e.g. "Computer AI won by 9 wickets!")
  let parsedWinner = null;
  if (resultSummary) {
    if (resultSummary.includes(' won by ')) {
      parsedWinner = resultSummary.split(' won by ')[0].trim();
    } else if (resultSummary.includes(' won!')) {
      parsedWinner = resultSummary.split(' won!')[0].trim();
    } else if (resultSummary.includes(' won ')) {
      parsedWinner = resultSummary.split(' won ')[0].trim();
    }
  }

  const effectiveWinner = winnerName || winningPlayer?.playerName || parsedWinner;
  const isTied = !effectiveWinner || resultSummary?.toLowerCase().includes('tied');

  const inn1 = innings.find(i => i.inningsNumber === 1);
  const inn2 = innings.find(i => i.inningsNumber === 2);

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 sm:py-16">
      {/* Victory Celebration Header */}
      <div className="glass-panel-glow rounded-3xl p-6 sm:p-10 text-center mb-8 border border-blue-500/30 relative overflow-hidden">
        {/* Background glow orbs */}
        <div className="absolute top-0 left-1/4 w-64 h-32 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-56 h-28 bg-orange-500/12 rounded-full blur-3xl pointer-events-none" />

        <div className="relative">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-orange-500 via-amber-400 to-yellow-300 flex items-center justify-center text-4xl shadow-xl shadow-orange-950/80 mx-auto mb-4 animate-bounce-short">
            {isTied ? '🤝' : '🏆'}
          </div>

          <div className="text-xs font-bold uppercase tracking-widest text-sky-400 mb-1">
            Match Completed
          </div>

          <h1 className="text-3xl sm:text-5xl font-display uppercase tracking-wide text-white font-bold mb-3">
            {!isTied && effectiveWinner ? (
              <span className="bg-gradient-to-r from-sky-300 via-blue-200 to-orange-400 bg-clip-text text-transparent">
                {effectiveWinner} Wins!
              </span>
            ) : (
              <span className="text-amber-300">Match Tied!</span>
            )}
          </h1>

          <p className="text-base sm:text-lg text-slate-200 font-semibold max-w-xl mx-auto mb-8">
            {resultSummary || 'Epic hand cricket clash concluded.'}
          </p>

          {/* Play Again & Home CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => {
                sound.playClick();
                navigate('/setup');
              }}
              className="px-6 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-slate-950 shadow-lg shadow-orange-950/70 transition-all hover:scale-105 active:scale-95 flex items-center space-x-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Play Again</span>
            </button>

            <Link
              to="/leaderboard"
              onClick={() => sound.playClick()}
              className="px-6 py-3 rounded-xl font-bold text-sm bg-blue-950/60 border border-blue-700/50 hover:border-sky-500/50 text-white transition flex items-center space-x-2"
            >
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Leaderboard</span>
            </Link>

            <Link
              to="/"
              onClick={() => sound.playClick()}
              className="px-6 py-3 rounded-xl font-semibold text-sm glass-panel border border-blue-900/40 text-slate-300 hover:text-white transition flex items-center space-x-2"
            >
              <Home className="w-4 h-4" />
              <span>Home</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Two-Innings Score Comparison Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
        {/* Innings 1 Card */}
        <div className="glass-panel rounded-2xl p-5 border border-blue-800/40">
          <div className="flex items-center justify-between border-b border-blue-800/40 pb-3 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-400">1st Innings</span>
            <span className="text-xs font-scoreboard text-slate-400">Overs: {inn1?.oversNotation || '0.0'}</span>
          </div>

          <div className="text-base font-bold text-white mb-1">
            {inn1?.battingPlayerName || 'Team 1'}
          </div>

          <div className="font-scoreboard text-4xl font-bold mb-2">
            <span className="text-sky-300">{inn1?.totalRuns || 0}</span>
            <span className="text-slate-500 text-2xl"> / </span>
            <span className="text-orange-400">{inn1?.wicketsLost || 0}</span>
          </div>

          <div className="text-xs text-slate-400">
            Bowled by <strong className="text-white">{inn1?.bowlingPlayerName}</strong> ({inn1?.ballsFaced || 0} balls)
          </div>
        </div>

        {/* Innings 2 Card */}
        <div className="glass-panel rounded-2xl p-5 border border-orange-800/40">
          <div className="flex items-center justify-between border-b border-orange-800/40 pb-3 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-orange-400">2nd Innings (Chase)</span>
            <span className="text-xs font-scoreboard text-slate-400">Overs: {inn2?.oversNotation || '0.0'}</span>
          </div>

          <div className="text-base font-bold text-white mb-1">
            {inn2?.battingPlayerName || 'Team 2'}
          </div>

          <div className="font-scoreboard text-4xl font-bold mb-2">
            <span className="text-amber-300">{inn2?.totalRuns || 0}</span>
            <span className="text-slate-500 text-2xl"> / </span>
            <span className="text-orange-400">{inn2?.wicketsLost || 0}</span>
          </div>

          <div className="text-xs text-slate-400">
            Target was <strong className="text-orange-400 font-scoreboard font-bold">{inn2?.targetRuns || 0}</strong> ({inn2?.ballsFaced || 0} balls faced)
          </div>
        </div>
      </div>

      {/* Full Ball-by-Ball Scorecard Dropdown */}
      <div className="glass-panel rounded-2xl overflow-hidden mb-8 border border-blue-900/40">
        <button
          onClick={() => setShowFullScorecard(!showFullScorecard)}
          className="w-full p-4 flex items-center justify-between text-sm font-bold uppercase tracking-wider text-white hover:bg-blue-900/20 transition"
        >
          <span>Complete Ball-by-Ball Scorecard</span>
          {showFullScorecard ? <ChevronUp className="w-5 h-5 text-sky-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
        </button>

        {showFullScorecard && (
          <div className="p-4 pt-0 space-y-6">
            {[inn1, inn2].filter(Boolean).map((inn, idx) => (
              <div key={idx} className="border-t border-blue-900/50 pt-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-sky-400 mb-2">
                  Innings {inn.inningsNumber}: {inn.battingPlayerName} batting ({inn.totalRuns}/{inn.wicketsLost} in {inn.oversNotation} ov)
                </h4>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-blue-900/60 text-slate-400 font-semibold uppercase tracking-wider">
                        <th className="py-2 px-3">Ball #</th>
                        <th className="py-2 px-3">Batter</th>
                        <th className="py-2 px-3">Bowler</th>
                        <th className="py-2 px-3">Outcome</th>
                        <th className="py-2 px-3">Commentary</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-blue-950/80">
                      {inn.deliveries?.map((d, dIdx) => (
                        <tr key={dIdx} className={d.isWicket ? 'bg-red-950/25' : 'hover:bg-blue-950/40'}>
                          <td className="py-2 px-3 font-scoreboard font-bold text-sky-400">#{d.deliveryNumber}</td>
                          <td className="py-2 px-3 font-scoreboard font-bold text-white">{d.batterNumber}</td>
                          <td className="py-2 px-3 font-scoreboard font-bold text-slate-300">{d.opponentNumber}</td>
                          <td className="py-2 px-3">
                            {d.isWicket ? (
                              <span className="px-2 py-0.5 rounded font-bold bg-red-600/30 text-red-300 border border-red-500/50">
                                WICKET
                              </span>
                            ) : (
                              <span className={`font-scoreboard font-bold ${
                                d.runsScored >= 6 ? 'text-orange-400' :
                                d.runsScored >= 4 ? 'text-amber-400' :
                                'text-sky-300'
                              }`}>
                                {d.runsScored} {d.runsScored === 1 ? 'run' : 'runs'}
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-slate-300">{d.commentary}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
