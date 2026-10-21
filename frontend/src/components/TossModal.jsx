import React, { useState } from 'react';
import { sound } from '../utils/sound';
import { Coins, Swords } from 'lucide-react';

export default function TossModal({ isOpen, onComplete, opponentName = 'Computer' }) {
  const [flipping, setFlipping] = useState(false);
  const [tossResult, setTossResult] = useState(null); // 'HEADS' or 'TAILS'
  const [winner, setWinner] = useState(null); // 'USER' or 'OPPONENT'
  const [userChoice, setUserChoice] = useState(null);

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
        // Opponent randomly decides
        const oppDecidesToBat = Math.random() < 0.5;
        setTimeout(() => {
          onComplete(!oppDecidesToBat); // If opp bats, user bowls
        }, 1800);
      }
    }, 1200);
  };

  const handleDecision = (batFirst) => {
    sound.playClick();
    onComplete(batFirst);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="glass-panel-glow max-w-md w-full rounded-3xl p-6 sm:p-8 text-center relative border border-emerald-500/40">
        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-tr from-amber-500 to-yellow-300 flex items-center justify-center text-3xl shadow-lg shadow-amber-950/60">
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
                className="flex-1 py-3 px-4 rounded-xl font-bold bg-emerald-800/60 hover:bg-emerald-700/80 border border-emerald-600/60 text-white transition active:scale-95 disabled:opacity-60"
              >
                HEADS
              </button>
              <button
                onClick={() => handleFlip('TAILS')}
                disabled={flipping}
                className="flex-1 py-3 px-4 rounded-xl font-bold bg-emerald-800/60 hover:bg-emerald-700/80 border border-emerald-600/60 text-white transition active:scale-95 disabled:opacity-60"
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
                <p className="text-sm font-semibold text-emerald-300 mb-4">
                  🎉 You won the toss! What would you like to do?
                </p>
                <div className="flex space-x-3">
                  <button
                    onClick={() => handleDecision(true)}
                    className="flex-1 py-3 rounded-xl font-bold bg-gradient-to-r from-emerald-500 to-green-600 text-black hover:brightness-110 shadow-lg shadow-emerald-950/80 transition"
                  >
                    BAT FIRST
                  </button>
                  <button
                    onClick={() => handleDecision(false)}
                    className="flex-1 py-3 rounded-xl font-bold bg-emerald-900 border border-emerald-600 text-emerald-100 hover:bg-emerald-800 transition"
                  >
                    BOWL FIRST
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 text-sm font-medium text-amber-200">
                {opponentName} won the toss and has elected to {Math.random() < 0.5 ? 'bat first' : 'bowl first'}. Starting match...
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
