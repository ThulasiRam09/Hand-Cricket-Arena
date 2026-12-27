import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import CricketLoader from '../components/CricketLoader';
import {
  Bot, Users, KeyRound, Trophy, BrainCircuit, Flame, Swords, Award, ArrowRight, TrendingUp, Activity
} from 'lucide-react';

export default function DashboardPage() {
  const { user, isAuthenticated } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentMatches, setRecentMatches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) { setLoading(false); return; }
    Promise.all([
      api.getMyStatistics().catch(() => null),
      api.getHistory(0, 5).catch(() => []),
    ]).then(([s, h]) => {
      setStats(s);
      setRecentMatches(Array.isArray(h) ? h : []);
    }).finally(() => setLoading(false));
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <div className="glass-panel-glow rounded-3xl p-8">
          <h1 className="text-2xl font-display font-bold text-white mb-2">Sign In For Your Dashboard</h1>
          <p className="text-sm text-slate-300 mb-5">Track your career stats, AI insights, streaks, friends, and achievements across every device.</p>
          <div className="flex justify-center gap-3">
            <Link to="/login" className="px-5 py-2.5 rounded-xl neu-btn text-xs font-bold text-white">Log In</Link>
            <Link to="/register" className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF7A1A] to-[#F05A00] text-xs font-extrabold text-slate-950">Create Account</Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading) return <CricketLoader message="Loading your arena stats..." />;

  const s = stats || {};
  const phases = s.phaseBreakdown || [
    { phase: 'Powerplay', runRate: 0, runs: 0, balls: 0, color: '#3B82F6' },
    { phase: 'Middle', runRate: 0, runs: 0, balls: 0, color: '#F59E0B' },
    { phase: 'Death', runRate: 0, runs: 0, balls: 0, color: '#00CFEA' },
  ];
  const maxRR = Math.max(6, ...phases.map((p) => p.runRate || 0));
  const last10 = s.last10Form || [];

  const kpis = [
    { label: 'Matches', value: s.matchesPlayed || 0, sub: `${s.matchesWon || 0}W · ${s.matchesLost || 0}L`, color: 'text-white', icon: Swords },
    { label: 'Win Rate', value: `${s.winPercentage || 0}%`, sub: `Streak: ${s.currentWinStreak || 0}`, color: 'text-[#00CFEA]', icon: TrendingUp },
    { label: 'Total Runs', value: s.totalRuns || 0, sub: `Best: ${s.highestScore || 0}*`, color: 'text-cyan-300', icon: Activity },
    { label: 'Wickets', value: s.totalWickets || 0, sub: `Fav: ${s.favoriteMode || 'AI Arena'}`, color: 'text-orange-400', icon: Flame },
  ];

  const quickActions = [
    { to: '/ai-arena', label: 'Play Against AI', desc: '5 adaptive tiers', icon: Bot, grad: 'from-[#FF7A1A]/25 to-[#00CFEA]/20 border-[#00CFEA]/40' },
    { to: '/setup?mode=MULTIPLAYER', label: 'Create Private Room', desc: 'Invite with code', icon: Users, grad: 'from-orange-500/30 to-amber-500/20 border-orange-400/40' },
    { to: '/rooms/join', label: 'Join With Code', desc: 'Enter HCA code', icon: KeyRound, grad: 'from-cyan-500/30 to-blue-500/20 border-cyan-400/40' },
    { to: '/friends', label: 'Friends Arena', desc: 'Squad & invites', icon: Users, grad: 'from-violet-500/30 to-fuchsia-500/20 border-violet-400/40' },
    { to: '/ai-insights', label: 'AI Insights Lab', desc: 'Heatmap & patterns', icon: BrainCircuit, grad: 'from-pink-500/30 to-rose-500/20 border-pink-400/40' },
    { to: '/leaderboard', label: 'Leaderboard', desc: 'Global ranks', icon: Trophy, grad: 'from-amber-500/30 to-yellow-500/20 border-amber-400/40' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Welcome Banner */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel-glow rounded-3xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FF7A1A] via-[#FF9D42] to-[#00CFEA] flex items-center justify-center text-2xl font-bold text-slate-950 shadow-lg">
            {s.avatarUrl && s.avatarUrl.startsWith('http') ? (
              <img src={s.avatarUrl} alt="Avatar" className="w-full h-full object-cover rounded-2xl" />
            ) : (
              s.avatarUrl || '🏏'
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#00CFEA] animate-pulse" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#00CFEA]">Online · Ready To Battle</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white">
              Welcome back, {s.displayName || user?.username}!
            </h1>
          </div>
        </div>
        <Link
          to="/ai-arena"
          className="px-5 py-2.5 rounded-2xl font-extrabold text-xs bg-gradient-to-r from-[#FF7A1A] to-[#F05A00] text-slate-950 shadow-lg hover:scale-105 transition flex items-center gap-1.5"
        >
          <span>Play Now</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </motion.div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(({ label, value, sub, color, icon: Icon }) => (
          <div key={label} className="glass-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-400 font-bold mb-1">
              <span>{label}</span>
              <Icon className={`w-4 h-4 ${color}`} />
            </div>
            <div className={`font-scoreboard text-3xl sm:text-4xl font-bold ${color}`}>{value}</div>
            <div className="text-[11px] text-slate-400 mt-1">{sub}</div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {quickActions.map(({ to, label, desc, icon: Icon, grad }) => (
          <Link
            key={to}
            to={to}
            className={`glass-card rounded-2xl p-3.5 bg-gradient-to-br border flex flex-col gap-2 hover:-translate-y-1 transition ${grad}`}
          >
            <Icon className="w-5 h-5 text-white" />
            <div>
              <div className="text-xs font-bold text-white leading-tight">{label}</div>
              <div className="text-[10px] text-slate-300">{desc}</div>
            </div>
          </Link>
        ))}
      </div>

      {/* CRICKAID-Style Analytics Row: Phase Run Rate + Last 10 Form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-panel rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-cyan-300">Run Rate By Phase</h2>
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Powerplay · Middle · Death</span>
          </div>
          <div className="space-y-3.5">
            {phases.map((p) => (
              <div key={p.phase} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-200">{p.phase}</span>
                  <span className="font-scoreboard text-white">
                    RR {p.runRate} <span className="text-slate-400 font-sans text-[10px]">({p.runs}r / {p.balls}b · SR {p.strikeRate || 0})</span>
                  </span>
                </div>
                <div className="h-3.5 rounded-full bg-black/30 overflow-hidden neu-inset">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, Math.max(p.runs > 0 ? 6 : 0, (p.runRate / maxRR) * 100))}%` }}
                    transition={{ duration: 0.7 }}
                    className="h-full rounded-full"
                    style={{ background: p.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#00CFEA]">Last 10 Matches Form</h2>
              <Link to="/history" className="text-[11px] font-bold text-cyan-300 hover:underline">Full History →</Link>
            </div>
            {last10.length === 0 ? (
              <div className="text-center py-6 text-xs text-slate-400">
                Complete your first match to light up your form tracker!
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {last10.map((m) => {
                  const style =
                    m.result === 'WON' ? 'bg-[#00CFEA]/20 border-[#00CFEA]/60 text-[#5CE8FA]'
                      : m.result === 'LOST' ? 'bg-red-500/25 border-red-400/60 text-red-200'
                        : 'bg-amber-500/25 border-amber-400/60 text-amber-200';
                  return (
                    <Link
                      key={m.matchId}
                      to={`/match/${m.matchId}/result`}
                      className={`px-3 py-2 rounded-xl border text-center min-w-[54px] font-scoreboard hover:scale-105 transition ${style}`}
                    >
                      <div className="text-base font-bold leading-none">{m.score}</div>
                      <div className="text-[9px] font-sans font-bold uppercase mt-0.5">{m.result === 'WON' ? 'W' : m.result === 'LOST' ? 'L' : 'T'}</div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-300">
            <span className="flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-400" />
              Longest Win Streak: <strong className="text-white font-scoreboard">{s.longestWinStreak || 0}</strong>
            </span>
            <span>Avg Score: <strong className="text-[#00CFEA] font-scoreboard">{s.averageScore || 0}</strong></span>
          </div>
        </div>
      </div>

      {/* Recent Matches */}
      <div className="glass-panel rounded-3xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-white">Recent Battles</h2>
          <Link to="/history" className="text-xs font-bold text-[#00CFEA] hover:underline">See All →</Link>
        </div>
        {recentMatches.length === 0 ? (
          <div className="text-center py-8 space-y-3">
            <p className="text-sm text-slate-300">No matches played yet. Step onto the pitch!</p>
            <Link to="/ai-arena" className="inline-block px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF7A1A] to-[#F05A00] text-xs font-extrabold text-slate-950">
              Play First Match
            </Link>
          </div>
        ) : (
          <div className="space-y-2.5">
            {recentMatches.map((m) => (
              <Link
                key={m.matchId}
                to={`/match/${m.matchId}/result`}
                className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl neu-inset hover:border-[#00CFEA]/40 transition"
              >
                <div className="flex items-center gap-3">
                  <span className={`w-9 h-9 rounded-xl flex items-center justify-center font-scoreboard font-bold text-sm border ${
                    m.result === 'WON' ? 'bg-[#00CFEA]/20 border-[#00CFEA]/50 text-[#00CFEA]'
                      : m.result === 'LOST' ? 'bg-red-500/20 border-red-400/50 text-red-300'
                        : 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                  }`}>
                    {m.result === 'WON' ? 'W' : m.result === 'LOST' ? 'L' : 'T'}
                  </span>
                  <div>
                    <div className="text-sm font-bold text-white">vs {m.opponentName}</div>
                    <div className="text-[11px] text-slate-400">{m.resultSummary || m.status}</div>
                  </div>
                </div>
                <div className="font-scoreboard text-sm font-bold text-right">
                  <div className="text-[#00CFEA]">{m.userScore}/{m.userWickets} <span className="text-slate-400 font-normal">({m.userOvers})</span></div>
                  <div className="text-[11px] text-slate-400">Opp {m.opponentScore}/{m.opponentWickets}</div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
