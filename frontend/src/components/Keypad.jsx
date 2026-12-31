import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { sound } from '../utils/sound';
import CricketNumberGraphic from './CricketNumberGraphic';
import { Lock } from 'lucide-react';

export default function Keypad({ onSelectNumber, disabled, locked, role, resetKey }) {
  const [selectedNum, setSelectedNum] = useState(null);

  useEffect(() => {
    if (!locked) setSelectedNum(null);
  }, [resetKey, locked]);

  useEffect(() => {
    function handleKeyDown(e) {
      if (disabled || locked) return;
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.target?.isContentEditable) return;

      let num = null;
      if (e.key >= '1' && e.key <= '9') num = parseInt(e.key, 10);
      else if (e.key === '0') num = 10;

      if (num !== null) {
        sound.playClick();
        setSelectedNum(num);
        onSelectNumber(num);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [disabled, locked, onSelectNumber]);

  const handleClick = (num) => {
    if (disabled || locked) return;
    sound.playClick();
    setSelectedNum(num);
    onSelectNumber(num);
  };

  const isDisabled = disabled || locked;
  const isBowling = role === 'BOWLING';

  return (
    <div className="glass-panel rounded-2xl p-3 sm:p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="min-w-0">
          <h3 className="text-xs sm:text-sm font-display font-extrabold uppercase tracking-wider text-white flex items-center gap-2">
            <span>{isBowling ? '⚾ Choose Bowling Number' : '🏏 Choose Batting Shot'}</span>
            <span className="text-[10px] font-sans font-semibold text-[#00CFEA] bg-[#101820]/70 px-2 py-0.5 rounded-full border border-[#00CFEA]/30 hidden md:inline">
              Keys 1–9, 0=10
            </span>
          </h3>
          <p className={`text-[11px] font-medium mt-0.5 truncate ${isBowling ? 'text-[#00CFEA]' : 'text-[#FF9D42]'}`}>
            {isBowling
              ? 'You are BOWLING (Right Scorecard) — match the batter’s number to take a WICKET!'
              : 'You are BATTING (Left Scorecard) — score your chosen number unless the bowler matches it!'}
          </p>
        </div>

        {locked ? (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FF7A1A]/20 text-[#FF9D42] border border-[#FF7A1A]/50 text-[10px] font-extrabold uppercase tracking-wider animate-pulse shrink-0">
            <Lock className="w-3 h-3" />
            <span>{selectedNum ? `Locked: ${selectedNum}` : 'Waiting...'}</span>
          </div>
        ) : !disabled ? (
          <span className={`px-2.5 py-1 rounded-full border text-[10px] font-extrabold uppercase tracking-wider shrink-0 ${
            isBowling
              ? 'bg-[#00CFEA]/18 text-[#00CFEA] border-[#00CFEA]/55'
              : 'bg-[#FF7A1A]/20 text-[#FF9D42] border-[#FF7A1A]/55'
          }`}>
            Your Turn · {isBowling ? 'Bowl' : 'Bat'}
          </span>
        ) : null}
      </div>

      {/* 5×2 Graphical Animated Number Deck — all 10 custom cricket number graphics visible */}
      <div className="grid grid-cols-5 gap-2 sm:gap-2.5" role="group" aria-label="Number selection keypad 1 to 10">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
          const isSelected = selectedNum === num;
          const isMega = num === 10;
          const isSix = num === 6;
          const isFour = num === 4;

          return (
            <motion.button
              key={num}
              type="button"
              whileHover={!isDisabled ? { y: -3, scale: 1.04 } : {}}
              whileTap={!isDisabled ? { scale: 0.92 } : {}}
              transition={{ type: 'spring', stiffness: 420, damping: 20 }}
              onClick={() => handleClick(num)}
              disabled={isDisabled}
              aria-label={`Select number ${num}`}
              aria-pressed={isSelected}
              className={`
                group neu-btn relative flex items-center justify-center min-h-[54px] sm:min-h-[62px] rounded-xl
                border cursor-pointer overflow-hidden
                disabled:opacity-55 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-[#00CFEA]
                ${isSelected
                  ? 'neu-btn-pressed border-2 border-[#FF7A1A] bg-gradient-to-br from-[#FF7A1A]/25 to-[#00CFEA]/15 ring-2 ring-[#FF7A1A]/60'
                  : isMega
                    ? 'border-[#FF7A1A]/55 hover:border-[#FF7A1A] hover:shadow-[0_0_18px_-3px_rgba(255,122,26,0.45)]'
                    : isSix
                      ? 'border-[#FF9D42]/45 hover:border-[#FF7A1A]'
                      : isFour
                        ? 'border-[#00CFEA]/50 hover:border-[#00CFEA] hover:shadow-[0_0_18px_-3px_rgba(0,207,234,0.40)]'
                        : 'border-white/10 hover:border-[#00CFEA]/70'
                }
              `}
            >
              <CricketNumberGraphic
                number={num}
                variant="keypad"
                selected={isSelected}
                role={role}
              />
            </motion.button>
          );
        })}
      </div>

      {selectedNum && locked && (
        <div className="mt-2 text-center text-[11px] font-semibold text-slate-300">
          Your selection: <strong className="text-[#FF7A1A] font-scoreboard text-sm">{selectedNum}</strong> · Waiting for opponent...
        </div>
      )}
    </div>
  );
}
