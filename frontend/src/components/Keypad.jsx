import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { sound } from '../utils/sound';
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

  return (
    <div className="glass-panel rounded-2xl p-3 sm:p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="min-w-0">
          <h3 className="text-xs sm:text-sm font-display font-extrabold uppercase tracking-wider text-white flex items-center gap-2">
            <span>Choose Your Number</span>
            <span className="text-[10px] font-sans font-semibold text-[#00CFEA] bg-[#101820]/70 px-2 py-0.5 rounded-full border border-[#00CFEA]/30 hidden md:inline">
              Keys 1–9, 0=10
            </span>
          </h3>
          <p className="text-[11px] text-[#00CFEA] font-medium mt-0.5 truncate">
            {role === 'BATTING'
              ? 'You are batting — score your chosen number unless matched!'
              : 'You are bowling — match the batter’s number for a wicket!'}
          </p>
        </div>

        {locked ? (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FF7A1A]/20 text-[#FF9D42] border border-[#FF7A1A]/50 text-[10px] font-extrabold uppercase tracking-wider animate-pulse shrink-0">
            <Lock className="w-3 h-3" />
            <span>{selectedNum ? `Locked: ${selectedNum}` : 'Waiting...'}</span>
          </div>
        ) : !disabled ? (
          <span className="px-2.5 py-1 rounded-full bg-[#FF7A1A]/20 text-[#FF9D42] border border-[#FF7A1A]/50 text-[10px] font-extrabold uppercase tracking-wider shrink-0">
            Your Turn
          </span>
        ) : null}
      </div>

      {/* Compact 5×2 Tactile Neumorphic Grid — all 10 numbers visible above the fold */}
      <div className="grid grid-cols-5 gap-2" role="group" aria-label="Number selection keypad 1 to 10">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
          const isSelected = selectedNum === num;
          const isBoundary = num === 4 || num === 6 || num === 10;

          return (
            <motion.button
              key={num}
              type="button"
              whileHover={!isDisabled ? { y: -2, scale: 1.02 } : {}}
              whileTap={!isDisabled ? { scale: 0.94 } : {}}
              onClick={() => handleClick(num)}
              disabled={isDisabled}
              aria-label={`Select number ${num}`}
              aria-pressed={isSelected}
              className={`
                neu-btn relative flex items-center justify-center min-h-[46px] sm:min-h-[52px] rounded-xl
                font-scoreboard text-xl sm:text-2xl font-extrabold border cursor-pointer
                disabled:opacity-55 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-[#00CFEA]
                ${isSelected
                  ? 'neu-btn-pressed border-[#FF7A1A] bg-[#FF7A1A]/25 text-[#FF9D42] ring-1 ring-[#FF7A1A]'
                  : isBoundary
                    ? 'border-[#00CFEA]/45 text-white hover:border-[#FF7A1A]/75 hover:text-[#FF9D42]'
                    : 'border-white/10 text-white hover:border-[#00CFEA]/70 hover:text-[#00CFEA]'
                }
              `}
            >
              {num}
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
