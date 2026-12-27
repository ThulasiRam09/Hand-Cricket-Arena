import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { guestStorage } from '../services/guestStorage';
import { sound } from '../utils/sound';
import { Trophy, Award, Edit3, Check, X, Swords, Globe, Smartphone } from 'lucide-react';

const AVATARS = ['🏏', '⚡', '🔥', '👑', '🎯', '🦁', '🚀', '💎'];

export default function ProfilePage() {
  const { user, isGuest, updateDisplayName } = useAuth();
  const [profile, setProfile] = useState(null);
  const [achievements, setAchievements] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [newName, setNewName] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (isGuest) {
      setProfile({ username: user?.username || 'Guest Player', isGuest: true, ...guestStorage.getStats() });
      return;
    }
    Promise.all([
      api.getMyStatistics().catch(() => api.getProfile()),
      api.getAchievements().catch(() => []),
    ]).then(([stats, ach]) => {
      setProfile({ ...stats, isGuest: false });
      setAchievements(Array.isArray(ach) ? ach : []);
    }).catch(() => {});
  }, [isGuest, user]);

  const handleSaveName = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      await updateDisplayName(newName.trim());
      setProfile((p) => ({ ...p, displayName: newName.trim(), username: newName.trim() }));
      setIsEditing(false);
      setFeedback('Display name updated!');
      setTimeout(() => setFeedback(''), 2500);
    } catch (err) {
      setFeedback(err.message);
    }
  };

  const handlePickAvatar = async (av) => {
    sound.playClick();
    setProfile((p) => ({ ...p, avatarUrl: av }));
    if (!isGuest) {
      api.updateUserMe({ avatarUrl: av }).catch(() => {});
    }
  };

  const d = profile || {};

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      {/* Header */}
      <div className="glass-panel-glow rounded-3xl p-6 flex flex-col md:flex-row items-center gap-6">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[#FF7A1A] via-[#FF9D42] to-[#00CFEA] flex items-center justify-center text-4xl shadow-xl shrink-0">
          {d.avatarUrl || '🏏'}
        </div>
        <div className="flex-1 text-center md:text-left space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#17212B]/80 border border-[#00CFEA]/40 text-[10px] font-bold uppercase text-[#00CFEA]">
            {isGuest ? <><Smartphone className="w-3 h-3" /> Guest (Device-Only)</> : <><Globe className="w-3 h-3" /> Cloud Synced</>}
          </div>
          {isEditing ? (
            <form onSubmit={handleSaveName} className="flex items-center justify-center md:justify-start gap-2">
              <input value={newName} onChange={(e) => setNewName(e.target.value)} className="arena-input px-3 py-1.5 rounded-xl text-sm font-bold" autoFocus />
              <button type="submit" className="p-2 rounded-xl bg-[#00CFEA] text-slate-950 cursor-pointer"><Check className="w-4 h-4" /></button>
              <button type="button" onClick={() => setIsEditing(false)} className="p-2 rounded-xl neu-btn cursor-pointer"><X className="w-4 h-4" /></button>
            </form>
          ) : (
            <div className="flex items-center justify-center md:justify-start gap-2">
              <h1 className="text-3xl font-display font-extrabold text-white">{d.displayName || d.username || 'Player'}</h1>
              <button type="button" onClick={() => { setNewName(d.displayName || d.username || ''); setIsEditing(true); }} className="neu-btn p-1.5 rounded-lg text-[#00CFEA] cursor-pointer" title="Edit name">
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {feedback && <div className="text-xs text-[#00CFEA]">{feedback}</div>}
          <div className="flex flex-wrap justify-center md:justify-start gap-1.5 pt-1">
            {AVATARS.map((av) => (
              <button key={av} type="button" onClick={() => handlePickAvatar(av)} className={`w-8 h-8 rounded-lg text-base transition cursor-pointer ${d.avatarUrl === av ? 'bg-[#FF7A1A]/25 ring-2 ring-[#00CFEA]' : 'neu-btn'}`}>
                {av}
              </button>
            ))}
          </div>
        </div>
        <Link to="/ai-arena" className="px-5 py-3 rounded-2xl bg-gradient-to-r from-[#FF7A1A] to-[#F05A00] text-slate-950 font-extrabold text-xs flex items-center gap-2 shrink-0">
          <Swords className="w-4 h-4" />
          <span>Play Match</span>
        </Link>
      </div>

      {/* Career KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Played', value: d.matchesPlayed || 0, color: 'text-white' },
          { label: 'Won / Win %', value: `${d.matchesWon || 0} (${d.winPercentage || 0}%)`, color: 'text-[#00CFEA]' },
          { label: 'Total Runs', value: d.totalRuns || 0, color: 'text-cyan-300' },
          { label: 'Wickets', value: d.totalWickets || 0, color: 'text-orange-400' },
        ].map((k) => (
          <div key={k.label} className="glass-panel rounded-2xl p-4 text-center">
            <div className="text-[10px] uppercase font-bold text-slate-400">{k.label}</div>
            <div className={`font-scoreboard text-2xl sm:text-3xl font-bold mt-1 ${k.color}`}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* AI vs Friends Split */}
      {!isGuest && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="glass-panel rounded-2xl p-5 flex justify-between items-center">
            <div>
              <div className="text-xs font-bold uppercase text-cyan-300">AI Arena Record</div>
              <div className="font-scoreboard text-2xl font-bold text-white mt-1">{d.aiMatchesWon || 0}W / {d.aiMatchesPlayed || 0}P</div>
            </div>
            <span className="text-3xl">🤖</span>
          </div>
          <div className="glass-panel rounded-2xl p-5 flex justify-between items-center">
            <div>
              <div className="text-xs font-bold uppercase text-orange-300">Friends Arena Record</div>
              <div className="font-scoreboard text-2xl font-bold text-white mt-1">{d.friendMatchesWon || 0}W / {d.friendMatchesPlayed || 0}P</div>
            </div>
            <span className="text-3xl">👥</span>
          </div>
        </div>
      )}

      {/* Achievements Cabinet */}
      {!isGuest && (
        <div className="glass-panel rounded-3xl p-5 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-amber-300 flex items-center gap-2">
            <Award className="w-4 h-4" />
            <span>Achievements ({achievements.filter((a) => a.unlocked).length}/{achievements.length})</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {achievements.map((a) => (
              <div key={a.code} className={`rounded-2xl p-4 border transition ${a.unlocked ? 'bg-gradient-to-br from-[#FF7A1A]/20 to-[#00CFEA]/15 border-[#00CFEA]/50' : 'neu-inset opacity-65 border-white/5'}`}>
                <div className="flex items-start gap-3">
                  <div className="text-2xl">{a.icon}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white truncate">{a.name}</span>
                      {a.unlocked && <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#00CFEA] text-slate-950">Unlocked</span>}
                    </div>
                    <p className="text-[11px] text-slate-300 mt-0.5">{a.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Link */}
      <div className="text-center">
        <Link to="/leaderboard" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#00CFEA] hover:underline">
          <Trophy className="w-4 h-4" /> View Global Leaderboard →
        </Link>
      </div>
    </div>
  );
}
