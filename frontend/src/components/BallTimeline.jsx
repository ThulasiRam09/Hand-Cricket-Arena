import React from 'react';

export default function BallTimeline({ deliveries = [] }) {
  if (!deliveries || deliveries.length === 0) {
    return (
      <div className="glass-panel rounded-xl p-3 text-center text-xs text-slate-400 mb-6">
        No deliveries yet. First ball ready to be bowled!
      </div>
    );
  }

  const recent = deliveries.slice(-12);

  return (
    <div className="glass-panel rounded-xl p-3.5 mb-6">
      <div className="flex items-center justify-between text-xs font-semibold text-slate-400 mb-2.5">
        <span className="uppercase tracking-wider text-sky-400">Recent Deliveries</span>
        <span className="font-scoreboard">Balls: {deliveries.length}</span>
      </div>

      <div className="flex items-center space-x-2 overflow-x-auto pb-1">
        {recent.map((d, idx) => {
          const isOverBreak = d.deliveryNumber > 1 && d.deliveryNumber % 6 === 1;

          return (
            <React.Fragment key={idx}>
              {isOverBreak && (
                <div className="h-6 w-[2px] bg-blue-700/60 mx-1 flex-shrink-0" title="Over mark" />
              )}
              <div
                className={`
                  w-9 h-9 rounded-full flex items-center justify-center font-scoreboard text-xs font-bold flex-shrink-0 border-2 transition-transform hover:scale-110
                  ${d.isWicket
                    ? 'bg-red-500/25 text-red-300 border-red-500/70 animate-wicket'
                    : d.runsScored === 6 || d.runsScored === 10
                      ? 'bg-amber-500/30 text-amber-200 border-amber-400/70 shadow-md shadow-amber-950/50 animate-sixPop'
                      : d.runsScored === 4
                        ? 'bg-sky-500/30 text-sky-200 border-sky-400/60'
                        : 'bg-blue-950/60 text-slate-200 border-blue-800/40'
                  }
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
