import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, ChevronDown, ChevronUp } from 'lucide-react';

export default function LiveChatPanel({
  messages = [],
  onSend,
  connected = false,
  myName = 'You',
  myUserId = null,
  collapsed = false,
  onToggleCollapse,
  unreadCount = 0,
  error = '',
}) {
  const [draft, setDraft] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    if (!collapsed && endRef.current) {
      endRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages.length, collapsed]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onSend(text);
    setDraft('');
  };

  return (
    <div className="glass-panel rounded-3xl overflow-hidden flex flex-col">
      <div
        className="px-4 py-3 flex items-center justify-between border-b border-white/10 cursor-pointer select-none"
        onClick={onToggleCollapse}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onToggleCollapse?.(); }}
      >
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#00CFEA]" />
          <span className="text-xs font-bold uppercase tracking-wider text-white">Live Match Chat</span>
          <span className={`w-2 h-2 rounded-full ${connected ? 'bg-[#00CFEA]' : 'bg-amber-400'}`} />
          {collapsed && unreadCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-500 text-white">
              {unreadCount}
            </span>
          )}
        </div>
        {onToggleCollapse && (
          collapsed ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />
        )}
      </div>

      {!collapsed && (
        <>
          <div className="p-3 space-y-2 h-64 overflow-y-auto text-xs">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 px-3">
                <MessageSquare className="w-6 h-6 mb-2 opacity-50" />
                <p>No messages yet. Say hello to your opponent!</p>
              </div>
            ) : (
              messages.map((m, idx) => {
                if (m.messageType === 'SYSTEM') {
                  return (
                    <div key={m.id || idx} className="text-center my-1">
                      <span className="inline-block px-3 py-1 rounded-full bg-[#00CFEA]/15 border border-[#00CFEA]/30 text-[10px] font-semibold text-[#5CE8FA]">
                        {m.content}
                      </span>
                    </div>
                  );
                }
                const isSelf = (myUserId != null && m.senderId === myUserId) || m.senderName === myName || m.isSelf;
                const time = m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
                return (
                  <div key={m.id || idx} className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}>
                    <div className="flex items-center gap-1.5 mb-0.5 text-[10px] text-slate-400">
                      <span className="font-bold text-slate-200">{isSelf ? 'You' : m.senderName}</span>
                      <span>{time}</span>
                    </div>
                    <div
                      className={`max-w-[85%] px-3 py-2 rounded-2xl leading-relaxed break-words ${
                        isSelf
                          ? 'bg-gradient-to-r from-[#FF7A1A]/85 to-[#F05A00]/85 text-white rounded-tr-sm border border-[#00CFEA]/30'
                          : 'neu-inset text-slate-100 rounded-tl-sm'
                      }`}
                    >
                      {m.content}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={endRef} />
          </div>

          {error && (
            <div className="px-3 py-1.5 text-[10px] text-red-300 bg-red-950/50 border-t border-red-500/30">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="p-2.5 border-t border-white/10 flex items-center gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value.slice(0, 300))}
              placeholder="Type a message..."
              maxLength={300}
              className="arena-input flex-1 px-3 py-2 rounded-xl text-xs"
              aria-label="Chat message"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              className="neu-btn p-2.5 rounded-xl text-[#00CFEA] disabled:opacity-40 cursor-pointer"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </>
      )}
    </div>
  );
}
