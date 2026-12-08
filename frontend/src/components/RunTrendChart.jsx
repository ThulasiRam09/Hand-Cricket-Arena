import React from 'react';

/**
 * RunTrendChart — animated SVG area/line chart of runs per delivery.
 */
export default function RunTrendChart({ deliveries = [] }) {
  const valid = deliveries.filter((d) => !d.isWicket);

  if (valid.length < 2) {
    return (
      <div className="h-24 flex items-center justify-center text-xs text-slate-500 font-semibold uppercase tracking-widest">
        Chart calibrates after 2 deliveries...
      </div>
    );
  }

  const W = 600;
  const H = 90;
  const PAD_X = 10;
  const PAD_Y = 12;
  const maxRuns = Math.max(10, ...valid.map((v) => v.runsScored || 0));
  const stepX = valid.length > 1 ? (W - PAD_X * 2) / (valid.length - 1) : 0;
  const pts = valid.map((v, i) => ({
    x: PAD_X + i * stepX,
    y: H - PAD_Y - ((v.runsScored || 0) / maxRuns) * (H - PAD_Y * 2),
  }));

  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = `${line} L${pts[pts.length - 1].x.toFixed(1)},${H} L${pts[0].x.toFixed(1)},${H} Z`;
  const last = pts[pts.length - 1];

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full h-24 select-none"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="runTrendFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#F97316" stopOpacity="0.12" />
        </linearGradient>
        <linearGradient id="runTrendLine" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="60%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#F97316" />
        </linearGradient>
      </defs>

      {/* Grid lines */}
      {[0.25, 0.5, 0.75].map((g) => (
        <line
          key={g}
          x1={PAD_X}
          x2={W - PAD_X}
          y1={H * g}
          y2={H * g}
          stroke="rgba(56,189,248,0.12)"
          strokeWidth="1"
          strokeDasharray="4 5"
        />
      ))}

      <path d={area} fill="url(#runTrendFill)" className="animate-[slideUp_0.8s_ease-out_both]" />
      <path
        d={line}
        fill="none"
        stroke="url(#runTrendLine)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray="1600"
        strokeDashoffset="1600"
        className="animate-[dashDraw_1.4s_ease-out_0.3s_forwards"
      />
      <circle cx={last.x} cy={last.y} r="4.5" fill="#FBBF24" className="animate-pulse" />
      <circle cx={last.x} cy={last.y} r="9" fill="rgba(249,115,22,0.35)" className="animate-pulse" />
    </svg>
  );
}
