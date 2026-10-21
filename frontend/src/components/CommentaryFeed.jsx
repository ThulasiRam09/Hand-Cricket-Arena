import React, { useRef, useEffect } from 'react';
import { MessageSquare, AlertCircle, Sparkles } from 'lucide-react';

export default function CommentaryFeed({ deliveries = [], latestEventMessage }) {
  const feedEndRef = useRef(null);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [deliveries, latestEventMessage]);

  const items = [...deliveries].reverse();

  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-5 h-72 flex flex-col">
      <div className="flex items-center space-x-2 border-b border-emerald-800/40 pb-2.5 mb-3">
        <MessageSquare className="w-4 h-4 text-emerald-400" />
        <h3 className="text-sm font-bold uppercase tracking-wider text-white">Live Commentary</h3>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 pr-1 text-xs">
        {latestEventMessage && (
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2.5 text-emerald-200 flex items-start space-x-2">
            <Sparkles className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-emerald-300">Match Alert: </span>
              {latestEventMessage}
            </div>
          </div>
        )}

        {items.length === 0 ? (
          <div className="text-slate-400 text-center py-10 italic">
            Waiting for bowler to begin the delivery stride...
          </div>
        ) : (
          items.map((d, idx) => (
            <div
              key={idx}
              className={`p-2.5 rounded-lg border transition ${
                d.isWicket
                  ? 'bg-red-950/40 border-red-800/50 text-red-200'
                  : d.runsScored === 6 || d.runsScored === 10
                    ? 'bg-amber-950/30 border-amber-800/50 text-amber-200'
                    : 'bg-emerald-950/40 border-emerald-900/40 text-slate-200'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-scoreboard font-bold text-emerald-400">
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
        <div ref={feedEndRef} />
      </div>
    </div>
  );
}
