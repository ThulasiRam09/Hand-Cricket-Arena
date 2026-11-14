import React, { useState } from 'react';
import { sound } from '../utils/sound';
import { Smile, MessageCircle } from 'lucide-react';

const CRICKET_EMOJIS = [
  { emoji: '🔥', label: 'On Fire' },
  { emoji: '🏏', label: 'Shot' },
  { emoji: '👏', label: 'Well Played' },
  { emoji: '😂', label: 'Haha' },
  { emoji: '🤫', label: 'Keep Quiet' },
  { emoji: '🤯', label: 'Shocked' },
  { emoji: '🎯', label: 'Target' },
  { emoji: '🚀', label: 'Rocket' },
  { emoji: '👑', label: 'King' },
  { emoji: '🦆', label: 'Duck' },
  { emoji: '💯', label: 'Century' },
  { emoji: '🤝', label: 'Respect' },
  { emoji: '⚡', label: 'Lightning' },
];

export default function EmojiBar({ onSendEmoji, disabled = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const [lastSent, setLastSent] = useState(null);

  const handleEmojiClick = (emoji) => {
    if (disabled) return;
    sound.playClick();
    setLastSent(emoji);
    if (onSendEmoji) {
      onSendEmoji(emoji);
    }
    setTimeout(() => setLastSent(null), 800);
  };

  return (
    <div className="glass-panel rounded-2xl p-3 border border-blue-900/40 relative">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-sky-400">
          <Smile className="w-3.5 h-3.5 text-orange-400" />
          <span>Real-time Emoji Chat with Opponent</span>
        </div>
        <span className="text-[10px] text-slate-400 font-semibold">
          Tap to send live reaction
        </span>
      </div>

      <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 scrollbar-none">
        {CRICKET_EMOJIS.map(({ emoji, label }) => (
          <button
            key={emoji}
            type="button"
            onClick={() => handleEmojiClick(emoji)}
            disabled={disabled}
            title={label}
            className={`
              w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-950/70 hover:bg-blue-900/80 border border-blue-800/60 hover:border-orange-500/60
              text-lg sm:text-xl flex items-center justify-center shrink-0 transition-all duration-200 hover:scale-125 active:scale-95
              ${lastSent === emoji ? 'ring-2 ring-orange-400 scale-125 bg-orange-950/60' : ''}
              disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer
            `}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
