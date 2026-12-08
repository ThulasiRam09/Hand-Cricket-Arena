import React, { useEffect } from 'react';
import { sound } from '../utils/sound';
import { AlertTriangle, Swords, X, ArrowLeft } from 'lucide-react';

/**
 * ExitMatchModal — Confirmation modal when a player tries to navigate away or click back during an active match.
 * Warns that exiting will forfeit the game and count as a loss.
 */
export default function ExitMatchModal({ isOpen, onClose, onConfirmExit, currentScore }) {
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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 select-none animate-fade-in">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-md"
        onClick={() => {
          sound.playClick();
          onClose();
        }}
      />

      {/* Warning Card */}
      <div className="relative z-10 max-w-md w-full rounded-3xl p-6 sm:p-8 text-center glass-panel-glow border border-amber-500/50 shadow-2xl overflow-hidden animate-pop-bounce">
        {/* Amber glow effects */}
        <div className="absolute -top-20 -left-20 w-48 h-48 bg-amber-500/25 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 w-48 h-48 bg-red-600/20 rounded-full blur-3xl pointer-events-none" />

        {/* Close (X) button at top-right — acts as Resume */}
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          className="absolute top-4 right-4 p-2 rounded-full bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700 transition"
          title="Resume match"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Warning Icon Badge */}
        <div className="w-16 h-16 mx-auto rounded-3xl bg-gradient-to-tr from-amber-600 to-red-600 flex items-center justify-center text-3xl shadow-xl shadow-red-950/80 mb-4 animate-bounce-short">
          <AlertTriangle className="w-8 h-8 text-white" />
        </div>

        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-red-950/80 border border-red-500/50 text-[11px] font-bold uppercase tracking-wider text-red-300 mb-2">
          <span>⚠️ Ongoing Match Warning</span>
        </div>

        <h2 className="text-2xl sm:text-3xl font-display uppercase tracking-wider text-white font-bold mb-2">
          Exit The Game?
        </h2>

        {/* Caution Message Box */}
        <div className="p-4 rounded-2xl bg-red-950/40 border border-red-800/60 text-left my-4 space-y-2">
          <div className="text-xs font-bold text-amber-300 uppercase tracking-wide flex items-center space-x-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Caution: Active Battle in Progress!</span>
          </div>
          <p className="text-xs text-slate-200 leading-relaxed">
            Exiting now will <strong>forfeit the match</strong>. You will automatically concede victory to your opponent and receive a <strong>LOSS</strong> on your career statistics.
          </p>
          {currentScore && (
            <div className="pt-1.5 border-t border-red-900/60 text-[11px] font-semibold text-slate-400">
              Current Game State: <span className="text-white">{currentScore}</span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-6">
          {/* Primary Action: Resume match */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="w-full sm:w-auto flex-1 py-3 px-5 rounded-xl font-bold text-xs bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 hover:from-orange-400 hover:to-amber-400 text-slate-950 shadow-lg shadow-orange-950/70 transition-all hover:scale-105 active:scale-95 flex items-center justify-center space-x-2 cursor-pointer"
          >
            <Swords className="w-4 h-4" />
            <span>Resume Match</span>
          </button>

          {/* Secondary Action: Forfeit and exit */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onConfirmExit();
            }}
            className="w-full sm:w-auto py-3 px-5 rounded-xl font-semibold text-xs bg-slate-900/80 hover:bg-red-950/80 border border-slate-700 hover:border-red-500 text-slate-300 hover:text-red-200 transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Forfeit & Leave</span>
          </button>
        </div>
      </div>
    </div>
  );
}
