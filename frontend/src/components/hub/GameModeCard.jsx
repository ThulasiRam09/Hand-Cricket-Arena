import React from 'react';
import { Bot, Users, ArrowRight, CheckCircle2 } from 'lucide-react';

function AIArtworkSvg() {
  return (
    <svg viewBox="0 0 110 88" className="w-24 h-20 sm:w-28 sm:h-22 shrink-0 opacity-90" aria-hidden="true">
      <circle cx="76" cy="24" r="14" fill="rgba(255,138,29,0.18)" stroke="#FF8A1D" strokeWidth="1.5" strokeDasharray="3 3" />
      <path d="M18 70 Q52 22 92 42" fill="none" stroke="#FF8A1D" strokeWidth="2" strokeLinecap="round" strokeDasharray="5 4" opacity="0.8" />
      <path d="M22 76 L62 28" stroke="#FF8A1D" strokeWidth="7" strokeLinecap="round" />
      <path d="M58 26 L70 12" stroke="#FFC247" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="76" cy="24" r="6" fill="#FF8A1D" />
      <circle cx="44" cy="52" r="2.5" fill="#FFC247" />
      <circle cx="88" cy="60" r="2.5" fill="#FF8A1D" opacity="0.7" />
    </svg>
  );
}

function FriendsArtworkSvg() {
  return (
    <svg viewBox="0 0 110 88" className="w-24 h-20 sm:w-28 sm:h-22 shrink-0 opacity-90" aria-hidden="true">
      <path d="M26 68 L62 24" stroke="#00C8D8" strokeWidth="6" strokeLinecap="round" />
      <path d="M84 68 L48 24" stroke="#FF8A1D" strokeWidth="6" strokeLinecap="round" />
      <circle cx="55" cy="40" r="13" fill="rgba(0,200,216,0.16)" stroke="#00C8D8" strokeWidth="1.6" />
      <circle cx="55" cy="40" r="5" fill="#00C8D8" />
      <path d="M33 22 C44 10, 66 10, 77 22" fill="none" stroke="#00C8D8" strokeWidth="1.6" strokeLinecap="round" opacity="0.75" />
      <path d="M24 14 C40 0, 70 0, 86 14" fill="none" stroke="#00C8D8" strokeWidth="1.3" strokeLinecap="round" strokeDasharray="3 3" opacity="0.5" />
    </svg>
  );
}

export default function GameModeCard({
  variant = 'ai', // 'ai' | 'friends'
  title,
  description,
  features = [],
  ctaLabel,
  badge,
  onSelect,
}) {
  const isAI = variant === 'ai';
  const Icon = isAI ? Bot : Users;

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect?.();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={handleKeyDown}
      className={`hub-battle-card ${isAI ? 'hub-mode-ai' : 'hub-mode-friends'}`}
    >
      {/* Top Content Row */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
              isAI
                ? 'bg-[#FF8A1D]/18 border-[#FF8A1D]/55 text-[#FF8A1D]'
                : 'bg-[#00C8D8]/18 border-[#00C8D8]/55 text-[#00C8D8]'
            }`}>
              <Icon className="w-5 h-5" />
            </span>
            {badge && (
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${
                isAI
                  ? 'bg-[#FF8A1D]/15 border-[#FF8A1D]/45 text-[#FF8A1D]'
                  : 'bg-[#00C8D8]/15 border-[#00C8D8]/45 text-[#00C8D8]'
              }`}>
                {badge}
              </span>
            )}
          </div>

          <h3 className="font-display text-2xl font-extrabold text-white tracking-tight">
            {title}
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-md">
            {description}
          </p>
        </div>

        <div className="hidden sm:block">
          {isAI ? <AIArtworkSvg /> : <FriendsArtworkSvg />}
        </div>
      </div>

      {/* Feature List & Action Row */}
      <div className="space-y-3.5 pt-3 border-t border-white/10">
        <div className="flex flex-wrap gap-2">
          {features.map((feat) => (
            <span
              key={feat}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#0D171C]/75 border border-[#29404B] text-slate-200"
            >
              <CheckCircle2 className={`w-3 h-3 shrink-0 ${isAI ? 'text-[#FF8A1D]' : 'text-[#00C8D8]'}`} />
              <span>{feat}</span>
            </span>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className={isAI ? 'hub-mode-cta-ai' : 'hub-mode-cta-friends'}>
            <span>{ctaLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </span>
        </div>
      </div>
    </div>
  );
}
