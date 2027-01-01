import React from 'react';
import { Link } from 'react-router-dom';
import { Flame, Shield, Trophy, Swords } from 'lucide-react';

export default function WelcomeStrip({
  playerName = 'Challenger',
  avatarUrl,
  isAuthenticated = false,
  isGuest = false,
  level = 1,
  matchesPlayed = 0,
  winRate = 0,
  streak = 0,
}) {
  const initials = (playerName || 'C')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <section className="hub-welcome-strip" aria-label="Player welcome strip">
      {/* LEFT: Player Welcome & Identity */}
      <div className="relative z-10 flex items-center gap-3.5 min-w-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span
              className={`w-2 h-2 rounded-full shrink-0 hub-pulse-dot ${
                isAuthenticated ? 'bg-[#00C8D8]' : isGuest ? 'bg-[#FF8A1D]' : 'bg-[#FFC247]'
              }`}
              aria-hidden="true"
            />
            <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#00C8D8]">
              {isAuthenticated
                ? 'Online · Ready for Match'
                : isGuest
                  ? 'Guest Session · AI Arena Active'
                  : 'Cricket Gaming Hub'}
            </span>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold uppercase tracking-wide text-white truncate">
            GOOD TO SEE YOU,{' '}
            <span className="text-[#FF8A1D]">{playerName}</span>
          </h1>
          <p className="text-xs text-slate-300 mt-0.5">
            Your next innings starts here.
          </p>
        </div>
      </div>

      {/* RIGHT: Compact Stats + Avatar / Auth CTA */}
      <div className="relative z-10 flex flex-wrap items-center gap-2 sm:gap-2.5">
        <div className="hub-welcome-chip">
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <Shield className="w-2.5 h-2.5 text-[#FFC247]" /> Level
          </span>
          <span className="font-scoreboard text-base font-extrabold text-[#FFC247] leading-tight">
            LVL {level}
          </span>
        </div>

        <div className="hub-welcome-chip">
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <Swords className="w-2.5 h-2.5 text-[#00C8D8]" /> Matches
          </span>
          <span className="font-scoreboard text-base font-extrabold text-white leading-tight">
            {matchesPlayed}
          </span>
        </div>

        <div className="hub-welcome-chip">
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <Trophy className="w-2.5 h-2.5 text-[#00C8D8]" /> Win %
          </span>
          <span className="font-scoreboard text-base font-extrabold text-[#00C8D8] leading-tight">
            {winRate}%
          </span>
        </div>

        <div className="hub-welcome-chip">
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <Flame className="w-2.5 h-2.5 text-[#FF8A1D]" /> Streak
          </span>
          <span className="font-scoreboard text-base font-extrabold text-[#FF8A1D] leading-tight">
            {streak}
          </span>
        </div>

        {isAuthenticated ? (
          <Link
            to="/profile"
            aria-label="View player profile"
            className="w-11 h-11 rounded-xl overflow-hidden border-2 border-[#00C8D8]/60 bg-[#0D171C] flex items-center justify-center font-extrabold text-sm text-[#00C8D8] hover:border-[#FF8A1D] transition shrink-0"
          >
            {avatarUrl && avatarUrl.startsWith('http') ? (
              <img src={avatarUrl} alt={playerName} className="w-full h-full object-cover" />
            ) : (
              <span>{avatarUrl || initials}</span>
            )}
          </Link>
        ) : (
          <div className="flex items-center gap-1.5">
            <Link
              to="/login"
              className="px-3 py-2 rounded-lg text-[11px] font-bold border border-[#29404B] bg-[#0D171C] text-white hover:border-[#00C8D8] transition hub-btn-press"
            >
              Sign In
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
