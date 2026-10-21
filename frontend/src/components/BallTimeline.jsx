import React from 'react';

export default function BallTimeline({ deliveries = [] }) {
  if (!deliveries || deliveries.length === 0) {
    return (
      <div className="glass-panel rounded-xl p-3 text-center text-xs text-slate-400 mb-6">
        No deliveries yet. First ball ready to be bowled!
      </div>
    );
  }

  // Show last 12 deliveries (or current over)
  const recent = deliveries.slice(-12);

  return (
    <div className="glass-panel rounded-xl p-3.5 mb-6">
      <div className="flex items-center justify-between text-xs font-semibold text-slate-400 mb-2.5">
        <span className="uppercase tracking-wider text-emerald-400">Recent Deliveries</span>
        <span>Total Balls: {deliveries.length}</span>
      </div>

      <div className="flex items-center space-x-2 overflow-x-auto pb-1">
        {recent.map((d, idx) => {
          const isOverBreak = d.deliveryNumber > 1 && d.deliveryNumber % 6 === 1;

          return (
            <React.Fragment key={idx}>
              {isOverBreak && (
                <div className="h-6 w-[2px] bg-emerald-700/60 mx-1 flex-shrink-0" title="Over mark" />
              )}
              <div
                className={`
                  w-8 h-8 rounded-full flex items-center justify-center font-scoreboard text-xs font-bold flex-shrink-0 border transition-transform
                  ${d.isWicket
                    ? 'bg-red-500/20 text-red-400 border-red-500/50 animate-bounce-short'
                    : d.runsScored === 6 || d.runsScored === 10
                      ? 'bg-amber-500/25 text-amber-300 border-amber-400/60 shadow-md shadow-amber-950/40'
                      : d.runsScored === 4
                        ? 'bg-emerald-500/30 text-emerald-300 border-emerald-400/60'
                        : 'bg-emerald-950/60 text-slate-200 border-emerald-800/40'}
                `}
                title={`Ball ${d.deliveryNumber}: ${d.commentary || (d.isWicket ? 'Wicket' : `${d.runsScored} runs`)}`}
              >
                {d.isWicket ? 'W' : d.runsScored}
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
