import React, { useEffect, useState } from 'react';
import CricketLottie from './CricketLottie';
import LiquidBlobs from './LiquidBlobs';

const MESSAGES = [
  'Preparing the pitch...',
  'Setting up the arena...',
  'Getting your match ready...',
];

export default function CricketLoader({ message }) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (message) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % MESSAGES.length), 1600);
    return () => clearInterval(t);
  }, [message]);

  return (
    <div className="relative min-h-[60vh] flex flex-col items-center justify-center px-4 py-16 overflow-hidden">
      <LiquidBlobs subtle />
      <div className="glass-panel-glow rounded-3xl p-8 flex flex-col items-center text-center max-w-xs w-full relative z-10">
        <CricketLottie name="ball" className="w-20 h-20 mb-2" />
        <div className="font-display font-extrabold text-xl tracking-tight gradient-text-arena">
          HandCricket Arena
        </div>
        <p className="text-xs text-slate-300 mt-1 font-medium">
          {message || MESSAGES[idx]}
        </p>
        <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden mt-4">
          <div className="h-full w-2/3 rounded-full gradient-orange-cyan animate-pulse" />
        </div>
      </div>
    </div>
  );
}
