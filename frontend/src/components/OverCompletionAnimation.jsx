import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowRight } from 'lucide-react';

export default function OverCompletionAnimation({ overSummary, onDismiss }) {
  useEffect(() => {
    if (!overSummary) return undefined;
    const t = setTimeout(() => { if (onDismiss) onDismiss(); }, 2800);
    return () => clearTimeout(t);
  }, [overSummary, onDismiss]);

  return (
    <AnimatePresence>
      {overSummary && (
        <motion.div
          key={`over-${overSummary.overNumber}`}
          initial={{ opacity: 0, y: 20, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          onClick={onDismiss}
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-40 max-w-sm w-[calc(100vw-2.5rem)] glass-panel-glow rounded-3xl p-4 border border-[#00CFEA]/55 cursor-pointer shadow-2xl"
        >
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); if (onDismiss) onDismiss(); }}
            aria-label="Dismiss over summary"
            className="absolute top-3 right-3 p-1 rounded-full text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="text-[10px] font-bold uppercase tracking-widest text-[#00CFEA]">
            Over Completed
          </div>
          <div className="font-display font-extrabold text-xl text-white mt-0.5">
            OVER {overSummary.overNumber} COMPLETED
          </div>

          <div className="grid grid-cols-3 gap-2 my-3 text-center">
            <div className="neu-inset rounded-xl py-1.5 px-2">
              <div className="text-[9px] font-bold uppercase text-slate-400">Runs</div>
              <div className="font-scoreboard text-xl font-bold text-[#FF7A1A]">{overSummary.runsInOver}</div>
            </div>
            <div className="neu-inset rounded-xl py-1.5 px-2">
              <div className="text-[9px] font-bold uppercase text-slate-400">Wickets</div>
              <div className="font-scoreboard text-xl font-bold text-red-400">{overSummary.wicketsInOver}</div>
            </div>
            <div className="neu-inset rounded-xl py-1.5 px-2">
              <div className="text-[9px] font-bold uppercase text-slate-400">Balls</div>
              <div className="font-scoreboard text-xl font-bold text-[#00CFEA]">{overSummary.ballsInOver}</div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-1.5 flex-wrap">
            {(overSummary.balls || []).map((b, i) => (
              <span
                key={i}
                className={`w-7 h-7 rounded-full font-scoreboard text-xs font-bold flex items-center justify-center border ${
                  b === 'W'
                    ? 'bg-red-500/25 border-red-400/70 text-red-200'
                    : Number(b) >= 6
                      ? 'bg-[#FF7A1A]/30 border-[#FF7A1A]/80 text-white'
                      : 'bg-[#00CFEA]/20 border-[#00CFEA]/50 text-white'
                }`}
              >
                {b}
              </span>
            ))}
          </div>

          {overSummary.nextOverNumber && (
            <div className="mt-2.5 text-[11px] font-bold text-[#00CFEA] flex items-center justify-center gap-1">
              <span>Next: Over {overSummary.nextOverNumber}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
