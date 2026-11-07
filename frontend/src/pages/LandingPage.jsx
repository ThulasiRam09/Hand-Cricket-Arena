import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { sound } from '../utils/sound';
import { api } from '../services/api';
import { Swords, Bot, Users, Trophy, ShieldCheck, Flame, ChevronRight, Zap, Star } from 'lucide-react';
import AuthChoiceModal from '../components/AuthChoiceModal';

export default function LandingPage() {
  const { isAuthenticated, isGuest } = useAuth();
  const navigate = useNavigate();
  const [topPlayers, setTopPlayers] = useState([]);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [targetMode, setTargetMode] = useState('COMPUTER');

  useEffect(() => {
    async function fetchStats() {
      try {
        const lb = await api.getLeaderboard(0, 5);
        if (Array.isArray(lb)) {
          setTopPlayers(lb);
        }
      } catch (_) {}
    }
    fetchStats();
  }, []);

  const handleQuickPlayComputer = () => {
    sound.playClick();
    if (!isAuthenticated && !isGuest) {
      setTargetMode('COMPUTER');
      setAuthModalOpen(true);
      return;
    }
    navigate('/setup?mode=COMPUTER');
  };

  const handleQuickPlayFriend = () => {
    sound.playClick();
    if (!isAuthenticated && !isGuest) {
      setTargetMode('MULTIPLAYER');
      setAuthModalOpen(true);
      return;
    }
    navigate('/setup?mode=MULTIPLAYER');
  };

  const handleFormatSelect = (format) => {
    sound.playClick();
    if (!isAuthenticated && !isGuest) {
      setTargetMode('COMPUTER');
      setAuthModalOpen(true);
      return;
    }
    navigate(`/setup?mode=COMPUTER&format=${format}`);
  };

  return (
    <div className="space-y-16 pb-20">
      {/* Auth Choice Modal (Asks login/signup or play as guest before entering game) */}
      <AuthChoiceModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        targetMode={targetMode}
        onProceed={() => navigate(`/setup?mode=${targetMode}`)}
      />

      {/* Hero Section */}
      <section className="relative pt-12 sm:pt-20 text-center overflow-hidden">
        {/* Atmospheric Glow Effects */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-600/15 rounded-full blur-3xl pointer-events-none -z-10" />
        <div className="absolute top-10 right-1/4 w-80 h-80 bg-orange-500/12 rounded-full blur-3xl pointer-events-none -z-10" />
        <div className="absolute top-32 left-1/2 -translate-x-1/2 w-full max-w-2xl h-56 bg-cyan-500/08 rounded-full blur-3xl pointer-events-none -z-10" />

        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-blue-950/80 border border-blue-500/40 text-sky-300 text-xs font-bold uppercase tracking-wider mb-6 animate-pulse-slow">
            <Flame className="w-4 h-4 text-orange-400" />
            <span>Next-Gen Online Hand Cricket Arena</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-display uppercase tracking-tight text-white font-bold leading-none mb-6">
            Step Onto The Turf <br />
            <span className="bg-gradient-to-r from-sky-400 via-blue-300 to-orange-400 bg-clip-text text-transparent">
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
              className="w-full sm:w-auto px-8 py-4 rounded-2xl font-bold text-base bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-600 text-white shadow-xl shadow-blue-950/70 flex items-center justify-center space-x-2.5 transition-all hover:scale-105 active:scale-95 group border border-blue-500/40 cursor-pointer"
            >
              <Bot className="w-5 h-5 text-sky-300 group-hover:rotate-12 transition-transform" />
              <span>Play vs Computer</span>
            </button>

            <button
              onClick={handleQuickPlayFriend}
              className="w-full sm:w-auto px-8 py-4 rounded-2xl font-bold text-base bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 hover:from-orange-400 hover:to-amber-400 text-slate-950 shadow-xl shadow-orange-950/70 flex items-center justify-center space-x-2.5 transition-all hover:scale-105 active:scale-95 group cursor-pointer"
            >
              <Users className="w-5 h-5 text-orange-900 group-hover:scale-110 transition-transform" />
              <span>Play with Friend</span>
            </button>
          </div>
        </div>
      </section>

      {/* Game Mode Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-10">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-orange-950/60 border border-orange-700/40 text-orange-400 text-[11px] font-bold uppercase tracking-widest mb-3">
            <Star className="w-3 h-3" />
            <span>Match Formats</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-display uppercase tracking-wider text-white font-bold">
            Tournament Ready Match Formats
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Choose your battle style with backend-authoritative scoring
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Overs Mode Card */}
          <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-blue-800/40 hover:border-sky-500/50 transition-all duration-300 group">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600/30 to-cyan-500/20 border border-blue-500/40 flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">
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
                <span key={badge} className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-950/80 border border-blue-800/80 text-sky-300">
                  {badge}
                </span>
              ))}
            </div>
            <button
              onClick={() => handleFormatSelect('OVERS')}
              className="inline-flex items-center space-x-1.5 text-sm font-bold text-sky-400 hover:text-sky-300 transition cursor-pointer"
            >
              <span>Configure Overs Match</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Wickets Mode Card */}
          <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-orange-800/40 hover:border-orange-500/50 transition-all duration-300 group">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-600/30 to-amber-500/20 border border-orange-500/40 flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform">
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
                <span key={badge} className="px-3 py-1 rounded-full text-xs font-semibold bg-orange-950/80 border border-orange-800/80 text-orange-300">
                  {badge}
                </span>
              ))}
            </div>
            <button
              onClick={() => handleFormatSelect('WICKETS')}
              className="inline-flex items-center space-x-1.5 text-sm font-bold text-orange-400 hover:text-orange-300 transition cursor-pointer"
            >
              <span>Configure Wickets Match</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Rules Snapshot Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="glass-panel-glow rounded-3xl p-6 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
            <div className="lg:col-span-2">
              <div className="inline-flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-sky-400 mb-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <span>How Hand Cricket Works</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-display uppercase tracking-wide text-white font-bold mb-4">
                Simple To Learn, Impossible To Put Down
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm text-slate-300">
                <div className="bg-blue-950/50 p-3.5 rounded-xl border border-blue-900/50">
                  <div className="font-bold text-sky-400 mb-1">1. Pick 1 to 10</div>
                  Batter and bowler secretly select an integer between 1 and 10 simultaneously.
                </div>
                <div className="bg-red-950/50 p-3.5 rounded-xl border border-red-900/50">
                  <div className="font-bold text-red-400 mb-1">2. Same Number = OUT!</div>
                  If both players choose the same number, the batter is clean bowled! No runs awarded.
                </div>
                <div className="bg-orange-950/50 p-3.5 rounded-xl border border-orange-900/50">
                  <div className="font-bold text-amber-400 mb-1">3. Different Number = RUNS!</div>
                  If the numbers differ, the batter scores the exact number they picked.
                </div>
                <div className="bg-blue-950/50 p-3.5 rounded-xl border border-blue-900/50">
                  <div className="font-bold text-cyan-400 mb-1">4. Chase The Target</div>
                  Innings 2 sets a target = Innings 1 + 1. Reaching the target wins immediately!
                </div>
              </div>
            </div>

            <div className="text-center lg:border-l lg:border-blue-800/40 lg:pl-8">
              <div className="text-5xl mb-3">🏆</div>
              <div className="text-lg font-bold text-white mb-1">Become The Arena Champion</div>
              <p className="text-xs text-slate-400 mb-5">
                Compete on global leaderboards and track your match history.
              </p>
              <Link
                to="/register"
                onClick={() => sound.playClick()}
                className="w-full py-3 px-6 rounded-xl font-bold text-sm bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-slate-950 shadow-lg shadow-orange-950/60 transition-all hover:scale-105 active:scale-95 block"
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
                className="text-xs font-bold text-sky-400 hover:text-sky-300 transition"
              >
                View Full Leaderboard →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              {topPlayers.map((p, idx) => (
                <div key={idx} className={`rounded-xl p-3 text-center border transition-all ${
                  idx === 0
                    ? 'bg-gradient-to-b from-amber-950/60 to-orange-950/60 border-amber-700/50'
                    : 'bg-blue-950/40 border-blue-900/50'
                }`}>
                  <div className={`text-xs font-bold mb-1 ${idx === 0 ? 'text-amber-400' : 'text-sky-400'}`}>
                    {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${p.rank}`}
                  </div>
                  <div className="text-sm font-bold text-white truncate">{p.username}</div>
                  <div className="text-xs text-slate-400 mt-1 font-scoreboard">
                    <span className="text-orange-400 font-bold">{p.matchesWon}</span> Wins • <span className="text-slate-300">{p.winPercentage}%</span>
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
