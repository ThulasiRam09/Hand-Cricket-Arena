import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { guestStorage } from '../services/guestStorage';
import { sound } from '../utils/sound';
import { History, Swords, Calendar, ExternalLink, ChevronLeft, ChevronRight } from 'lucide-react';

export default function MatchHistoryPage() {
  const { isGuest, isAuthenticated } = useAuth();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const [filters, setFilters] = useState({ mode: 'ALL', result: 'ALL', format: 'ALL' });

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    if (isGuest || !isAuthenticated) {
      let local = guestStorage.getMatches();
      if (filters.result !== 'ALL') local = local.filter((m) => m.result === filters.result);
      if (filters.format !== 'ALL') local = local.filter((m) => m.formatType === filters.format);
      setMatches(local);
      setLoading(false);
      return;
    }
    try {
      const data = await api.getHistory(page, 10, filters);
      setMatches(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to load match history.');
      setMatches([]);
    } finally {
      setLoading(false);
    }
  }, [isGuest, isAuthenticated, page, filters]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#00CFEA] mb-1">
            <History className="w-4 h-4" />
            <span>{isGuest ? 'Device-Only Archive' : 'Cloud Synced History'}</span>
          </div>
          <h1 className="text-3xl font-display font-extrabold text-white">Match History</h1>
        </div>
        <Link to="/ai-arena" className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#FF7A1A] to-[#F05A00] text-xs font-extrabold text-slate-950 flex items-center gap-2 self-start">
          <Swords className="w-4 h-4" />
          <span>New Match</span>
        </Link>
      </div>

      {/* Filters */}
      <div className="glass-panel rounded-2xl p-3 flex flex-wrap gap-2 text-xs">
        <select
          value={filters.mode}
          onChange={(e) => { setPage(0); setFilters((f) => ({ ...f, mode: e.target.value })); }}
          className="arena-input px-3 py-2 rounded-xl"
          aria-label="Filter by mode"
        >
          <option value="ALL">All Modes</option>
          <option value="COMPUTER">AI Matches</option>
          <option value="MULTIPLAYER">Friend Matches</option>
        </select>
        <select
          value={filters.result}
          onChange={(e) => { setPage(0); setFilters((f) => ({ ...f, result: e.target.value })); }}
          className="arena-input px-3 py-2 rounded-xl"
          aria-label="Filter by result"
        >
          <option value="ALL">All Results</option>
          <option value="WON">Wins</option>
          <option value="LOST">Losses</option>
          <option value="TIED">Ties</option>
        </select>
        <select
          value={filters.format}
          onChange={(e) => { setPage(0); setFilters((f) => ({ ...f, format: e.target.value })); }}
          className="arena-input px-3 py-2 rounded-xl"
          aria-label="Filter by format"
        >
          <option value="ALL">All Formats</option>
          <option value="OVERS">Overs</option>
          <option value="WICKETS">Wickets</option>
        </select>
      </div>

      {error && <div className="p-3 rounded-2xl bg-red-950/60 border border-red-400/50 text-red-200 text-xs">{error}</div>}

      {loading ? (
        <div className="py-16 text-center text-xs text-slate-400">Loading matches...</div>
      ) : matches.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center space-y-3">
          <p className="text-sm font-bold text-white">No matching records found</p>
          <p className="text-xs text-slate-400">Adjust your filters or play a new match to build your history.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {matches.map((m, idx) => {
            const badge =
              m.result === 'WON' ? 'bg-[#00CFEA]/20 border-[#00CFEA]/50 text-[#00CFEA]'
                : m.result === 'LOST' ? 'bg-red-500/20 border-red-400/50 text-red-300'
                  : 'bg-amber-500/20 border-amber-400/50 text-amber-300';
            return (
              <div key={m.matchId || idx} className="glass-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center font-scoreboard font-bold text-lg shrink-0 ${badge}`}>
                    {m.result === 'WON' ? 'W' : m.result === 'LOST' ? 'L' : 'T'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">vs {m.opponentName}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-cyan-300">
                        {m.formatType === 'OVERS' ? `${m.oversLimit} Ov` : `${m.wicketsLimit} Wkts`}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                      <Calendar className="w-3 h-3" />
                      <span>{m.createdAt ? new Date(m.createdAt).toLocaleDateString() : 'Recent'}</span>
                      <span>·</span>
                      <span className="text-slate-300">{m.resultSummary}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-4 font-scoreboard">
                  <div className="text-right">
                    <div className="text-sm font-bold text-[#00CFEA]">You {m.userScore}/{m.userWickets} <span className="text-slate-400 font-normal">({m.userOvers})</span></div>
                    <div className="text-[11px] text-slate-400">Opp {m.opponentScore}/{m.opponentWickets}</div>
                  </div>
                  {m.matchId && !m.isGuestMatch && (
                    <Link to={`/match/${m.matchId}/result`} onClick={() => sound.playClick()} className="neu-btn p-2.5 rounded-xl text-cyan-300" title="Scorecard">
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!isGuest && isAuthenticated && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button type="button" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))} className="neu-btn px-3 py-2 rounded-xl text-xs font-bold disabled:opacity-40 cursor-pointer flex items-center gap-1">
            <ChevronLeft className="w-4 h-4" /> Prev
          </button>
          <span className="text-xs text-slate-400 font-scoreboard">Page {page + 1}</span>
          <button type="button" disabled={matches.length < 10} onClick={() => setPage((p) => p + 1)} className="neu-btn px-3 py-2 rounded-xl text-xs font-bold disabled:opacity-40 cursor-pointer flex items-center gap-1">
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
