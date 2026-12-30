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
    <div className="glass-panel rounded-2xl p-3 relative">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#00CFEA]">
          <Smile className="w-3.5 h-3.5 text-[#FF7A1A]" />
          <span>Quick Reactions</span>
        </div>
        <span className="text-[10px] text-slate-400 font-semibold">
          Tap to send live reaction
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {CRICKET_EMOJIS.map(({ emoji, label }) => (
          <button
            key={emoji}
            type="button"
            onClick={() => handleEmojiClick(emoji)}
            disabled={disabled}
            title={label}
            aria-label={label}
            className={`
              neu-btn w-9 h-9 rounded-xl text-lg flex items-center justify-center shrink-0 transition-all duration-150 hover:scale-110 active:scale-95
              ${lastSent === emoji ? 'ring-2 ring-[#FF7A1A] scale-110' : ''}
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
