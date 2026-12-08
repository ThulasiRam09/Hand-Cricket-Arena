import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { guestStorage } from '../services/guestStorage';
import { sound } from '../utils/sound';
import { History, Swords, Calendar, Award, ExternalLink, Globe, Smartphone, ArrowRight } from 'lucide-react';

export default function MatchHistoryPage() {
  const { isGuest } = useAuth();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadHistory() {
      if (isGuest) {
        const localMatches = guestStorage.getMatches();
        setMatches(localMatches);
        setLoading(false);
      } else {
        try {
          const data = await api.getMyMatches(0, 30);
          setMatches(Array.isArray(data) ? data : []);
        } catch (err) {
          setError(err.message || 'Failed to load match history.');
          setMatches([]);
        } finally {
          setLoading(false);
        }
      }
    }
    loadHistory();
  }, [isGuest]);

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 sm:py-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-sky-400 mb-1">
            <History className="w-4 h-4 text-orange-400" />
            <span>Player Records & Archives</span>
            {isGuest ? (
              <span className="px-2 py-0.5 rounded-full bg-orange-950/80 border border-orange-500/50 text-[10px] text-orange-300 font-bold">
                📱 Device-Only Archive
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-blue-950/80 border border-blue-500/50 text-[10px] text-sky-300 font-bold">
                ☁️ Cloud Synced
              </span>
            )}
          </div>
          <h1 className="text-3xl sm:text-4xl font-display uppercase tracking-wider text-white font-bold">
            Match History
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Review your past scores, dismissal patterns, and match outcomes
          </p>
        </div>

        <Link
          to="/setup"
          onClick={() => sound.playClick()}
          className="px-5 py-2.5 rounded-xl font-bold text-xs bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-slate-950 shadow-md transition-all hover:scale-105 active:scale-95 flex items-center justify-center space-x-2 shrink-0"
        >
          <Swords className="w-4 h-4" />
          <span>Play Next Match</span>
        </Link>
      </div>

      {isGuest && (
        <div className="mb-6 p-4 rounded-2xl bg-blue-950/40 border border-blue-900/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-300">
          <div>
            <strong className="text-orange-400">Guest Match History:</strong> These records are stored in this browser only.
          </div>
          <Link
            to="/register"
            onClick={() => sound.playClick()}
            className="text-sky-300 hover:text-white font-bold flex items-center space-x-1 shrink-0"
          >
            <span>Register to sync across devices</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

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
        <div className="glass-panel rounded-3xl p-12 text-center border border-blue-900/40">
          <div className="w-16 h-16 rounded-2xl bg-blue-950/60 border border-blue-800/50 flex items-center justify-center text-3xl mx-auto mb-3">
            🏏
          </div>
          <h3 className="text-lg font-bold text-white mb-1">No Recorded Matches Yet</h3>
          <p className="text-xs text-slate-400 mb-6 max-w-sm mx-auto">
            You haven't completed any recorded matches on this {isGuest ? 'device' : 'account'} yet. Step onto the arena turf!
          </p>
          <Link
            to="/setup"
            onClick={() => sound.playClick()}
            className="inline-block px-6 py-3 rounded-xl font-bold text-xs bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 shadow-lg hover:scale-105 transition"
          >
            Play Your First Match
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {matches.map((m, idx) => {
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
                key={m.matchId || idx}
                className="glass-panel rounded-2xl p-4 sm:p-5 border border-blue-900/50 hover:border-sky-500/50 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div className="flex items-center space-x-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl font-bold font-scoreboard shadow-md shrink-0 ${
                    isWin ? 'bg-gradient-to-br from-sky-600/30 to-blue-600/30 text-sky-300 border border-sky-400/50' :
                    isLoss ? 'bg-gradient-to-br from-red-600/30 to-rose-600/30 text-red-300 border border-red-500/50' :
                    'bg-gradient-to-br from-amber-600/30 to-orange-600/30 text-amber-300 border border-amber-500/50'
                  }`}>
                    {isWin ? 'W' : isLoss ? 'L' : 'T'}
                  </div>

                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-bold text-white">vs {m.opponentName}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-950 border border-blue-800 text-sky-300">
                        {m.formatType === 'OVERS' ? `${m.oversLimit} Ov` : `${m.wicketsLimit} Wkts`}
                      </span>
                    </div>

                    <div className="text-xs text-slate-400 mt-1 flex flex-wrap items-center gap-2">
                      <span className="flex items-center space-x-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        <span>{formattedDate}</span>
                      </span>
                      <span>•</span>
                      <span className="text-slate-300 font-medium">{m.resultSummary || 'Match Concluded'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-4">
                  <div className="text-right font-scoreboard">
                    <div className="text-base font-bold text-white">
                      You: <span className="text-sky-300">{m.userScore}</span>/{m.userWickets} <span className="text-xs text-slate-400 font-normal">({m.userOvers || '0.0'} ov)</span>
                    </div>
                    <div className="text-xs text-slate-400">
                      Opp: {m.opponentScore}/{m.opponentWickets} ({m.opponentOvers || '0.0'} ov)
                    </div>
                  </div>

                  {m.matchId && !m.isGuestMatch && (
                    <Link
                      to={`/match/${m.matchId}/result`}
                      onClick={() => sound.playClick()}
                      className="p-2.5 rounded-xl glass-panel hover:bg-blue-900/40 text-sky-300 hover:text-white transition"
                      title="View Full Scorecard"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
