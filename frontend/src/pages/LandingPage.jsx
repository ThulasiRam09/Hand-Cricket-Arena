import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { sound } from '../utils/sound';
import { api } from '../services/api';
import { Swords, Bot, Users, Trophy, ShieldCheck, Flame, ChevronRight, Zap } from 'lucide-react';

export default function LandingPage() {
  const { isAuthenticated, continueAsGuest } = useAuth();
  const navigate = useNavigate();
  const [topPlayers, setTopPlayers] = useState([]);

  useEffect(() => {
    async function fetchStats() {
      try {
        const lb = await api.getLeaderboard(0, 5);
        setTopPlayers(lb);
      } catch (_) {}
    }
    fetchStats();
  }, []);

  const handleQuickPlayComputer = () => {
    sound.playClick();
    if (!isAuthenticated) {
      continueAsGuest('Cricket Champ');
    }
    navigate('/setup?mode=COMPUTER');
  };

  const handleQuickPlayFriend = () => {
    sound.playClick();
    if (!isAuthenticated) {
      continueAsGuest('Cricket Host');
    }
    navigate('/setup?mode=MULTIPLAYER');
  };

  return (
    <div className="space-y-16 pb-20">
      {/* Hero Section */}
      <section className="relative pt-12 sm:pt-20 text-center overflow-hidden">
        {/* Stadium Floodlights Glow Effect */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none -z-10" />

        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-xs font-semibold uppercase tracking-wider mb-6 animate-pulse-slow">
            <Flame className="w-4 h-4 text-amber-400" />
            <span>Next-Gen Online Hand Cricket Arena</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-display uppercase tracking-tight text-white font-bold leading-none mb-6">
            Step Onto The Turf <br />
            <span className="bg-gradient-to-r from-emerald-400 via-green-200 to-emerald-400 bg-clip-text text-transparent">
              Rule The Scoreboard
            </span>
          </h1>

          <p className="text-base sm:text-xl text-slate-300 max-w-2xl mx-auto font-normal leading-relaxed mb-10">
            Outthink your opponent with finger cricket strategy. Pick your number from 1 to 10: match numbers for an instant wicket, or score every run to glory!
          </p>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 max-w-md mx-auto">
            <button
              onClick={handleQuickPlayComputer}
              className="w-full sm:w-auto px-8 py-4 rounded-2xl font-bold text-base bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-black shadow-xl shadow-emerald-950 flex items-center justify-center space-x-2.5 transition active:scale-95 group"
            >
              <Bot className="w-5 h-5 text-emerald-950 group-hover:rotate-12 transition-transform" />
              <span>Play vs Computer</span>
            </button>

            <button
              onClick={handleQuickPlayFriend}
              className="w-full sm:w-auto px-8 py-4 rounded-2xl font-bold text-base glass-panel hover:bg-emerald-800/40 border border-emerald-600/50 hover:border-emerald-400 text-white shadow-xl flex items-center justify-center space-x-2.5 transition active:scale-95 group"
            >
              <Users className="w-5 h-5 text-emerald-400 group-hover:scale-110 transition-transform" />
              <span>Play with Friend</span>
            </button>
          </div>
        </div>
      </section>

      {/* Game Mode Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-display uppercase tracking-wider text-white font-bold">
            Tournament Ready Match Formats
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Choose your battle style with backend-authoritative scoring
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Overs Mode Card */}
          <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-emerald-800/40 hover:border-emerald-500/50 transition">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-2xl mb-4">
              ⏱️
            </div>
            <h3 className="text-xl font-bold text-white mb-2 font-display uppercase tracking-wide">
              Overs-Based Matches
            </h3>
            <p className="text-sm text-slate-300 mb-6 leading-relaxed">
              Play classic cricket formats: 1 over blitz, 3 overs, 5 overs, 20 overs (T20), or 50 overs (ODI). Real-time cricket notation (0.1, 1.0, 4.5).
            </p>
            <div className="flex flex-wrap gap-2 mb-6">
              {['1 Over Super Over', '3 Overs Blitz', '5 Overs Classic', 'T20 (20 Overs)'].map((badge) => (
                <span key={badge} className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-950 border border-emerald-800/80 text-emerald-300">
                  {badge}
                </span>
              ))}
            </div>
            <Link
              to="/setup?format=OVERS"
              onClick={() => sound.playClick()}
              className="inline-flex items-center space-x-1.5 text-sm font-bold text-emerald-400 hover:text-emerald-300"
            >
              <span>Configure Overs Match</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Wickets Mode Card */}
          <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-emerald-800/40 hover:border-emerald-500/50 transition">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-2xl mb-4">
              🎯
            </div>
            <h3 className="text-xl font-bold text-white mb-2 font-display uppercase tracking-wide">
              Wickets-Based Matches
            </h3>
            <p className="text-sm text-slate-300 mb-6 leading-relaxed">
              No ball limits! Keep swinging until your wickets are exhausted. Play 1 wicket sudden-death, 3 wickets, 5 wickets, or a full 10 wickets marathon.
            </p>
            <div className="flex flex-wrap gap-2 mb-6">
              {['1 Wicket Sudden Death', '3 Wickets Shootout', '5 Wickets', '10 Wickets Test'].map((badge) => (
                <span key={badge} className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-950 border border-emerald-800/80 text-amber-300">
                  {badge}
                </span>
              ))}
            </div>
            <Link
              to="/setup?format=WICKETS"
              onClick={() => sound.playClick()}
              className="inline-flex items-center space-x-1.5 text-sm font-bold text-emerald-400 hover:text-emerald-300"
            >
              <span>Configure Wickets Match</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Rules Snapshot Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="glass-panel-glow rounded-3xl p-6 sm:p-10 border border-emerald-500/30">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
            <div className="lg:col-span-2">
              <div className="inline-flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <span>How Hand Cricket Works</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-display uppercase tracking-wide text-white font-bold mb-4">
                Simple To Learn, Impossible To Put Down
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm text-slate-300">
                <div className="bg-emerald-950/60 p-3.5 rounded-xl border border-emerald-800/40">
                  <div className="font-bold text-emerald-400 mb-1">1. Pick 1 to 10</div>
                  Batter and bowler secretly select an integer between 1 and 10 simultaneously.
                </div>
                <div className="bg-emerald-950/60 p-3.5 rounded-xl border border-emerald-800/40">
                  <div className="font-bold text-red-400 mb-1">2. Same Number = OUT!</div>
                  If both players choose the same number, the batter is clean bowled! No runs awarded.
                </div>
                <div className="bg-emerald-950/60 p-3.5 rounded-xl border border-emerald-800/40">
                  <div className="font-bold text-amber-400 mb-1">3. Different Number = RUNS!</div>
                  If the numbers differ, the batter scores the exact number they picked.
                </div>
                <div className="bg-emerald-950/60 p-3.5 rounded-xl border border-emerald-800/40">
                  <div className="font-bold text-emerald-300 mb-1">4. Chase The Target</div>
                  Innings 2 sets a target = Innings 1 + 1. Reaching the target wins immediately!
                </div>
              </div>
            </div>

            <div className="text-center lg:border-l lg:border-emerald-800/40 lg:pl-8">
              <div className="text-4xl mb-2">🏆</div>
              <div className="text-lg font-bold text-white mb-1">Become The Arena Champion</div>
              <p className="text-xs text-slate-400 mb-4">
                Compete on global leaderboards and track your match history.
              </p>
              <Link
                to="/register"
                onClick={() => sound.playClick()}
                className="w-full py-3 px-6 rounded-xl font-bold text-sm bg-emerald-500 hover:bg-emerald-400 text-black shadow-lg transition block"
              >
                Create Free Account
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Top 5 Leaderboard Preview */}
      {topPlayers.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="glass-panel rounded-3xl p-6 sm:p-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-2.5">
                <Trophy className="w-6 h-6 text-amber-400" />
                <h3 className="text-xl font-display uppercase tracking-wider text-white font-bold">
                  Top Arena Champions
                </h3>
              </div>
              <Link
                to="/leaderboard"
                onClick={() => sound.playClick()}
                className="text-xs font-semibold text-emerald-400 hover:underline"
              >
                View Full Leaderboard &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              {topPlayers.map((p, idx) => (
                <div key={idx} className="bg-emerald-950/60 border border-emerald-800/40 rounded-xl p-3 text-center">
                  <div className="text-xs font-bold text-amber-400 mb-1">Rank #{p.rank}</div>
                  <div className="text-sm font-bold text-white truncate">{p.username}</div>
                  <div className="text-xs text-slate-400 mt-1 font-scoreboard">
                    <span className="text-emerald-400 font-bold">{p.matchesWon}</span> Wins • <span className="text-slate-300">{p.winPercentage}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
