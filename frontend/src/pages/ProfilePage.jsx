import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { guestStorage } from '../services/guestStorage';
import { sound } from '../utils/sound';
import { User, Trophy, Flame, Swords, Calendar, Award, Globe, Smartphone, Crown, Sparkles, Zap, Shield, ArrowRight } from 'lucide-react';

export default function ProfilePage() {
  const { user, isGuest } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      if (isGuest) {
        const localStats = guestStorage.getStats();
        setProfile({
          username: user?.username || 'Guest Player',
          email: 'Guest Account (No registration required)',
          isGuest: true,
          deviceId: localStats.deviceId,
          ...localStats
        });
        setLoading(false);
      } else {
        try {
          const data = await api.getProfile();
          setProfile({ ...data, isGuest: false });
        } catch (err) {
          console.error('Failed to load profile:', err);
        } finally {
          setLoading(false);
        }
      }
    }
    loadStats();
  }, [isGuest, user]);

  const data = profile || {};

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 sm:py-16">
      {/* Player Header Banner */}
      <div className="glass-panel-glow rounded-3xl p-6 sm:p-8 mb-8 border border-blue-500/30 flex flex-col md:flex-row items-center md:items-start gap-6 text-center md:text-left relative overflow-hidden">
        {/* Glow orbs */}
        <div className="absolute top-0 right-0 w-60 h-60 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-60 h-60 bg-orange-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-orange-500 flex items-center justify-center text-4xl shadow-xl shadow-blue-950/80 flex-shrink-0 animate-bounce-short">
          🏏
        </div>

        <div className="flex-1">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-2">
            {isGuest ? (
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-orange-950/80 border border-orange-500/50 text-[11px] font-bold uppercase tracking-wider text-orange-300">
                <Smartphone className="w-3.5 h-3.5" />
                <span>Device-Only Guest Account</span>
              </span>
            ) : (
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-blue-950/80 border border-blue-500/50 text-[11px] font-bold uppercase tracking-wider text-sky-300">
                <Globe className="w-3.5 h-3.5" />
                <span>Multi-Device Cloud Synchronized</span>
              </span>
            )}

            <span className="px-3 py-1 rounded-full bg-blue-950/60 border border-blue-800/60 text-[11px] font-bold uppercase tracking-wider text-slate-300">
              {isGuest ? `Device ID: ${data.deviceId?.slice(0, 16)}...` : 'Verified Player'}
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-display uppercase tracking-wider text-white font-bold">
            {data.username || 'Arena Cricketer'}
          </h1>
          <p className="text-xs text-slate-300 mt-0.5">
            {data.email || 'HandCricket Arena Member'}
          </p>

          <div className="text-xs text-slate-400 mt-2 flex items-center justify-center md:justify-start space-x-1">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <span>
              {isGuest
                ? 'Device session active'
                : `Member since ${data.memberSince ? new Date(data.memberSince).toLocaleDateString() : 'October 2026'}`}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row md:flex-col gap-2 shrink-0">
          <Link
            to="/setup"
            onClick={() => sound.playClick()}
            className="px-6 py-3 rounded-xl font-bold text-xs bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-slate-950 shadow-lg shadow-orange-950/70 transition-all hover:scale-105 active:scale-95 text-center flex items-center justify-center space-x-2"
          >
            <Swords className="w-4 h-4" />
            <span>Play Match Now</span>
          </Link>

          <Link
            to="/history"
            onClick={() => sound.playClick()}
            className="px-6 py-3 rounded-xl font-semibold text-xs bg-blue-950/60 border border-blue-800/60 hover:border-sky-400/60 text-sky-200 transition text-center"
          >
            View Match Archive
          </Link>
        </div>
      </div>

      {/* Guest Mode Callout Banner */}
      {isGuest && (
        <div className="glass-panel-orange rounded-3xl p-5 sm:p-6 mb-8 border border-orange-500/40 relative">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center space-x-2 text-orange-400 font-bold text-sm uppercase tracking-wider">
                <Smartphone className="w-4 h-4" />
                <span>Single-Device Notice</span>
              </div>
              <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                You are currently playing as a <strong>Guest</strong>. Your match history and high score records are saved <strong>only in this browser on this device</strong>. To access your stats on your phone, laptop, or tablet and compete on the global leaderboard, create a free registered account!
              </p>
            </div>
            <Link
              to="/register"
              onClick={() => sound.playClick()}
              className="shrink-0 px-5 py-2.5 rounded-xl font-bold text-xs bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 shadow-md hover:scale-105 transition flex items-center space-x-1.5"
            >
              <span>Sync Across Devices</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Main Career Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <div className="glass-panel rounded-2xl p-5 text-center border border-blue-800/40">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Matches Played</div>
          <div className="font-scoreboard text-4xl font-bold text-white mt-1">
            {data.matchesPlayed || 0}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Total appearances</div>
        </div>

        <div className="glass-panel rounded-2xl p-5 text-center border border-blue-800/40">
          <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">Matches Won</div>
          <div className="font-scoreboard text-4xl font-bold text-sky-400 mt-1">
            {data.matchesWon || 0}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">
            {data.matchesLost || 0} Lost • {data.matchesTied || 0} Tied
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 text-center border border-orange-800/40">
          <div className="text-[10px] font-bold uppercase tracking-wider text-orange-400">Win Rate</div>
          <div className="font-scoreboard text-4xl font-bold text-orange-400 mt-1">
            {data.winPercentage ? `${data.winPercentage}%` : '0%'}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Victory ratio</div>
        </div>

        <div className="glass-panel rounded-2xl p-5 text-center border border-blue-800/40">
          <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Highest Score</div>
          <div className="font-scoreboard text-4xl font-bold text-amber-300 mt-1">
            {data.highestScore || 0}*
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Personal Best</div>
        </div>
      </div>

      {/* Milestones Cabinet */}
      <div className="mb-8">
        <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-sky-400 mb-3">
          <Trophy className="w-4 h-4 text-orange-400" />
          <span>Batting Milestones & Achievements Trophy Case</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {/* Half Centuries */}
          <div className="glass-panel rounded-2xl p-4 text-center border border-blue-800/40">
            <div className="text-2xl mb-1">👏</div>
            <div className="font-scoreboard text-2xl font-bold text-amber-400">
              {data.fifties || 0}
            </div>
            <div className="text-[10px] uppercase tracking-wider font-bold text-slate-300 mt-0.5">
              Fifties (50+)
            </div>
          </div>

          {/* Centuries */}
          <div className="glass-panel rounded-2xl p-4 text-center border border-sky-800/40">
            <div className="text-2xl mb-1">💯</div>
            <div className="font-scoreboard text-2xl font-bold text-sky-400">
              {data.centuries || 0}
            </div>
            <div className="text-[10px] uppercase tracking-wider font-bold text-slate-300 mt-0.5">
              Centuries (100+)
            </div>
          </div>

          {/* Daddy Hundreds */}
          <div className="glass-panel rounded-2xl p-4 text-center border border-orange-800/40">
            <div className="text-2xl mb-1">👑</div>
            <div className="font-scoreboard text-2xl font-bold text-orange-400">
              {data.daddyHundreds || 0}
            </div>
            <div className="text-[10px] uppercase tracking-wider font-bold text-slate-300 mt-0.5">
              Daddy 150+
            </div>
          </div>

          {/* Double Centuries */}
          <div className="glass-panel rounded-2xl p-4 text-center border border-purple-800/40">
            <div className="text-2xl mb-1">🌟</div>
            <div className="font-scoreboard text-2xl font-bold text-purple-400">
              {data.doubleCenturies || 0}
            </div>
            <div className="text-[10px] uppercase tracking-wider font-bold text-slate-300 mt-0.5">
              Double 200+
            </div>
          </div>

          {/* Ducks */}
          <div className="glass-panel rounded-2xl p-4 text-center border border-red-900/40">
            <div className="text-2xl mb-1">🦆</div>
            <div className="font-scoreboard text-2xl font-bold text-red-400">
              {data.ducks || 0}
            </div>
            <div className="text-[10px] uppercase tracking-wider font-bold text-slate-300 mt-0.5">
              Ducks (0 Runs)
            </div>
          </div>
        </div>
      </div>

      {/* Secondary Stats Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="glass-panel rounded-2xl p-5 border border-blue-800/40">
          <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400 mb-3 flex items-center space-x-1.5">
            <Flame className="w-4 h-4 text-orange-400" />
            <span>Batting Metrics</span>
          </h3>
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between py-1.5 border-b border-blue-900/60 text-slate-300">
              <span>Total Career Runs:</span>
              <strong className="text-white font-scoreboard text-base">{data.totalRuns || 0}</strong>
            </div>
            <div className="flex justify-between py-1.5 border-b border-blue-900/60 text-slate-300">
              <span>Total Balls Faced:</span>
              <strong className="text-slate-200 font-scoreboard text-base">{data.ballsFaced || 0}</strong>
            </div>
            <div className="flex justify-between py-1.5 text-slate-300">
              <span>Career Strike Rate:</span>
              <strong className="text-orange-400 font-scoreboard text-base">
                {data.strikeRate ? `${data.strikeRate}` : '0.00'}
              </strong>
            </div>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 border border-blue-800/40 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400 mb-2 flex items-center space-x-1.5">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Championship Arena Status</span>
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Every completed match against the computer AI or online challengers updates your record tally. Registered players compete automatically on the Global Arena Leaderboard.
            </p>
          </div>

          <Link
            to="/leaderboard"
            onClick={() => sound.playClick()}
            className="text-xs font-bold text-sky-400 hover:text-sky-300 mt-4 block"
          >
            Check your standing on the Global Leaderboard &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}
