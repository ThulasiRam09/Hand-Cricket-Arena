import React, { useEffect, useState } from 'react';
import { sound } from '../utils/sound';
import { Lock, Send } from 'lucide-react';

export default function Keypad({ onSelectNumber, disabled, locked, role }) {
  const [selectedNum, setSelectedNum] = useState(null);

  // Keyboard shortcut support: keys 1-9 and 0 (for 10)
  useEffect(() => {
    function handleKeyDown(e) {
      if (disabled || locked) return;
      const key = e.key;
      let num = null;
      if (key >= '1' && key <= '9') {
        num = parseInt(key, 10);
      } else if (key === '0') {
        num = 10;
      }

      if (num !== null) {
        sound.playClick();
        setSelectedNum(num);
        onSelectNumber(num);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [disabled, locked, onSelectNumber]);

  const handleButtonClick = (num) => {
    if (disabled || locked) return;
    sound.playClick();
    setSelectedNum(num);
    onSelectNumber(num);
  };

  const getSubLabel = (num) => {
    if (num === 4) return 'BOUNDARY';
    if (num === 6) return 'MAXIMUM';
    if (num === 10) return 'BLASTER';
    if (num === 1) return 'SINGLE';
    return `${num} RUNS`;
  };

  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-white flex items-center space-x-2">
            <span>Choose Your Delivery Number</span>
            <span className="text-xs font-normal text-emerald-400 bg-emerald-950/80 px-2.5 py-0.5 rounded-full border border-emerald-700/50">
              Keys 1-9, 0 for 10
            </span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {role === 'BATTING'
              ? 'You are Batting! If opponent matches your number, you are OUT.'
              : 'You are Bowling! Pick the same number as the batter to take their WICKET.'}
          </p>
        </div>

        {locked && (
          <div className="flex items-center space-x-1.5 px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/40 rounded-lg text-xs font-bold animate-pulse">
            <Lock className="w-3.5 h-3.5" />
            <span>Locked in! Waiting...</span>
          </div>
        )}
      </div>

      {/* 1 to 10 Keypad Grid */}
      <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 sm:gap-2.5">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
          const isSelected = selectedNum === num;
          const isSpecial = num === 4 || num === 6 || num === 10;

          return (
            <button
              key={num}
              onClick={() => handleButtonClick(num)}
              disabled={disabled || locked}
              className={`
                relative flex flex-col items-center justify-center py-3.5 sm:py-4 px-2 rounded-xl transition-all font-scoreboard
                border active:scale-95 disabled:cursor-not-allowed
                ${isSelected && locked
                  ? 'bg-amber-500/30 border-amber-400 text-amber-200 ring-2 ring-amber-400/50'
                  : isSpecial
                    ? 'bg-gradient-to-b from-emerald-800/60 to-emerald-950/80 hover:from-emerald-700/80 hover:to-emerald-900 border-emerald-600/50 hover:border-emerald-400 text-white shadow-md shadow-emerald-950/50'
                    : 'bg-emerald-950/50 hover:bg-emerald-900/60 border-emerald-800/40 hover:border-emerald-600/60 text-slate-200'}
                ${disabled || locked ? 'opacity-60 cursor-not-allowed hover:bg-emerald-950/50' : 'hover:-translate-y-0.5'}
              `}
            >
              <span className="text-xl sm:text-2xl font-bold tracking-tight">{num}</span>
              <span className="text-[9px] uppercase tracking-wider text-emerald-300/80 mt-0.5 font-medium">
                {getSubLabel(num)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
