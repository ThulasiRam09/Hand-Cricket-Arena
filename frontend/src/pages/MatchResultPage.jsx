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

        // Confetti explosion on winner
        if (typeof window !== 'undefined') {
          sound.playCheer();
          try {
            confetti({
              particleCount: 80,
              spread: 70,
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
    innings = []
  } = scorecard || {};

  const inn1 = innings.find(i => i.inningsNumber === 1);
  const inn2 = innings.find(i => i.inningsNumber === 2);

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 sm:py-16">
      {/* Victory Celebration Header */}
      <div className="glass-panel-glow rounded-3xl p-6 sm:p-10 text-center mb-8 border border-emerald-500/40 relative overflow-hidden">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-amber-500 to-yellow-300 flex items-center justify-center text-4xl shadow-xl shadow-amber-950/80 mx-auto mb-4 animate-bounce-short">
          🏆
        </div>

        <div className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-1">
          Match Completed
        </div>

        <h1 className="text-3xl sm:text-5xl font-display uppercase tracking-wide text-white font-bold mb-3">
          {winnerName ? `${winnerName} Wins!` : 'Match Tied!'}
        </h1>

        <p className="text-base sm:text-lg text-emerald-200 font-semibold max-w-xl mx-auto mb-6">
          {resultSummary || 'Epic hand cricket clash concluded.'}
        </p>

        {/* Play Again & Home CTAs */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => {
              sound.playClick();
              navigate('/setup');
            }}
            className="px-6 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-black shadow-lg shadow-emerald-950/80 transition flex items-center space-x-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Play Again</span>
          </button>

          <Link
            to="/leaderboard"
            onClick={() => sound.playClick()}
            className="px-6 py-3 rounded-xl font-bold text-sm glass-panel hover:bg-emerald-800/40 border border-emerald-600/50 text-white transition flex items-center space-x-2"
          >
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>Leaderboard</span>
          </Link>

          <Link
            to="/"
            onClick={() => sound.playClick()}
            className="px-6 py-3 rounded-xl font-semibold text-sm glass-panel hover:bg-emerald-800/40 border border-emerald-800/40 text-slate-300 transition flex items-center space-x-2"
          >
            <Home className="w-4 h-4" />
            <span>Home</span>
          </Link>
        </div>
      </div>

      {/* Two-Innings Score Comparison Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
        {/* Innings 1 Card */}
        <div className="glass-panel rounded-2xl p-5 border border-emerald-800/40">
          <div className="flex items-center justify-between border-b border-emerald-800/40 pb-3 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">1st Innings</span>
            <span className="text-xs font-scoreboard text-slate-400">Overs: {inn1?.oversNotation || '0.0'}</span>
          </div>

          <div className="text-base font-bold text-white mb-1">
            {inn1?.battingPlayerName || 'Team 1'}
          </div>

          <div className="font-scoreboard text-4xl font-bold text-emerald-300 mb-2">
            {inn1?.totalRuns || 0} <span className="text-slate-500 text-2xl">/</span> {inn1?.wicketsLost || 0}
          </div>

          <div className="text-xs text-slate-400">
            Bowled by <strong className="text-white">{inn1?.bowlingPlayerName}</strong> ({inn1?.ballsFaced || 0} balls)
          </div>
        </div>

        {/* Innings 2 Card */}
        <div className="glass-panel rounded-2xl p-5 border border-emerald-800/40">
          <div className="flex items-center justify-between border-b border-emerald-800/40 pb-3 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400">2nd Innings (Chase)</span>
            <span className="text-xs font-scoreboard text-slate-400">Overs: {inn2?.oversNotation || '0.0'}</span>
          </div>

          <div className="text-base font-bold text-white mb-1">
            {inn2?.battingPlayerName || 'Team 2'}
          </div>

          <div className="font-scoreboard text-4xl font-bold text-amber-300 mb-2">
            {inn2?.totalRuns || 0} <span className="text-slate-500 text-2xl">/</span> {inn2?.wicketsLost || 0}
          </div>

          <div className="text-xs text-slate-400">
            Target was <strong className="text-amber-400 font-scoreboard font-bold">{inn2?.targetRuns || 0}</strong> ({inn2?.ballsFaced || 0} balls faced)
          </div>
        </div>
      </div>

      {/* Full Ball-by-Ball Scorecard Dropdown */}
      <div className="glass-panel rounded-2xl overflow-hidden mb-8 border border-emerald-800/40">
        <button
          onClick={() => setShowFullScorecard(!showFullScorecard)}
          className="w-full p-4 flex items-center justify-between text-sm font-bold uppercase tracking-wider text-white hover:bg-emerald-900/30 transition"
        >
          <span>Complete Ball-by-Ball Scorecard</span>
          {showFullScorecard ? <ChevronUp className="w-5 h-5 text-emerald-400" /> : <ChevronDown className="w-5 h-5" />}
        </button>

        {showFullScorecard && (
          <div className="p-4 pt-0 space-y-6">
            {[inn1, inn2].filter(Boolean).map((inn, idx) => (
              <div key={idx} className="border-t border-emerald-800/40 pt-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
                  Innings {inn.inningsNumber}: {inn.battingPlayerName} batting ({inn.totalRuns}/{inn.wicketsLost} in {inn.oversNotation} ov)
                </h4>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-emerald-900/60 text-slate-400 font-semibold uppercase tracking-wider">
                        <th className="py-2 px-3">Ball #</th>
                        <th className="py-2 px-3">Batter</th>
                        <th className="py-2 px-3">Bowler</th>
                        <th className="py-2 px-3">Outcome</th>
                        <th className="py-2 px-3">Commentary</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-emerald-950/80">
                      {inn.deliveries?.map((d, dIdx) => (
                        <tr key={dIdx} className={d.isWicket ? 'bg-red-950/20' : 'hover:bg-emerald-950/40'}>
                          <td className="py-2 px-3 font-scoreboard font-bold text-emerald-400">#{d.deliveryNumber}</td>
                          <td className="py-2 px-3 font-scoreboard font-bold text-white">{d.batterNumber}</td>
                          <td className="py-2 px-3 font-scoreboard font-bold text-slate-300">{d.opponentNumber}</td>
                          <td className="py-2 px-3">
                            {d.isWicket ? (
                              <span className="px-2 py-0.5 rounded font-bold bg-red-600/30 text-red-300 border border-red-500/50">
                                WICKET
                              </span>
                            ) : (
                              <span className="font-scoreboard font-bold text-emerald-300">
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
