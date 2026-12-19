import React, { useEffect, useState } from 'react';
import { sound } from '../utils/sound';
import { Lock, Zap } from 'lucide-react';

export default function Keypad({ onSelectNumber, disabled, locked, role, resetKey }) {
  const [selectedNum, setSelectedNum] = useState(null);

  // Clear highlight when a new delivery begins
  useEffect(() => {
    if (!locked) {
      setSelectedNum(null);
    }
  }, [resetKey, locked]);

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
    if (num === 6) return 'SIX';
    if (num === 10) return 'BLASTER';
    if (num === 1) return 'SINGLE';
    return `${num} RUNS`;
  };

  const isSpecialBig = (num) => num === 4 || num === 6 || num === 10;

  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-6 mb-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-white flex items-center space-x-2">
            <Zap className="w-4 h-4 text-orange-400" />
            <span>Choose Your Delivery Number</span>
            <span className="text-xs font-normal text-sky-400 bg-blue-950/80 px-2.5 py-0.5 rounded-full border border-blue-800/50 hidden sm:inline">
              Keys 1–9, 0 for 10
            </span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {role === 'BATTING'
              ? 'You are Batting! If opponent matches your number, you are OUT.'
              : 'You are Bowling! Pick the same number as the batter to take their WICKET.'}
          </p>
        </div>

        {locked && (
          <div className="flex items-center space-x-1.5 px-3 py-1.5 bg-orange-500/20 text-orange-300 border border-orange-500/40 rounded-xl text-xs font-bold animate-pulse shrink-0 ml-2">
            <Lock className="w-3.5 h-3.5" />
            <span>Locked! Waiting...</span>
          </div>
        )}
      </div>

      {/* 1 to 10 Keypad Grid */}
      <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 sm:gap-2.5">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
          const isSelected = selectedNum === num;
          const isLargeBoundary = num === 6 || num === 10;
          const isBoundary = num === 4;

          let btnClass = '';
          if (isSelected) {
            btnClass = 'bg-gradient-to-b from-orange-500/60 to-orange-950/80 border-orange-400 text-white ring-2 ring-orange-400/70 shadow-lg shadow-orange-950/60 scale-105';
          } else if (isLargeBoundary) {
            // 6 and 10 get fiery orange-amber gradient
            btnClass = 'bg-gradient-to-b from-orange-600/60 to-orange-950/80 hover:from-orange-500/70 hover:to-orange-900 border-orange-600/60 hover:border-orange-400 text-white shadow-md shadow-orange-950/50 hover:shadow-orange-500/30 hover:-translate-y-0.5';
          } else if (isBoundary) {
            // 4 gets amber
            btnClass = 'bg-gradient-to-b from-amber-600/50 to-amber-950/70 hover:from-amber-500/60 hover:to-amber-900 border-amber-600/60 hover:border-amber-400 text-white shadow-md shadow-amber-950/40 hover:shadow-amber-500/30 hover:-translate-y-0.5';
          } else if (num === 1) {
            btnClass = 'bg-gradient-to-b from-cyan-600/40 to-cyan-950/60 hover:from-cyan-500/50 hover:to-cyan-900 border-cyan-600/50 hover:border-cyan-400 text-white shadow-md shadow-cyan-950/40 hover:shadow-cyan-500/30 hover:-translate-y-0.5';
          } else {
            btnClass = 'bg-blue-950/60 hover:bg-blue-900/70 border-blue-800/50 hover:border-sky-600/70 text-slate-200 hover:-translate-y-0.5';
          }

          const disabledState = disabled || locked;

          return (
            <button
              key={num}
              onClick={() => handleButtonClick(num)}
              disabled={disabledState}
              className={`
                relative flex flex-col items-center justify-center py-3.5 sm:py-4 px-2 rounded-2xl transition-all duration-200 font-scoreboard
                border active:scale-95 disabled:cursor-not-allowed disabled:opacity-60
                ${btnClass}
                ${disabledState ? 'cursor-not-allowed' : 'cursor-pointer hover:shadow-lg'}
              `}
            >
              {/* Selection pulse ring */}
              {isSelected && !disabledState && (
                <span className="absolute inset-0 rounded-2xl ring-2 ring-orange-400/70 animate-pulseRing pointer-events-none" />
              )}

              <span className={`text-xl sm:text-2xl font-bold tracking-tight transition-all ${
                isSelected ? 'text-white scale-110' : isLargeBoundary ? 'text-orange-100' : isBoundary ? 'text-amber-100' : num === 1 ? 'text-cyan-100' : 'text-slate-100'
              }`}>
                {num}
              </span>
              <span className={`text-[9px] uppercase tracking-wider mt-0.5 font-medium ${
                isSelected ? 'text-orange-200' : isLargeBoundary ? 'text-orange-400' : isBoundary ? 'text-amber-400' : num === 1 ? 'text-cyan-400' : 'text-sky-400/90'
              }`}>
                {getSubLabel(num)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Live selection readout */}
      <div className="mt-4 flex items-center justify-center space-x-2 text-xs font-semibold text-slate-300">
        {selectedNum ? (
          <>
            <span className="text-slate-400">
              {role === 'BOWLING' ? 'Bowler locked in with' : 'Batter locked in with'}
            </span>
            <span className="font-scoreboard text-2xl text-orange-400 animate-scoreBump" key={selectedNum}>{selectedNum}</span>
            <span className="text-slate-400">— good luck!</span>
          </>
        ) : (
          <span className="text-slate-500 animate-pulse">Tap a number or use your keyboard — anticipation builds...</span>
        )}
      </div>
    </div>
  );
}
