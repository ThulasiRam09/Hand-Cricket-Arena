import React, { useState } from 'react';
import { sound } from '../utils/sound';
import { Coins } from 'lucide-react';

export default function TossModal({ isOpen, onComplete, opponentName = 'Computer' }) {
  const [flipping, setFlipping] = useState(false);
  const [tossResult, setTossResult] = useState(null);
  const [winner, setWinner] = useState(null);

  if (!isOpen) return null;

  const handleFlip = (call) => {
    sound.playClick();
    setFlipping(true);

    setTimeout(() => {
      const outcome = Math.random() < 0.5 ? 'HEADS' : 'TAILS';
      const userWon = call === outcome;

      setTossResult(outcome);
      setWinner(userWon ? 'USER' : 'OPPONENT');
      setFlipping(false);

      if (userWon) {
        sound.playCheer();
      } else {
        const oppDecidesToBat = Math.random() < 0.5;
        setTimeout(() => {
          onComplete(!oppDecidesToBat);
        }, 1800);
      }
    }, 1200);
  };

  const handleDecision = (batFirst) => {
    sound.playClick();
    onComplete(batFirst);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <div className="glass-panel-glow max-w-md w-full rounded-3xl p-6 sm:p-8 text-center relative border border-blue-500/40">
        {/* Glow backdrop */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-32 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-48 h-24 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-tr from-orange-500 via-amber-400 to-yellow-300 flex items-center justify-center text-3xl shadow-lg shadow-orange-950/60 animate-bounce-short">
            🪙
          </div>

          <h2 className="text-2xl font-display uppercase tracking-wider text-white font-bold mb-2">
            Match Toss
          </h2>
          <p className="text-xs text-slate-300 mb-6">
            Call Heads or Tails to decide who bats first!
          </p>

          {tossResult === null ? (
            <div>
              <div className="flex justify-center space-x-4 mb-4">
                <button
                  onClick={() => handleFlip('HEADS')}
                  disabled={flipping}
                  className="flex-1 py-3.5 px-4 rounded-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 border border-blue-500/50 text-white transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-60 shadow-lg shadow-blue-950/60"
                >
                  HEADS
                </button>
                <button
                  onClick={() => handleFlip('TAILS')}
                  disabled={flipping}
                  className="flex-1 py-3.5 px-4 rounded-xl font-bold bg-blue-950/60 hover:bg-blue-900/60 border border-blue-800/60 text-white transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-60"
                >
                  TAILS
                </button>
              </div>
              {flipping && (
                <div className="text-sm font-semibold text-amber-300 animate-pulse mt-3 flex items-center justify-center space-x-2">
                  <Coins className="w-4 h-4 animate-spin" />
                  <span>Coin is in the air...</span>
                </div>
              )}
            </div>
          ) : (
            <div>
              <div className="text-lg font-bold text-white mb-2">
                The coin came up: <span className="text-amber-400 font-scoreboard text-2xl">{tossResult}</span>
              </div>

              {winner === 'USER' ? (
                <div className="mt-4">
                  <p className="text-sm font-semibold text-sky-300 mb-4">
                    🎉 You won the toss! What would you like to do?
                  </p>
                  <div className="flex space-x-3">
                    <button
                      onClick={() => handleDecision(true)}
                      className="flex-1 py-3.5 rounded-xl font-bold bg-gradient-to-r from-blue-600 to-sky-600 text-white hover:from-blue-500 hover:to-sky-500 shadow-lg shadow-blue-950/70 transition-all hover:scale-[1.02] active:scale-95"
                    >
                      🏏 BAT FIRST
                    </button>
                    <button
                      onClick={() => handleDecision(false)}
                      className="flex-1 py-3.5 rounded-xl font-bold bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 hover:from-orange-400 hover:to-amber-400 shadow-lg shadow-orange-950/70 transition-all hover:scale-[1.02] active:scale-95"
                    >
                      ⚾ BOWL FIRST
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 text-sm font-medium text-orange-200">
                  {opponentName} won the toss! Starting match...
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
