import React, { useRef, useEffect } from 'react';
import { MessageSquare, AlertCircle, Sparkles, Flame, Info } from 'lucide-react';

export default function CommentaryFeed({ deliveries = [], latestEventMessage }) {
  const feedRef = useRef(null);

  useEffect(() => {
    const feed = feedRef.current;
    if (feed) {
      feed.scrollTo({ top: feed.scrollHeight, behavior: 'smooth' });
    }
  }, [deliveries, latestEventMessage]);

  const items = [...deliveries].reverse();

  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-5 h-72 flex flex-col">
      <div className="flex items-center space-x-2 border-b border-blue-800/40 pb-2.5 mb-3">
        <MessageSquare className="w-4 h-4 text-sky-400" />
        <h3 className="text-sm font-bold uppercase tracking-wider text-white">Live Commentary</h3>
        <span className="ml-auto flex items-center space-x-1 text-[10px] font-bold uppercase tracking-widest text-sky-400">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
          On Air
        </span>
      </div>

      <div ref={feedRef} className="flex-1 overflow-y-auto space-y-2 pr-1 text-xs">
        {latestEventMessage && (
          <div className="bg-sky-500/10 border border-sky-500/30 rounded-lg p-2.5 text-sky-200 flex items-start space-x-2 animate-slideUp">
            <Sparkles className="w-4 h-4 text-orange-400 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-sky-300">Match Alert: </span>
              {latestEventMessage}
            </div>
          </div>
        )}

        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-slate-400 text-center">
            <div className="w-12 h-12 rounded-full border-2 border-dashed border-blue-800/60 flex items-center justify-center mb-3 animate-floatY">
              <MessageSquare className="w-5 h-5 text-blue-700" />
            </div>
            Waiting for bowler to begin the delivery stride...
          </div>
        ) : (
          items.map((d, idx) => (
            <div
              key={`${d.deliveryNumber}-${idx}`}
              className={`p-2.5 rounded-lg border transition ${
                d.isWicket
                  ? 'bg-red-950/40 border-red-800/50 text-red-200 animate-wicket'
                  : d.runsScored === 6 || d.runsScored === 10
                    ? 'bg-amber-950/30 border-amber-800/50 text-amber-100 animate-sixPop'
                    : 'bg-blue-950/40 border-blue-900/40 text-slate-200 animate-slideUp'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-scoreboard font-bold text-sky-400 flex items-center space-x-1">
                  {d.isWicket ? <Flame className="w-3 h-3 text-red-400" /> : <span className="w-1.5 h-1.5 rounded-full bg-sky-400 inline-block" />}
                  Ball {d.deliveryNumber}
                </span>
                <span className="text-[11px] font-semibold text-slate-400">
                  Batter: <strong className="text-white">{d.batterNumber}</strong> | Bowler: <strong className="text-white">{d.opponentNumber}</strong>
                </span>
              </div>
              <p className="leading-relaxed">
                {d.commentary || (d.isWicket ? 'OUT! Batter is dismissed!' : `${d.runsScored} runs added to the total.`)}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
