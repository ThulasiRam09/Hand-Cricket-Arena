import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import CricketLoader from '../components/CricketLoader';
import { BrainCircuit, Sparkles, AlertTriangle, Swords } from 'lucide-react';

function heatColor(pct) {
  if (pct >= 28) return 'bg-red-500/45 border-red-400/60 text-red-100';
  if (pct >= 18) return 'bg-orange-500/40 border-orange-400/60 text-orange-100';
  if (pct >= 10) return 'bg-amber-500/35 border-amber-400/50 text-amber-100';
  if (pct > 0) return 'bg-[#00CFEA]/25 border-[#00CFEA]/50 text-white';
  return 'bg-white/5 border-white/10 text-slate-400';
}

export default function AIInsightsPage() {
  const { isAuthenticated } = useAuth();
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) { setLoading(false); return; }
    api.getAIInsights()
      .then((d) => setInsights(d))
      .catch(() => setInsights(null))
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="glass-panel-glow rounded-3xl p-8 space-y-4">
          <BrainCircuit className="w-10 h-10 text-violet-400 mx-auto" />
          <h1 className="text-2xl font-display font-bold text-white">AI Intelligence Requires Login</h1>
          <p className="text-sm text-slate-300">Log in to persist your cross-match adaptive AI profile and view pattern heatmaps.</p>
          <Link to="/login" className="inline-block px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FF7A1A] to-[#F05A00] text-xs font-extrabold text-slate-950">Log In</Link>
        </div>
      </div>
    );
  }

  if (loading) return <CricketLoader message="Analyzing your playing DNA..." />;

  const d = insights || {};
  const batDist = d.battingDistribution || [0,0,0,0,0,0,0,0,0,0];
  const bowlDist = d.bowlingDistribution || [0,0,0,0,0,0,0,0,0,0];
  const maxBat = Math.max(1, ...batDist);
  const maxBowl = Math.max(1, ...bowlDist);
  const matrix = d.numberMatrix || [];
  const diffRows = d.difficultyBreakdown || [];
  const patterns = d.predictablePatterns || [];
  const tips = d.suggestions || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-950/70 border border-violet-400/40 text-violet-300 text-[11px] font-bold uppercase tracking-widest mb-2">
            <BrainCircuit className="w-3.5 h-3.5" />
            <span>Adaptive Probabilistic AI Lab</span>
          </div>
          <h1 className="text-3xl font-display font-extrabold text-white">AI Performance Insights</h1>
          <p className="text-xs sm:text-sm text-slate-300">
            See what the AI sees: number frequencies, Markov transitions, and risk heatmap.
          </p>
        </div>
        <Link to="/ai-arena" className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#FF7A1A] to-[#F05A00] text-xs font-extrabold text-slate-950 flex items-center gap-1.5 self-start">
          <Swords className="w-4 h-4" />
          <span>Play Adaptive AI</span>
        </Link>
      </div>

      {/* Main CRICKAID-Style Layout: Left Analytics (2 cols) + Right Intelligence Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="glass-panel rounded-2xl p-4 text-center">
              <div className="text-[10px] uppercase font-bold text-slate-400">Deliveries Learned</div>
              <div className="font-scoreboard text-3xl font-bold text-white mt-1">{d.totalObservations || 0}</div>
            </div>
            <div className="glass-panel rounded-2xl p-4 text-center">
              <div className="text-[10px] uppercase font-bold text-violet-300">AI Read Accuracy</div>
              <div className="font-scoreboard text-3xl font-bold text-violet-300 mt-1">{d.aiPredictionAccuracy || 0}%</div>
            </div>
            <div className="glass-panel rounded-2xl p-4 text-center">
              <div className="text-[10px] uppercase font-bold text-[#00CFEA]">Fav Batting #</div>
              <div className="font-scoreboard text-3xl font-bold text-[#00CFEA] mt-1">{d.mostSelectedBatting ?? '—'}</div>
            </div>
            <div className="glass-panel rounded-2xl p-4 text-center">
              <div className="text-[10px] uppercase font-bold text-orange-400">Fav Bowling #</div>
              <div className="font-scoreboard text-3xl font-bold text-orange-400 mt-1">{d.mostSelectedBowling ?? '—'}</div>
            </div>
          </div>

          {/* Batting & Bowling Distributions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="glass-panel rounded-3xl p-5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-3">Batting Number Distribution (1–10)</h2>
              <div className="flex items-end justify-between gap-1.5 h-32">
                {batDist.map((count, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center justify-end h-full gap-1">
                    <span className="text-[9px] font-scoreboard text-slate-400">{count}</span>
                    <div
                      className="w-full rounded-t-lg bg-gradient-to-t from-[#FF7A1A] via-[#FF9D42] to-[#00CFEA] transition-all"
                      style={{ height: `${Math.max(4, (count / maxBat) * 100)}%` }}
                    />
                    <span className="text-[10px] font-scoreboard font-bold text-white">{i + 1}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-panel rounded-3xl p-5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-orange-300 mb-3">Bowling Number Distribution (1–10)</h2>
              <div className="flex items-end justify-between gap-1.5 h-32">
                {bowlDist.map((count, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center justify-end h-full gap-1">
                    <span className="text-[9px] font-scoreboard text-slate-400">{count}</span>
                    <div
                      className="w-full rounded-t-lg bg-gradient-to-t from-rose-600 via-orange-400 to-amber-300 transition-all"
                      style={{ height: `${Math.max(4, (count / maxBowl) * 100)}%` }}
                    />
                    <span className="text-[10px] font-scoreboard font-bold text-white">{i + 1}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* CRICKAID-Style Number Matchup Heatmap */}
          <div className="glass-panel rounded-3xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#00CFEA]">AI Prediction Risk Heatmap (1–10)</h2>
              <span className="text-[10px] text-slate-400">Green = unpredictable · Red = AI reads you often</span>
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
              {matrix.map((cell) => (
                <div key={cell.number} className={`rounded-2xl p-2.5 text-center border ${heatColor(cell.aiReadRiskPct)}`}>
                  <div className="font-scoreboard text-lg font-bold leading-none">{cell.number}</div>
                  <div className="text-[9px] font-semibold mt-1">{cell.aiReadRiskPct}% read</div>
                  <div className="text-[9px] opacity-80">{cell.battingSharePct}% bat</div>
                </div>
              ))}
            </div>
          </div>

          {/* Difficulty Breakdown */}
          <div className="glass-panel rounded-3xl p-5 overflow-x-auto">
            <h2 className="text-xs font-bold uppercase tracking-wider text-white mb-3">Performance By AI Difficulty</h2>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400 uppercase">
                  <th className="py-2 pr-3">Tier</th>
                  <th className="py-2 px-3 text-center">Balls</th>
                  <th className="py-2 px-3 text-center">AI Hits</th>
                  <th className="py-2 pl-3 text-right">AI Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-scoreboard">
                {diffRows.map((row) => (
                  <tr key={row.difficulty}>
                    <td className="py-2.5 pr-3 font-sans font-bold text-white flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ background: row.accentColor }} />
                      {row.label}
                    </td>
                    <td className="py-2.5 px-3 text-center text-slate-300">{row.deliveries}</td>
                    <td className="py-2.5 px-3 text-center text-slate-300">{row.correctPredictions}</td>
                    <td className="py-2.5 pl-3 text-right font-bold text-[#00CFEA]">{row.accuracy}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Sidebar: Cricket Intelligence Panel */}
        <aside className="glass-panel-glow rounded-3xl p-5 space-y-5 self-start">
          <div className="flex items-center gap-2 border-b border-white/10 pb-3">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <h2 className="text-sm font-display font-bold text-white">Cricket Intelligence</h2>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Detected Patterns</span>
            </h3>
            {patterns.length === 0 ? (
              <p className="text-xs text-slate-400">No strong sequence bias detected yet — keep mixing up your picks!</p>
            ) : (
              patterns.map((p, i) => (
                <div key={i} className="p-3 rounded-2xl neu-inset text-xs">
                  <div className="font-scoreboard font-bold text-orange-300 text-sm">{p.pattern} ({p.probabilityPct}%)</div>
                  <p className="text-slate-300 mt-0.5">{p.description}</p>
                </div>
              ))
            )}
          </div>

          <div className="space-y-2.5 pt-2 border-t border-white/10">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#00CFEA] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Key Insights & Strategy</span>
            </h3>
            <ul className="space-y-2 text-xs text-slate-200 leading-relaxed">
              {tips.map((t, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-[#00CFEA] font-bold">•</span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
