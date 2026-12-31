import React from 'react';
import { motion } from 'framer-motion';

const NUMBER_THEMES = {
  1: { tag: 'SINGLE', tier: 'standard', motif: 'bat' },
  2: { tag: 'DOUBLE', tier: 'standard', motif: 'arrows' },
  3: { tag: 'TRIPLE', tier: 'standard', motif: 'stumps' },
  4: { tag: 'FOUR!', tier: 'boundary', motif: 'ball' },
  5: { tag: 'BLITZ 5', tier: 'power', motif: 'bolt' },
  6: { tag: 'SIXER!', tier: 'maximum', motif: 'flameBall' },
  7: { tag: 'LUCKY 7', tier: 'power', motif: 'diamond' },
  8: { tag: 'POWER 8', tier: 'power', motif: 'stars' },
  9: { tag: 'ROCKET 9', tier: 'power', motif: 'rocket' },
  10: { tag: 'MAX 10!', tier: 'mega', motif: 'crownBats' },
};

function NumberMotifSvg({ motif, className = 'w-5 h-5' }) {
  switch (motif) {
    case 'bat':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M18.5 3.5L20.5 5.5L15.5 10.5L13.5 8.5L18.5 3.5Z" fill="currentColor" opacity="0.85" />
          <path d="M13.2 8.8L15.2 10.8L7.4 19.8C6.6 20.6 5.3 20.6 4.5 19.8L4.2 19.5C3.4 18.7 3.4 17.4 4.2 16.6L13.2 8.8Z" stroke="currentColor" strokeWidth="1.8" fill="currentColor" fillOpacity="0.25" />
        </svg>
      );
    case 'arrows':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4 9H18L14.5 5.5M20 15H6L9.5 18.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'stumps':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M7 6V20M12 6V20M17 6V20M6 5H11M13 5H18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'ball':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2" fill="currentColor" fillOpacity="0.22" />
          <path d="M7.5 6.5C10.5 9.5 10.5 14.5 7.5 17.5M16.5 6.5C13.5 9.5 13.5 14.5 16.5 17.5" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2 1.5" />
        </svg>
      );
    case 'bolt':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M13 2L4.5 13.5H11.5L10.5 22L19.5 10.5H12.5L13 2Z" stroke="currentColor" strokeWidth="1.8" fill="currentColor" fillOpacity="0.3" strokeLinejoin="round" />
        </svg>
      );
    case 'flameBall':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M3 18C6 14 9 12 13 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="2 2" />
          <path d="M14.5 4.5C15 7 13 8 13.5 10C11.5 9 10.5 11 11 13C9 12.5 8.5 15 10 17C12.5 19.5 17.5 19 19.5 15.5C21 12.5 19 7.5 14.5 4.5Z" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.7" />
          <circle cx="15.5" cy="13.5" r="3" fill="currentColor" />
        </svg>
      );
    case 'diamond':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 3L20 12L12 21L4 12L12 3Z" stroke="currentColor" strokeWidth="1.9" fill="currentColor" fillOpacity="0.25" />
          <circle cx="12" cy="12" r="2.3" fill="currentColor" />
        </svg>
      );
    case 'stars':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 3L14.1 8.4L20 9L15.5 12.8L16.9 18.5L12 15.4L7.1 18.5L8.5 12.8L4 9L9.9 8.4L12 3Z" stroke="currentColor" strokeWidth="1.7" fill="currentColor" fillOpacity="0.28" />
        </svg>
      );
    case 'rocket':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4.5 19.5C6.5 17.5 8.5 17 10 17M14.5 4.5C18 4 20 6 19.5 9.5C19 13 15.5 16.5 12 17.5L6.5 12C7.5 8.5 11 5 14.5 4.5Z" stroke="currentColor" strokeWidth="1.8" fill="currentColor" fillOpacity="0.24" strokeLinecap="round" />
          <circle cx="14.5" cy="9.5" r="1.6" fill="currentColor" />
        </svg>
      );
    case 'crownBats':
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4 9L7.5 12L12 6L16.5 12L20 9L18.5 17H5.5L4 9Z" stroke="currentColor" strokeWidth="1.8" fill="currentColor" fillOpacity="0.35" strokeLinejoin="round" />
          <path d="M6 20H18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}

/**
 * Custom Sports Broadcast Number Graphic & Animation for numbers 1..10.
 * Used on Keypad tiles ("keypad" variant) and Delivery Clash Cards ("reveal" variant).
 */
