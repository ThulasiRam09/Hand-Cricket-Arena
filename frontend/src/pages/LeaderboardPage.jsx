import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { sound } from '../utils/sound';
import { Trophy, Medal, Award, Flame, TrendingUp, RefreshCw } from 'lucide-react';

export default function LeaderboardPage() {
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchLeaderboard = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getLeaderboard(0, 50);
      setLeaderboard(data);
    } catch (err) {
      setError(err.message || 'Failed to fetch leaderboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const top3 = leaderboard.slice(0, 3);
  const rest = leaderboard.slice(3);

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 sm:py-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-10 text-center sm:text-left">
        <div>
          <div className="inline-flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-amber-400 mb-1">
            <Trophy className="w-4 h-4" />
            <span>Official Arena Rankings</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-display uppercase tracking-wider text-white font-bold">
            Player Leaderboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Server-verified statistics based on matches won and total runs scored
          </p>
        </div>

        <button
          onClick={() => { sound.playClick(); fetchLeaderboard(); }}
          className="flex items-center space-x-2 px-4 py-2 rounded-xl glass-panel hover:bg-emerald-800/40 border border-emerald-700/50 text-xs font-bold text-emerald-300 transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Table</span>
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-950/60 border border-red-800/60 text-red-200 text-xs">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center">
          <div className="animate-spin text-3xl mb-3">🏏</div>
          <p className="text-xs text-slate-400">Loading championship rankings...</p>
        </div>
      ) : leaderboard.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center">
          <Trophy className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white mb-1">No Ranked Matches Yet</h3>
          <p className="text-xs text-slate-400">
            Play against the computer or challenge a friend to claim the #1 spot!
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Top 3 Podium Cards */}
          {top3.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {top3.map((player, idx) => {
                const isGold = idx === 0;
                const isSilver = idx === 1;
                const isBronze = idx === 2;

                return (
                  <div
                    key={player.userId}
                    className={`rounded-3xl p-5 text-center relative border transition-transform hover:-translate-y-1 ${
                      isGold
                        ? 'glass-panel-glow border-amber-400/60 bg-gradient-to-b from-amber-950/40 to-emerald-950/60'
                        : isSilver
                          ? 'glass-panel border-slate-400/50 bg-slate-900/40'
                          : 'glass-panel border-amber-700/50 bg-amber-950/20'
                    }`}
                  >
                    <div className="w-12 h-12 rounded-2xl mx-auto mb-3 flex items-center justify-center text-2xl shadow-lg">
                      {isGold ? '🥇' : isSilver ? '🥈' : '🥉'}
                    </div>

                    <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                      Rank #{player.rank}
                    </div>
                    <div className="text-base font-bold text-white truncate my-1">
                      {player.username}
                    </div>

                    <div className="font-scoreboard text-2xl font-bold text-emerald-400">
                      {player.matchesWon} <span className="text-xs text-slate-400 font-normal">Wins</span>
                    </div>

                    <div className="flex justify-center space-x-3 text-xs text-slate-300 mt-2 pt-2 border-t border-emerald-900/60 font-scoreboard">
                      <span>Win Rate: <strong className="text-amber-300">{player.winPercentage}%</strong></span>
                      <span>•</span>
                      <span>Total: <strong className="text-white">{player.totalRuns}</strong></span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Full Leaderboard Table */}
          <div className="glass-panel rounded-3xl overflow-hidden border border-emerald-800/40">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-emerald-800/50 bg-emerald-950/80 text-emerald-300 font-semibold uppercase tracking-wider">
                    <th className="py-3.5 px-4 text-center">Rank</th>
                    <th className="py-3.5 px-4">Player</th>
                    <th className="py-3.5 px-4 text-center">Played</th>
                    <th className="py-3.5 px-4 text-center">Won</th>
                    <th className="py-3.5 px-4 text-center">Lost</th>
                    <th className="py-3.5 px-4 text-center">Tied</th>
                    <th className="py-3.5 px-4 text-center">Win %</th>
                    <th className="py-3.5 px-4 text-center">High Score</th>
                    <th className="py-3.5 px-4 text-right">Total Runs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-950/80 font-scoreboard text-sm">
                  {leaderboard.map((player) => (
                    <tr key={player.userId} className="hover:bg-emerald-950/40 transition">
                      <td className="py-3 px-4 text-center font-bold">
                        {player.rank === 1 ? '🥇' : player.rank === 2 ? '🥈' : player.rank === 3 ? '🥉' : `#${player.rank}`}
                      </td>
                      <td className="py-3 px-4 font-sans font-bold text-white truncate max-w-[150px]">
                        {player.username}
                      </td>
                      <td className="py-3 px-4 text-center text-slate-300">{player.matchesPlayed}</td>
                      <td className="py-3 px-4 text-center font-bold text-emerald-400">{player.matchesWon}</td>
                      <td className="py-3 px-4 text-center text-slate-400">{player.matchesLost}</td>
                      <td className="py-3 px-4 text-center text-slate-400">{player.matchesTied}</td>
                      <td className="py-3 px-4 text-center font-bold text-amber-300">{player.winPercentage}%</td>
                      <td className="py-3 px-4 text-center font-bold text-emerald-300">{player.highestScore}</td>
                      <td className="py-3 px-4 text-right font-bold text-white">{player.totalRuns}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
