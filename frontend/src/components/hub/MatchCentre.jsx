import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bot, Users, KeyRound, BrainCircuit, ArrowRight, Activity } from 'lucide-react';
import { sound } from '../../utils/sound';

export default function MatchCentre({
  isAuthenticated = false,
  isGuest = false,
  activeMatch = null,
  latestMatch = null,
  level = 1,
  xpProgress = 0,
  favoriteMode = 'AI Arena',
}) {
  const navigate = useNavigate();
  const [roomCode, setRoomCode] = useState('');

  const handleQuickJoin = (e) => {
    e.preventDefault();
    const cleaned = roomCode.trim().toUpperCase();
    if (!cleaned) return;
    sound.playClick();
    if (!isAuthenticated) {
      navigate(`/login?next=${encodeURIComponent(`/room/${cleaned}`)}&reason=friends_auth_required`);
      return;
    }
    navigate(`/room/${cleaned}`);
  };

  return (
    <aside className="hub-centre-panel" aria-label="Match Centre">
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#00C8D8]" />
            <h3 className="text-xs font-extrabold uppercase tracking-[0.12em] text-white">
              Match Centre
            </h3>
          </div>
          <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider border ${
            activeMatch
              ? 'bg-[#00C8D8]/18 border-[#00C8D8]/50 text-[#00C8D8]'
              : 'bg-[#FF8A1D]/15 border-[#FF8A1D]/45 text-[#FF8A1D]'
          }`}>
            {activeMatch ? 'In Progress' : 'Standby'}
          </span>
        </div>

        {/* Status & Available Modes */}
        <div className="space-y-2">
          <div className="hub-status-row">
            <span className="text-slate-300 flex items-center gap-1.5 font-semibold">
              <Bot className="w-3.5 h-3.5 text-[#FF8A1D]" /> Adaptive AI
            </span>
            <span className="text-[10px] font-extrabold uppercase text-[#FF8A1D]">5 Tiers · Online</span>
          </div>
          <div className="hub-status-row">
            <span className="text-slate-300 flex items-center gap-1.5 font-semibold">
              <Users className="w-3.5 h-3.5 text-[#00C8D8]" /> Friends Arena
            </span>
            <span className="text-[10px] font-extrabold uppercase text-[#00C8D8]">Chat + Voice</span>
          </div>
          <div className="hub-status-row">
            <span className="text-slate-300 font-semibold">Preferred Mode</span>
            <span className="text-[11px] font-bold text-white">{favoriteMode}</span>
          </div>
        </div>

        {/* Player Progress Meter */}
        <div className="rounded-xl p-3 bg-[#0D171C]/75 border border-[#29404B] space-y-2">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
            <span className="text-slate-400">Player Progress</span>
            <span className="text-[#FFC247] font-scoreboard text-xs">LVL {level} · {xpProgress}%</span>
          </div>
          <div className="h-2 rounded-full bg-[#172630] overflow-hidden border border-[#29404B]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.max(4, Math.min(100, xpProgress))}%`,
                background: 'linear-gradient(90deg, #FF8A1D, #00C8D8)',
              }}
            />
          </div>
          {isAuthenticated ? (
            <Link
              to="/ai-insights"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#00C8D8] hover:underline"
            >
              <BrainCircuit className="w-3.5 h-3.5" />
              <span>Open AI Insights Lab →</span>
            </Link>
          ) : (
            <span className="text-[10px] text-slate-400 block">
              {isGuest ? 'Playing as Guest (device stats only).' : 'Sign in to sync level & AI profile.'}
            </span>
          )}
        </div>
      </div>

      {/* Quick Join Private Room */}
      <form onSubmit={handleQuickJoin} className="space-y-2 pt-2 border-t border-white/10">
        <label htmlFor="hub-quick-join-code" className="text-[10px] font-extrabold uppercase tracking-wider text-[#00C8D8] flex items-center gap-1.5">
          <KeyRound className="w-3 h-3" /> Quick Join Room Code
        </label>
        <div className="flex gap-1.5">
          <input
            id="hub-quick-join-code"
            type="text"
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
            placeholder="HCA-7K92P"
            maxLength={12}
            className="arena-input flex-1 min-w-0 px-3 py-2 rounded-lg text-xs font-scoreboard font-bold tracking-wider uppercase"
          />
          <button
            type="submit"
            className="px-3 py-2 rounded-lg bg-[#00C8D8] text-[#0D171C] font-extrabold text-xs hover:brightness-105 transition cursor-pointer shrink-0 hub-btn-press flex items-center gap-1"
            aria-label="Join room code"
          >
            <span>Join</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        {latestMatch && (
          <div className="text-[10px] text-slate-400 truncate">
            Last: vs <strong className="text-slate-200">{latestMatch.opponentName}</strong> · {latestMatch.userScore}/{latestMatch.userWickets}
          </div>
        )}
      </form>
    </aside>
  );
}
