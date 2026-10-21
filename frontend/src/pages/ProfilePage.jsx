import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { sound } from '../utils/sound';
import { User, Trophy, Flame, Swords, Calendar, Award } from 'lucide-react';

export default function ProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProfile() {
      try {
        const data = await api.getProfile();
        setProfile(data);
      } catch (err) {
        console.error('Failed to load profile:', err);
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, []);

  const data = profile || user || {};

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 sm:py-16">
      {/* Player Header Banner */}
      <div className="glass-panel-glow rounded-3xl p-6 sm:p-8 mb-8 border border-emerald-500/30 flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-emerald-500 to-green-700 flex items-center justify-center text-4xl shadow-xl shadow-emerald-950/80 flex-shrink-0">
          🏏
        </div>

        <div className="flex-1">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-950 border border-emerald-700/60 text-xs font-bold uppercase tracking-wider text-emerald-300 mb-2">
            <Award className="w-3.5 h-3.5" />
            <span>Verified Cricketer</span>
          </div>

          <h1 className="text-3xl font-display uppercase tracking-wider text-white font-bold">
            {data.username || 'Player'}
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            {data.email || 'HandCricket Arena Member'}
          </p>

          <div className="text-xs text-slate-400 mt-2 flex items-center justify-center sm:justify-start space-x-1">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <span>Member since {data.memberSince ? new Date(data.memberSince).toLocaleDateString() : 'October 2026'}</span>
          </div>
        </div>

        <Link
          to="/setup"
          onClick={() => sound.playClick()}
          className="px-5 py-2.5 rounded-xl font-bold text-xs bg-emerald-500 hover:bg-emerald-400 text-black shadow-lg transition"
        >
          Start New Match
        </Link>
      </div>

      {/* Career Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <div className="glass-panel rounded-2xl p-4 text-center border border-emerald-800/40">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Matches Played</div>
          <div className="font-scoreboard text-3xl font-bold text-white mt-1">
            {data.matchesPlayed || 0}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4 text-center border border-emerald-800/40">
          <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">Matches Won</div>
          <div className="font-scoreboard text-3xl font-bold text-emerald-400 mt-1">
            {data.matchesWon || 0}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4 text-center border border-emerald-800/40">
          <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Win Rate</div>
          <div className="font-scoreboard text-3xl font-bold text-amber-300 mt-1">
            {data.winPercentage ? `${data.winPercentage}%` : '0%'}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4 text-center border border-emerald-800/40">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Highest Score</div>
          <div className="font-scoreboard text-3xl font-bold text-emerald-300 mt-1">
            {data.highestScore || 0}
          </div>
        </div>
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="glass-panel rounded-2xl p-5 border border-emerald-800/40">
          <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-3 flex items-center space-x-1.5">
            <Flame className="w-4 h-4 text-amber-400" />
            <span>Batting Milestones</span>
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1.5 border-b border-emerald-900/60 text-slate-300">
              <span>Total Career Runs:</span>
              <strong className="text-white font-scoreboard text-sm">{data.totalRuns || 0}</strong>
            </div>
            <div className="flex justify-between py-1.5 border-b border-emerald-900/60 text-slate-300">
              <span>Matches Lost:</span>
              <strong className="text-red-400 font-scoreboard text-sm">{data.matchesLost || 0}</strong>
            </div>
            <div className="flex justify-between py-1.5 text-slate-300">
              <span>Matches Tied:</span>
              <strong className="text-amber-400 font-scoreboard text-sm">{data.matchesTied || 0}</strong>
            </div>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 border border-emerald-800/40 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2 flex items-center space-x-1.5">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Championship Status</span>
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Every completed match against AI or human challengers updates your official stats on the server.
            </p>
          </div>

          <Link
            to="/leaderboard"
            onClick={() => sound.playClick()}
            className="text-xs font-bold text-emerald-400 hover:text-emerald-300 mt-4 block"
          >
            Check your standing on the Global Leaderboard &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}
