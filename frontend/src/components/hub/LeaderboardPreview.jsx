import React from 'react';
import { Link } from 'react-router-dom';
import { Trophy, ArrowRight } from 'lucide-react';

export default function LeaderboardPreview({ players = [], loading = false }) {
  return (
    <div className="hub-panel p-5 flex flex-col justify-between gap-4 h-full">
      <div className="space-y-3.5">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
          <div>
            <span className="hub-eyebrow">Global Standings</span>
            <h2 className="hub-title flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#FFC247]" />
              <span>TOP PLAYERS</span>
            </h2>
          </div>
        </div>

        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 w-full hub-skeleton" />
            ))}
          </div>
        ) : players.length === 0 ? (
          <div className="rounded-xl p-7 bg-[#0D171C]/65 border border-dashed border-[#29404B] text-center space-y-2">
            <Trophy className="w-7 h-7 text-[#FFC247]/60 mx-auto" />
            <p className="text-sm font-bold text-white">Leaderboard awaiting champions</p>
            <p className="text-xs text-slate-400">
              Play matches while signed in to claim a spot in the top 5 rankings.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {players.map((p, idx) => {
              const rank = p.rank || idx + 1;
              const name = p.displayName || p.username || 'Player';
              const initials = name.slice(0, 2).toUpperCase();
              const rankClass =
                rank === 1
                  ? 'hub-rank-badge hub-rank-1'
                  : rank === 2
                    ? 'hub-rank-badge hub-rank-2'
                    : rank === 3
                      ? 'hub-rank-badge hub-rank-3'
                      : 'hub-rank-badge';

              return (
                <div key={p.userId || rank} className="hub-lb-row">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={rankClass}>{rank}</span>
                    <div className="w-8 h-8 rounded-lg overflow-hidden border border-[#29404B] bg-[#172630] flex items-center justify-center text-[11px] font-extrabold text-[#00C8D8] shrink-0">
                      {p.avatarUrl && p.avatarUrl.startsWith('http') ? (
                        <img src={p.avatarUrl} alt={name} className="w-full h-full object-cover" />
                      ) : (
                        initials
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-white truncate">{name}</div>
                      <div className="text-[10px] text-slate-400 font-semibold">@{p.username}</div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 font-scoreboard">
                    <div className="text-sm font-extrabold text-[#FF8A1D] leading-tight">
                      {p.matchesWon ?? 0} Wins
                    </div>
                    <div className="text-[10px] font-bold text-[#00C8D8]">
                      {p.winPercentage ?? 0}% WR
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Link to="/leaderboard" className="hub-link-btn w-full justify-center">
        <span>View Full Leaderboard</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
}
