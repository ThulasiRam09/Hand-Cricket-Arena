import React, { useEffect, useState, useCallback } from 'react';
import { api } from '../services/api';
import { sound } from '../utils/sound';
import { Trophy, RefreshCw } from 'lucide-react';

const CATEGORIES = [
  { id: 'WINS', label: 'Most Wins' },
  { id: 'WIN_RATE', label: 'Win % (3+ Matches)' },
  { id: 'RUNS', label: 'Most Runs' },
  { id: 'WICKETS', label: 'Most Wickets' },
  { id: 'STREAK', label: 'Longest Streak' },
  { id: 'MATCHES', label: 'Most Played' },
];

export default function LeaderboardPage() {
  const [category, setCategory] = useState('WINS');
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchLeaderboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getLeaderboard(0, 50, category);
      setLeaderboard(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to fetch leaderboard data.');
      setLeaderboard([]);
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  const top3 = leaderboard.slice(0, 3);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400 mb-1">
            <Trophy className="w-4 h-4" />
            <span>Official Arena Rankings</span>
          </div>
          <h1 className="text-3xl font-display font-extrabold text-white">Leaderboard</h1>
        </div>
        <button
          type="button"
          onClick={() => { sound.playClick(); fetchLeaderboard(); }}
          className="neu-btn flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#00CFEA] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Category Tabs */}
      <div className="glass-panel rounded-2xl p-1.5 flex flex-wrap gap-1.5 text-xs font-bold">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => { sound.playClick(); setCategory(c.id); }}
            className={`px-3 py-2 rounded-xl transition cursor-pointer ${category === c.id ? 'bg-gradient-to-r from-[#FF7A1A]/25 to-[#00CFEA]/20 text-[#00CFEA] border border-[#00CFEA]/40' : 'text-slate-400 hover:text-white'}`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {error && <div className="p-3 rounded-2xl bg-red-950/60 border border-red-400/50 text-red-200 text-xs">{error}</div>}

      {loading ? (
        <div className="py-16 text-center text-xs text-slate-400">Loading rankings...</div>
      ) : leaderboard.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center space-y-2">
          <Trophy className="w-10 h-10 text-slate-500 mx-auto" />
          <p className="text-sm font-bold text-white">No Eligible Players Yet</p>
          <p className="text-xs text-slate-400">
            {category === 'WIN_RATE' ? 'Play at least 3 matches to qualify for the Win % ranking.' : 'Complete a match to claim the #1 spot!'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {top3.map((player, idx) => (
              <div key={player.userId || idx} className={`rounded-3xl p-5 text-center ${idx === 0 ? 'glass-panel-glow border-amber-400/60' : 'glass-panel'}`}>
                <div className="text-3xl mb-1">{idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'}</div>
                <div className="text-[10px] font-bold uppercase text-slate-400">Rank #{player.rank}</div>
                <div className="text-base font-bold text-white truncate my-1">{player.username}</div>
                <div className="font-scoreboard text-2xl font-bold text-[#00CFEA]">{player.matchesWon} Wins</div>
                <div className="text-xs font-scoreboard text-slate-300 mt-1">{player.winPercentage}% · {player.totalRuns} runs</div>
              </div>
            ))}
          </div>

          <div className="glass-panel rounded-3xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[#00CFEA] uppercase tracking-wider">
                  <th className="py-3 px-4 text-center">#</th>
                  <th className="py-3 px-4">Player</th>
                  <th className="py-3 px-4 text-center">Played</th>
                  <th className="py-3 px-4 text-center">Won</th>
                  <th className="py-3 px-4 text-center">Win %</th>
                  <th className="py-3 px-4 text-center">High</th>
                  <th className="py-3 px-4 text-right">Runs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-scoreboard text-sm">
                {leaderboard.map((p) => (
                  <tr key={p.userId} className="hover:bg-white/5 transition">
                    <td className="py-2.5 px-4 text-center font-bold">{p.rank <= 3 ? ['🥇', '🥈', '🥉'][p.rank - 1] : `#${p.rank}`}</td>
                    <td className="py-2.5 px-4 font-sans font-bold text-white">{p.username}</td>
                    <td className="py-2.5 px-4 text-center text-slate-300">{p.matchesPlayed}</td>
                    <td className="py-2.5 px-4 text-center font-bold text-cyan-300">{p.matchesWon}</td>
                    <td className="py-2.5 px-4 text-center font-bold text-[#00CFEA]">{p.winPercentage}%</td>
                    <td className="py-2.5 px-4 text-center text-amber-300">{p.highestScore}</td>
                    <td className="py-2.5 px-4 text-right font-bold text-white">{p.totalRuns}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
