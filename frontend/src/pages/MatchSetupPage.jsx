import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { sound } from '../utils/sound';
import { api, saveMatchPlayerId } from '../services/api';
import TossModal from '../components/TossModal';
import AuthChoiceModal from '../components/AuthChoiceModal';
import { Swords, Clock, Target, Play, ShieldAlert, Bot, Users, Zap } from 'lucide-react';

export default function MatchSetupPage() {
  const { isAuthenticated, isGuest } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialMode = searchParams.get('mode') || 'COMPUTER';
  const initialFormat = searchParams.get('format') || 'OVERS';

  const [mode, setMode] = useState(initialMode);
  const [format, setFormat] = useState(initialFormat);
  const [oversLimit, setOversLimit] = useState(5);
  const [wicketsLimit, setWicketsLimit] = useState(10);
  const [customOvers, setCustomOvers] = useState('');
  const [customWickets, setCustomWickets] = useState('');
  const [inningsCount, setInningsCount] = useState(2);
  const [voiceChatEnabled, setVoiceChatEnabled] = useState(true);
  const [tossOption, setTossOption] = useState('TOSS'); // 'TOSS', 'BAT', 'BOWL'
  const [isTossOpen, setIsTossOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleStartFlow = () => {
    sound.playClick();
    if (mode === 'MULTIPLAYER' && !isAuthenticated) {
      navigate('/login?next=%2Fsetup%3Fmode%3DMULTIPLAYER&reason=friends_auth_required');
      return;
    }
    if (!isAuthenticated && !isGuest) {
      setAuthModalOpen(true);
      return;
    }
    if (tossOption === 'TOSS' && mode === 'COMPUTER') {
      setIsTossOpen(true);
    } else {
      const userBats = tossOption === 'BAT';
      proceedCreateMatch(userBats);
    }
  };

  const handleTossComplete = (userBatsFirst) => {
    setIsTossOpen(false);
    proceedCreateMatch(userBatsFirst);
  };

  const proceedCreateMatch = async (userBatsFirst) => {
    setLoading(true);
    setError('');

    const effectiveOvers = customOvers ? parseInt(customOvers, 10) : oversLimit;
    const effectiveWickets = customWickets ? parseInt(customWickets, 10) : wicketsLimit;

    const payload = {
      matchMode: mode,
      formatType: format,
      oversLimit: format === 'OVERS' ? effectiveOvers : null,
      wicketsLimit: effectiveWickets,
      inningsCount,
      voiceChatEnabled,
      userBatsFirst: userBatsFirst,
      computerStrategy: 'INTERMEDIATE',
      aiDifficulty: 'INTERMEDIATE',
    };

    try {
      const match = await api.createMatch(payload);
      if (match?.players?.[0]?.id) {
        saveMatchPlayerId(match.id, match.players[0].id);
      }
      sound.playCheer();

      if (mode === 'COMPUTER') {
        navigate(`/match/${match.id}`);
      } else {
        navigate(`/room/${match.roomCode}`);
      }
    } catch (err) {
      setError(err.message || 'Failed to create match.');
      setLoading(false);
    }
  };

  const labelClass = "block text-xs font-bold uppercase tracking-wider text-sky-400 mb-3";
  const activeBtnClass = "bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-blue-400 shadow-lg shadow-blue-950/50";
  const inactiveBtnClass = "bg-blue-950/50 text-slate-300 border-blue-900/50 hover:bg-blue-900/50 hover:border-blue-700";
  const activeOrangeClass = "bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 border-orange-400 shadow-lg shadow-orange-950/50";

  return (
    <div className="max-w-3xl mx-auto px-4 py-10 sm:py-16">
      <div className="text-center mb-8">
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-blue-950/70 border border-blue-800/50 text-sky-400 text-[11px] font-bold uppercase tracking-widest mb-3">
          <Zap className="w-3 h-3 text-orange-400" />
          <span>Match Setup</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-display uppercase tracking-wider text-white font-bold">
          Match Configuration
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Customize format, overs, dismissal limits, and toss rules
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-950/60 border border-red-800/60 text-red-200 text-xs flex items-center space-x-2">
          <ShieldAlert className="w-4 h-4 flex-shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      <div className="glass-panel-glow rounded-3xl p-6 sm:p-8 space-y-8">
        {/* Game Mode Selector */}
        <div>
          <label className={labelClass}>1. Select Mode</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => { sound.playClick(); setMode('COMPUTER'); }}
              className={`py-3.5 px-4 rounded-xl font-bold text-sm transition border flex items-center justify-center space-x-2 ${
                mode === 'COMPUTER' ? activeBtnClass : inactiveBtnClass
              }`}
            >
              <Bot className="w-4 h-4" />
              <span>vs Computer AI</span>
            </button>
            <button
              type="button"
              onClick={() => { sound.playClick(); setMode('MULTIPLAYER'); }}
              className={`py-3.5 px-4 rounded-xl font-bold text-sm transition border flex items-center justify-center space-x-2 ${
                mode === 'MULTIPLAYER' ? activeBtnClass : inactiveBtnClass
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Online Friend</span>
            </button>
          </div>
          {mode === 'MULTIPLAYER' && !isAuthenticated && (
            <div className="mt-3 p-3 rounded-xl bg-[#FF7A1A]/12 border border-[#FF7A1A]/45 text-xs text-[#FF9D42] font-semibold">
              Hosting a Friends Arena room requires signing in with Google or Email. Guest accounts can play against Computer AI only.
            </div>
          )}
        </div>

        {/* Format Selector: Overs vs Wickets */}
        <div>
          <label className={labelClass}>2. Match Format</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => { sound.playClick(); setFormat('OVERS'); }}
              className={`py-3.5 px-4 rounded-xl font-bold text-sm transition border flex items-center justify-center space-x-2 ${
                format === 'OVERS' ? activeBtnClass : inactiveBtnClass
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>Overs-Based</span>
            </button>
            <button
              type="button"
              onClick={() => { sound.playClick(); setFormat('WICKETS'); }}
              className={`py-3.5 px-4 rounded-xl font-bold text-sm transition border flex items-center justify-center space-x-2 ${
                format === 'WICKETS' ? activeOrangeClass : inactiveBtnClass
              }`}
            >
              <Target className="w-4 h-4" />
              <span>Wickets-Based</span>
            </button>
          </div>
        </div>

        {/* Overs or Wickets Configuration */}
        {format === 'OVERS' ? (
          <div>
            <label className={labelClass}>3. Overs Limit (6 balls per over)</label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-3">
              {[1, 3, 5, 10, 20, 50].map((ov) => (
                <button
                  key={ov}
                  type="button"
                  onClick={() => { sound.playClick(); setOversLimit(ov); setCustomOvers(''); }}
                  className={`py-2.5 rounded-xl font-scoreboard text-sm font-bold border transition ${
                    oversLimit === ov && !customOvers
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200 shadow-sm shadow-blue-950'
                      : 'bg-blue-950/50 border-blue-900/50 text-slate-300 hover:bg-blue-900/50'
                  }`}
                >
                  {ov} {ov === 1 ? 'Over' : 'Ovrs'}
                </button>
              ))}
            </div>
            <input
              type="number"
              min="1"
              max="100"
              value={customOvers}
              onChange={(e) => setCustomOvers(e.target.value)}
              placeholder="Or enter custom overs (e.g. 2, 7, 15)..."
              className="w-full px-4 py-2.5 rounded-xl bg-blue-950/60 border border-blue-800/60 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-500/30 text-white text-xs placeholder:text-slate-600"
            />
          </div>
        ) : (
          <div>
            <label className={labelClass}>3. Wickets Limit (No over limit)</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
              {[1, 3, 5, 10].map((wk) => (
                <button
                  key={wk}
                  type="button"
                  onClick={() => { sound.playClick(); setWicketsLimit(wk); setCustomWickets(''); }}
                  className={`py-2.5 rounded-xl font-scoreboard text-sm font-bold border transition ${
                    wicketsLimit === wk && !customWickets
                      ? 'bg-orange-500/20 border-orange-400 text-orange-200 shadow-sm shadow-orange-950'
                      : 'bg-blue-950/50 border-blue-900/50 text-slate-300 hover:bg-blue-900/50'
                  }`}
                >
                  {wk} {wk === 1 ? 'Wicket' : 'Wickets'}
                </button>
              ))}
            </div>
            <input
              type="number"
              min="1"
              max="20"
              value={customWickets}
              onChange={(e) => setCustomWickets(e.target.value)}
              placeholder="Or enter custom wickets (e.g. 2, 4)..."
              className="w-full px-4 py-2.5 rounded-xl bg-blue-950/60 border border-blue-800/60 focus:border-orange-400 focus:outline-none focus:ring-1 focus:ring-orange-500/30 text-white text-xs placeholder:text-slate-600"
            />
          </div>
        )}

        {/* Innings & Voice Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Innings Mode</label>
            <div className="grid grid-cols-2 gap-2">
              {[1, 2].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => { sound.playClick(); setInningsCount(cnt); }}
                  className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                    inningsCount === cnt ? activeBtnClass : inactiveBtnClass
                  }`}
                >
                  {cnt === 1 ? 'Single Innings' : 'Two Innings'}
                </button>
              ))}
            </div>
          </div>
          {mode === 'MULTIPLAYER' && (
            <div>
              <label className={labelClass}>Voice Chat (WebRTC)</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => { sound.playClick(); setVoiceChatEnabled(true); }}
                  className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                    voiceChatEnabled ? activeBtnClass : inactiveBtnClass
                  }`}
                >
                  🎙️ Enabled
                </button>
                <button
                  type="button"
                  onClick={() => { sound.playClick(); setVoiceChatEnabled(false); }}
                  className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                    !voiceChatEnabled ? activeOrangeClass : inactiveBtnClass
                  }`}
                >
                  Text Only
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Toss & Batting Order */}
        {mode === 'COMPUTER' && (
          <div>
            <label className={labelClass}>4. Toss & Batting Role</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'TOSS', label: '🪙 Flip Toss' },
                { id: 'BAT', label: '🏏 Bat First' },
                { id: 'BOWL', label: '⚾ Bowl First' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => { sound.playClick(); setTossOption(opt.id); }}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition ${
                    tossOption === opt.id
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                      : 'bg-blue-950/50 border-blue-900/50 text-slate-300 hover:bg-blue-900/50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Match Summary Box */}
        <div className="bg-blue-950/60 rounded-2xl p-4 border border-blue-900/60 text-xs space-y-2">
          <div className="font-bold uppercase tracking-wider text-sky-400 mb-2 flex items-center space-x-1.5">
            <Swords className="w-3.5 h-3.5 text-orange-400" />
            <span>Selected Match Rules Summary</span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span>Game Mode:</span>
            <strong className="text-white">{mode === 'COMPUTER' ? 'Play vs Computer' : 'Multiplayer Room'}</strong>
          </div>
          <div className="flex justify-between text-slate-300">
            <span>Match Format:</span>
            <strong className="text-white">
              {format === 'OVERS'
                ? `${customOvers || oversLimit} Overs (${(customOvers || oversLimit) * 6} Balls Max)`
                : `${customWickets || wicketsLimit} Wickets Mode (Unlimited Balls)`}
            </strong>
          </div>
          <div className="flex justify-between text-slate-300">
            <span>Dismissal Limit:</span>
            <strong className="text-white">{customWickets || wicketsLimit} Wickets</strong>
          </div>
          <div className="flex justify-between text-slate-300">
            <span>Innings Structure:</span>
            <strong className="text-sky-300">{inningsCount === 1 ? 'Single Innings' : '2 Innings with Target Chase'}</strong>
          </div>
        </div>

        {/* Start Button */}
        <button
          onClick={handleStartFlow}
          disabled={loading}
          className="w-full py-4 rounded-2xl font-bold text-base bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 hover:from-orange-400 hover:to-amber-400 text-slate-950 shadow-xl shadow-orange-950/60 flex items-center justify-center space-x-2.5 transition-all hover:scale-[1.01] active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <Play className="w-5 h-5 fill-current" />
          <span>{loading ? 'Creating Match...' : mode === 'COMPUTER' ? 'Start Match vs Computer' : 'Create Room & Invite Friend'}</span>
        </button>
      </div>

      <AuthChoiceModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        targetMode={mode}
        onProceed={() => {
          setAuthModalOpen(false);
          if (tossOption === 'TOSS' && mode === 'COMPUTER') {
            setIsTossOpen(true);
          } else {
            proceedCreateMatch(tossOption === 'BAT');
          }
        }}
      />

      <TossModal
        isOpen={isTossOpen}
        onComplete={handleTossComplete}
        opponentName="Computer AI"
      />
    </div>
  );
}
