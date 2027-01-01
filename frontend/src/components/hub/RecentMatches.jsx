import React from 'react';
import { Link } from 'react-router-dom';
import { History, ArrowRight, Bot, Users, Play } from 'lucide-react';

function formatShortDate(raw) {
  if (!raw) return '';
  try {
    return new Date(raw).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch (_) {
    return '';
  }
}

export default function RecentMatches({
  matches = [],
  loading = false,
  isAuthenticated = false,
  isGuest = false,
  onPlayNow,
}) {
  return (
    <div className="hub-panel p-5 flex flex-col justify-between gap-4 h-full">
      <div className="space-y-3.5">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
          <div>
            <span className="hub-eyebrow">Match Log</span>
            <h2 className="hub-title flex items-center gap-2">
              <History className="w-4 h-4 text-[#FF8A1D]" />
              <span>RECENT BATTLES</span>
            </h2>
          </div>
          {(isAuthenticated || isGuest) && matches.length > 0 && (
            <Link to="/history" className="hub-link-btn">
              <span>View Match History</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 w-full hub-skeleton" />
            ))}
          </div>
        ) : matches.length === 0 ? (
          <div className="rounded-xl p-7 bg-[#0D171C]/65 border border-dashed border-[#29404B] text-center space-y-3">
            <p className="text-sm font-bold text-white">No battles recorded yet</p>
            <p className="text-xs text-slate-400 max-w-xs mx-auto">
              Complete a match against AI or challenge a friend to see your full result log here.
            </p>
            <button
              type="button"
              onClick={onPlayNow}
              className="hub-mode-cta-ai cursor-pointer hub-btn-press"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play Now</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {matches.map((m) => {
              const isWin = m.result === 'WON';
              const isLoss = m.result === 'LOST';
              const isAI = m.matchMode === 'COMPUTER'
                || (m.opponentName || '').toLowerCase().includes('ai')
                || (m.opponentName || '').toLowerCase().includes('computer');
              const rowAccent = isWin ? 'hub-match-win' : isLoss ? 'hub-match-loss' : 'hub-match-tie';
              const badgeStyle = isWin
                ? 'bg-[#00C8D8]/18 border-[#00C8D8]/50 text-[#00C8D8]'
                : isLoss
                  ? 'bg-red-500/18 border-red-400/50 text-red-300'
                  : 'bg-[#FFC247]/18 border-[#FFC247]/50 text-[#FFC247]';

              return (
                <Link
                  key={m.matchId}
                  to={`/match/${m.matchId}/result`}
                  className={`hub-match-row ${rowAccent}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`px-2 py-1 rounded-md text-[10px] font-extrabold uppercase tracking-wider border shrink-0 ${badgeStyle}`}>
                      {isWin ? 'WIN' : isLoss ? 'LOSS' : 'TIE'}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">
                        vs {m.opponentName || 'Opponent'}
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 font-semibold">
                        <span className="inline-flex items-center gap-1">
                          {isAI ? <Bot className="w-3 h-3 text-[#FF8A1D]" /> : <Users className="w-3 h-3 text-[#00C8D8]" />}
                          {isAI ? 'AI Arena' : 'Friends'}
                        </span>
                        {m.createdAt && (
                          <>
                            <span>·</span>
                            <span>{formatShortDate(m.createdAt)}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 font-scoreboard">
                    <div className="text-sm sm:text-base font-extrabold text-white leading-tight">
                      <span className="text-[#FF8A1D]">{m.userScore ?? 0}/{m.userWickets ?? 0}</span>
                      <span className="text-slate-500 mx-1 text-xs">vs</span>
                      <span className="text-[#00C8D8]">{m.opponentScore ?? 0}/{m.opponentWickets ?? 0}</span>
                    </div>
                    {m.userOvers && (
                      <div className="text-[10px] text-slate-400 font-semibold">{m.userOvers} ov</div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px]">
        <span className="text-slate-400">
          {matches.length > 0 ? `Showing latest ${matches.length} match${matches.length === 1 ? '' : 'es'}` : 'Ready when you are'}
        </span>
        <Link to="/history" className="font-bold text-[#00C8D8] hover:underline">
          View Match History →
        </Link>
      </div>
    </div>
  );
}