export default function CricketNumberGraphic({
  number,
  variant = 'keypad', // 'keypad' | 'reveal'
  tone = 'batter', // 'batter' | 'bowler' | 'wicket'
  selected = false,
  role = 'BATTING',
}) {
  const num = Number(number) || 0;
  const meta = NUMBER_THEMES[num] || { tag: `PICK ${num}`, tier: 'standard', motif: 'ball' };

  if (variant === 'keypad') {
    const isSpecial = num === 4 || num === 6 || num === 10;
    const accentColor = selected
      ? 'text-[#FF7A1A]'
      : num === 10
        ? 'text-[#FF7A1A]'
        : num === 6
          ? 'text-[#FF9D42]'
          : num === 4
            ? 'text-[#00CFEA]'
            : role === 'BOWLING'
              ? 'text-[#00CFEA]'
              : 'text-slate-400';

    const digitGradient = selected
      ? 'number-digit-orange'
      : num === 10
        ? 'number-digit-mega'
        : num === 6
          ? 'number-digit-orange'
          : num === 4
            ? 'number-digit-cyan'
            : 'number-digit-stadium';

    return (
      <div className="relative w-full h-full flex flex-col items-center justify-center py-1 px-1 overflow-hidden select-none">
        {/* Subtle Background Motif Watermark */}
        <div className={`absolute -right-1 -top-1 opacity-25 transition-transform duration-200 group-hover:scale-125 group-hover:rotate-12 ${accentColor}`}>
          <NumberMotifSvg motif={meta.motif} className="w-6 h-6" />
        </div>

        {/* Mega / Boundary Corner Pip */}
        {isSpecial && (
          <span
            className={`absolute top-1 left-1.5 w-1.5 h-1.5 rounded-full ${
              num === 4 ? 'bg-[#00CFEA]' : 'bg-[#FF7A1A]'
            } ${selected ? 'animate-ping' : ''}`}
            aria-hidden="true"
          />
        )}

        {/* Stylized Broadcast 3D Numeral */}
        <span className={`font-scoreboard text-2xl sm:text-3xl font-black italic leading-none tracking-tight ${digitGradient}`}>
          {num}
        </span>

        {/* Cricket Callout Micro-Badge */}
        <span
          className={`mt-0.5 text-[8px] sm:text-[9px] font-extrabold uppercase tracking-wider leading-none ${
            isSpecial ? accentColor : 'text-slate-400'
          }`}
          aria-hidden="true"
        >
          {meta.tag}
        </span>
      </div>
    );
  }

  // REVEAL VARIANT: Dramatic 3D Broadcast Clash Crest (Left = Batter, Right = Bowler)
  const isWicket = tone === 'wicket';
  const isBowler = tone === 'bowler';

  const frameStyles = isWicket
    ? 'from-red-600/30 via-red-500/15 to-[#FF7A1A]/20 border-red-400/80 shadow-[0_0_26px_-4px_rgba(239,68,68,0.55)]'
    : isBowler
      ? 'from-[#00CFEA]/28 via-[#00AFC8]/12 to-transparent border-[#00CFEA]/75 shadow-[0_0_26px_-4px_rgba(0,207,234,0.45)]'
      : 'from-[#FF7A1A]/30 via-[#FF9D42]/14 to-transparent border-[#FF7A1A]/80 shadow-[0_0_26px_-4px_rgba(255,122,26,0.50)]';

  const digitClass = isWicket
    ? 'number-digit-wicket'
    : isBowler
      ? 'number-digit-cyan'
      : num === 10
        ? 'number-digit-mega'
        : 'number-digit-orange';

  const motifColor = isWicket ? 'text-red-400' : isBowler ? 'text-[#00CFEA]' : 'text-[#FF7A1A]';

  return (
    <motion.div
      initial={{ rotateY: -75, scale: 0.72, opacity: 0 }}
      animate={{ rotateY: 0, scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 320, damping: 20 }}
      className={`relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br ${frameStyles} border-2 flex flex-col items-center justify-center overflow-hidden select-none`}
    >
      {/* Animated Rotating Halo Ring for 4, 6, 10 or Wicket */}
      {(num === 4 || num === 6 || num === 10 || isWicket) && (
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 9, ease: 'linear' }}
          className={`absolute inset-1 rounded-xl border border-dashed ${
            isWicket ? 'border-red-400/50' : isBowler ? 'border-[#00CFEA]/45' : 'border-[#FF7A1A]/50'
          } pointer-events-none`}
          aria-hidden="true"
        />
      )}

      {/* Corner Motif Emblem */}
      <div className={`absolute top-1.5 right-1.5 opacity-60 ${motifColor}`}>
        <NumberMotifSvg motif={meta.motif} className="w-4 h-4 sm:w-5 sm:h-5" />
      </div>

      {/* Main Broadcast Numeral */}
      <motion.span
        initial={{ scale: 0.5 }}
        animate={{ scale: [1.18, 1] }}
        transition={{ duration: 0.32 }}
        className={`font-scoreboard text-4xl sm:text-5xl font-black italic leading-none ${digitClass}`}
      >
        {num}
      </motion.span>

      {/* Bottom Tag Ribbon */}
      <span
        className={`mt-1 px-1.5 py-0.5 rounded text-[8px] sm:text-[9px] font-extrabold uppercase tracking-widest ${
          isWicket
            ? 'bg-red-500/25 text-red-200'
            : isBowler
              ? 'bg-[#00CFEA]/20 text-[#00CFEA]'
              : 'bg-[#FF7A1A]/22 text-[#FF9D42]'
        }`}
        aria-hidden="true"
      >
        {isWicket ? 'MATCHED!' : meta.tag}
      </span>
    </motion.div>
  );
}
