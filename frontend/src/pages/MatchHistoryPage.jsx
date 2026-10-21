import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { sound } from '../utils/sound';
import { History, Swords, Calendar, Award, ExternalLink } from 'lucide-react';

export default function MatchHistoryPage() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadHistory() {
      try {
        const data = await api.getMyMatches(0, 30);
        setMatches(data);
      } catch (err) {
        setError(err.message || 'Failed to load match history.');
      } finally {
        setLoading(false);
      }
    }
    loadHistory();
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 sm:py-16">
      <div className="mb-8">
        <div className="inline-flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1">
          <History className="w-4 h-4" />
          <span>Personal Record</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-display uppercase tracking-wider text-white font-bold">
          Match History
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Review your past performances, scores, and match results
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-950/60 border border-red-800/60 text-red-200 text-xs">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center">
          <div className="animate-spin text-3xl mb-3">🏏</div>
          <p className="text-xs text-slate-400">Loading your match archives...</p>
        </div>
      ) : matches.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center">
          <Swords className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white mb-1">No Matches Found</h3>
          <p className="text-xs text-slate-400 mb-6">
            You haven't completed any recorded matches yet. Step onto the turf!
          </p>
          <Link
            to="/setup"
            onClick={() => sound.playClick()}
            className="inline-block px-6 py-2.5 rounded-xl font-bold text-xs bg-emerald-500 hover:bg-emerald-400 text-black transition"
          >
            Play First Match
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {matches.map((m) => {
            const isWin = m.result === 'WON';
            const isLoss = m.result === 'LOST';
            const isTie = m.result === 'TIED';

            const formattedDate = m.createdAt
              ? new Date(m.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })
              : 'Recent';

            return (
              <div
                key={m.matchId}
                className="glass-panel rounded-2xl p-4 sm:p-5 border border-emerald-800/40 hover:border-emerald-600/50 transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div className="flex items-center space-x-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl font-bold ${
                    isWin ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50' :
                    isLoss ? 'bg-red-500/20 text-red-300 border border-red-500/50' :
                    'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                  }`}>
                    {isWin ? 'W' : isLoss ? 'L' : 'T'}
                  </div>

                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-bold text-white">vs {m.opponentName}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-950 border border-emerald-800 text-emerald-300">
                        {m.formatType === 'OVERS' ? `${m.oversLimit} Ov` : `${m.wicketsLimit} Wkts`}
                      </span>
                    </div>

                    <div className="text-xs text-slate-400 mt-1 flex items-center space-x-2">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      <span>{formattedDate}</span>
                      <span>•</span>
                      <span className="text-slate-300">{m.resultSummary || 'Match Concluded'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-4">
                  <div className="text-right font-scoreboard">
                    <div className="text-base font-bold text-white">
                      You: <span className="text-emerald-400">{m.userScore}</span>/{m.userWickets} <span className="text-xs text-slate-400 font-normal">({m.userOvers} ov)</span>
                    </div>
                    <div className="text-xs text-slate-400">
                      Opp: {m.opponentScore}/{m.opponentWickets} ({m.opponentOvers} ov)
                    </div>
                  </div>

                  <Link
                    to={`/match/${m.matchId}/result`}
                    onClick={() => sound.playClick()}
                    className="p-2.5 rounded-xl glass-panel hover:bg-emerald-800/40 text-emerald-300 hover:text-white transition"
                    title="View Full Scorecard"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
