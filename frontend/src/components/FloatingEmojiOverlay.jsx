import React from 'react';

/**
 * FloatingEmojiOverlay — Renders animated floating emoji reactions from either player.
 * Disappears after a few seconds with a smooth floating and scale animation.
 */
export default function FloatingEmojiOverlay({ reactions = [] }) {
  if (!reactions || reactions.length === 0) return null;

  return (
    <div className="fixed inset-x-0 bottom-24 pointer-events-none z-40 flex flex-col items-center space-y-2 select-none">
      {reactions.map((r) => (
        <div
          key={r.id}
          className="animate-slideUp flex items-center space-x-2.5 px-4 py-2 rounded-2xl glass-panel-glow border border-orange-400/60 shadow-xl bg-slate-950/80 backdrop-blur-md"
        >
          <span className="text-3xl animate-bounce">{r.emoji}</span>
          <div className="text-left">
            <div className="text-[10px] uppercase font-bold text-orange-400 tracking-wider">
              {r.sender || 'Opponent'}
            </div>
            <div className="text-xs font-semibold text-white">
              Sent a live reaction!
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
