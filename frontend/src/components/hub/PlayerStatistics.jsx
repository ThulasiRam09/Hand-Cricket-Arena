import React from 'react';
import { Swords, Trophy, TrendingUp, Flame } from 'lucide-react';

export default function PlayerStatistics({
  matchesPlayed = 0,
  matchesWon = 0,
  winRate = 0,
  highestScore = 0,
  matchesLost = 0,
  streak = 0,
  loading = false,
  isAuthenticated = false,
  isGuest = false,
}) {
  const items = [
    {
      label: 'Matches Played',
      value: matchesPlayed,
      sub: matchesPlayed > 0 ? `${matchesWon}W · ${matchesLost}L recorded` : 'Start your first innings',
      accent: 'var(--hub-text-primary)',
      borderTop: 'var(--hub-border-strong)',
      icon: Swords,
      iconClass: 'text-[#00C8D8]',
    },
    {
      label: 'Matches Won',
      value: matchesWon,
      sub: streak > 0 ? `Active streak: ${streak} win${streak === 1 ? '' : 's'}` : 'Build a winning streak',
      accent: 'var(--hub-cyan)',
      borderTop: 'var(--hub-cyan)',
      icon: Trophy,
      iconClass: 'text-[#00C8D8]',
    },
    {
      label: 'Win Rate',
      value: `${winRate}%`,
      sub: matchesPlayed > 0 ? 'Overall career ratio' : 'No completed battles yet',
      accent: 'var(--hub-orange)',
      borderTop: 'var(--hub-orange)',
      icon: TrendingUp,
      iconClass: 'text-[#FF8A1D]',
      progress: Number(winRate) || 0,
    },
    {
      label: 'Highest Score',
      value: highestScore,
      sub: highestScore >= 100 ? 'Century club member' : highestScore >= 50 ? 'Half-century scored' : 'Best single innings',
      accent: 'var(--hub-yellow)',
      borderTop: 'var(--hub-yellow)',
      icon: Flame,
      iconClass: 'text-[#FFC247]',
    },
  ];

  return (
    <section aria-label="Player statistics">
      <div className="hub-section-heading">
        <div>
          <span className="hub-eyebrow">Career Snapshot</span>
          <h2 className="hub-title">YOUR PERFORMANCE</h2>
        </div>
        {!isAuthenticated && (
          <span className="text-[11px] text-slate-400">
            {isGuest ? 'Device-local guest stats' : 'Sign in to track cloud stats across devices'}
          </span>
        )}
      </div>

      <div className="hub-section-row">
        {items.map(({ label, value, sub, accent, borderTop, icon: Icon, iconClass, progress }) => (
          <div
            key={label}
            className="hub-stat-item hub-stat-card"
            style={{ borderTop: `2px solid ${borderTop}` }}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-slate-400">
                {label}
              </span>
              <Icon className={`w-4 h-4 shrink-0 ${iconClass}`} />
            </div>

            {loading ? (
              <div className="h-9 w-20 hub-skeleton my-1" />
            ) : (
              <div className="hub-stat-value" style={{ color: accent }}>
                {value}
              </div>
            )}

            {progress != null && (
              <div className="h-1.5 rounded-full bg-[#0D171C] border border-[#29404B] overflow-hidden mt-2.5">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(0, Math.min(100, progress))}%`,
                    background: 'linear-gradient(90deg, #FF8A1D, #00C8D8)',
                  }}
                />
              </div>
            )}

            <div className="text-[11px] text-slate-400 mt-1.5">{sub}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
