import React, { useRef, useEffect, useState } from 'react';
import { MessageSquare, Flame, Sparkles, Maximize2, Minimize2 } from 'lucide-react';

export default function CommentaryFeed({ deliveries = [], events = [], latestEventMessage, smartHint }) {
  const feedRef = useRef(null);
  const [expanded, setExpanded] = useState(false);

  // Newest items first — scroll smoothly to TOP when new balls arrive
  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [deliveries.length, latestEventMessage]);

  const items = [...deliveries].reverse();
  const visibleItems = expanded ? items : items.slice(0, 12);
  const notableEvents = (events || []).filter((e) =>
    ['HALF_CENTURY', 'CENTURY', 'MILESTONE_REACHED', 'OVER_COMPLETED', 'INNINGS_COMPLETED', 'TARGET_REACHED', 'MATCH_TIED'].includes(e.eventType)
  ).slice(0, 3);

  return (
    <div className={`glass-panel rounded-2xl p-3 sm:p-3.5 flex flex-col ${expanded ? 'max-h-[420px]' : 'h-[260px] lg:h-[310px]'}`}>
      <div className="flex items-center gap-2 border-b border-white/10 pb-2 mb-2 shrink-0">
        <MessageSquare className="w-3.5 h-3.5 text-[#00CFEA]" />
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">Live Commentary</h3>
        <span className="ml-auto flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-[#00CFEA]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00CFEA] animate-pulse" />
          ON AIR
        </span>
        {items.length > 4 && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? 'Compact commentary' : 'Expand commentary'}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      <div ref={feedRef} className="flex-1 overflow-y-auto space-y-1.5 pr-1 text-[11px]">
        {smartHint && (
          <div className="rounded-xl px-2.5 py-1.5 bg-[#FF7A1A]/15 border border-[#FF7A1A]/45 text-[#FF9D42] font-bold">
            Next: {smartHint}
          </div>
        )}

        {latestEventMessage && (
          <div className="rounded-xl px-2.5 py-1.5 bg-[#00CFEA]/12 border border-[#00CFEA]/35 text-slate-100 flex items-start gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#FF7A1A] shrink-0 mt-0.5" />
            <span>{latestEventMessage}</span>
          </div>
        )}

        {notableEvents.map((ev) => (
          <div key={ev.id || `${ev.eventType}-${ev.sequenceNumber}`} className="rounded-xl px-2.5 py-1.5 bg-[#FF7A1A]/12 border border-[#FF7A1A]/35 text-slate-100">
            <span className="font-extrabold uppercase text-[#FF7A1A] mr-1.5">{ev.title}</span>
            <span>{ev.message}</span>
          </div>
        ))}

        {visibleItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-slate-400 text-center">
            <MessageSquare className="w-6 h-6 text-[#00CFEA]/40 mb-2" />
            Waiting for the first delivery...
          </div>
        ) : (
          visibleItems.map((d) => (
            <div
              key={`${d.deliveryNumber}-${d.createdAt || ''}`}
              className={`p-2 rounded-xl border ${
                d.isWicket
                  ? 'bg-red-500/12 border-red-400/40 text-red-100'
                  : d.runsScored >= 6
                    ? 'bg-[#FF7A1A]/12 border-[#FF7A1A]/40 text-white'
                    : 'bg-white/5 border-white/10 text-slate-200'
              }`}
            >
              <div className="flex items-center justify-between mb-0.5">
                <span className="font-scoreboard font-bold text-[#00CFEA] flex items-center gap-1">
                  {d.isWicket && <Flame className="w-3 h-3 text-red-400" />}
                  Ball {d.deliveryNumber}
                </span>
                <span className="text-[10px] font-semibold text-slate-400">
                  Bat <strong className="text-[#FF7A1A]">{d.batterNumber}</strong> · Bowl <strong className="text-[#00CFEA]">{d.opponentNumber}</strong>
                </span>
              </div>
              <p className="leading-snug">
                {d.commentary || (d.isWicket ? 'OUT! Batter dismissed!' : `${d.runsScored} runs scored.`)}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
