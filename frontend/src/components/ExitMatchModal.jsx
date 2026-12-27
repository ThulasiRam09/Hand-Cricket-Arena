import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { sound } from '../utils/sound';
import { AlertTriangle, Swords, X, ArrowLeft } from 'lucide-react';

/**
 * Unmistakable Exit Game Alert Modal shown whenever a user tries to leave an active match
 * (via Exit Match button, Navbar link, browser Back button, or leaving the page).
 */
export default function ExitMatchModal({ isOpen, onClose, onConfirmExit, currentScore, opponentName }) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        sound.playClick();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 select-none"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-match-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
            onClick={() => { sound.playClick(); onClose(); }}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.86, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 12 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="relative z-10 max-w-md w-full rounded-3xl p-6 sm:p-8 text-center glass-panel-glow border border-amber-400/60 shadow-2xl overflow-hidden"
          >
            <div className="absolute -top-20 -left-20 w-48 h-48 bg-amber-500/25 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-20 -right-20 w-48 h-48 bg-red-600/25 rounded-full blur-3xl pointer-events-none" />

            <button
              type="button"
              onClick={() => { sound.playClick(); onClose(); }}
              className="absolute top-4 right-4 p-2 rounded-full neu-btn text-slate-300 hover:text-white cursor-pointer"
              aria-label="Resume match"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-16 h-16 mx-auto rounded-3xl bg-gradient-to-tr from-amber-500 via-orange-500 to-red-600 flex items-center justify-center shadow-xl mb-4 animate-bounce-short">
              <AlertTriangle className="w-8 h-8 text-white" />
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-950/80 border border-red-400/60 text-[11px] font-bold uppercase tracking-wider text-red-200 mb-2">
              <span>⚠️ Active Match Warning</span>
            </div>

            <h2 id="exit-match-title" className="text-2xl sm:text-3xl font-display font-extrabold text-white mb-2">
              Exit The Game?
            </h2>

            <div className="p-4 rounded-2xl bg-red-950/45 border border-red-500/45 text-left my-4 space-y-2">
              <p className="text-xs text-slate-100 leading-relaxed">
                Leaving now will <strong>forfeit the match</strong>{opponentName ? ` against ${opponentName}` : ''}. Your opponent will be awarded the win and this match will count as a <strong>LOSS</strong> in your stats and streak.
              </p>
              {currentScore && (
                <div className="pt-2 border-t border-red-500/30 text-[11px] font-semibold text-amber-200 font-scoreboard">
                  Live Score: <span className="text-white">{currentScore}</span>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 mt-5">
              <button
                type="button"
                onClick={() => { sound.playClick(); onClose(); }}
                className="w-full flex-1 py-3 px-5 rounded-2xl font-bold text-xs bg-gradient-to-r from-[#FF7A1A] to-[#F05A00] text-slate-950 shadow-lg hover:scale-[1.03] active:scale-95 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <Swords className="w-4 h-4" />
                <span>Stay & Resume Match</span>
              </button>

              <button
                type="button"
                onClick={() => { sound.playClick(); onConfirmExit(); }}
                className="w-full sm:w-auto py-3 px-5 rounded-2xl font-semibold text-xs neu-btn text-red-300 hover:border-red-400 hover:text-red-200 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Forfeit & Exit</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
