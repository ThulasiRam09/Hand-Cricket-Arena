import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { sound } from '../utils/sound';
import { api } from '../services/api';
import TossModal from '../components/TossModal';
import { Swords, Clock, Target, Play, ShieldAlert } from 'lucide-react';

export default function MatchSetupPage() {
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
  const [tossOption, setTossOption] = useState('TOSS'); // 'TOSS', 'BAT', 'BOWL'
  const [isTossOpen, setIsTossOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleStartFlow = () => {
    sound.playClick();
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
      userBatsFirst: userBatsFirst,
      computerStrategy: 'RANDOM'
    };

    try {
      const match = await api.createMatch(payload);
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

  return (
    <div className="max-w-3xl mx-auto px-4 py-10 sm:py-16">
      <div className="text-center mb-8">
        <h1 className="text-3xl sm:text-4xl font-display uppercase tracking-wider text-white font-bold">
          Match Configuration
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 mt-1">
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
          <label className="block text-xs font-bold uppercase tracking-wider text-emerald-400 mb-3">
            1. Select Mode
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => { sound.playClick(); setMode('COMPUTER'); }}
              className={`py-3 px-4 rounded-xl font-bold text-sm transition border ${
                mode === 'COMPUTER'
                  ? 'bg-emerald-500 text-black border-emerald-400 shadow-md'
                  : 'bg-emerald-950/60 text-slate-200 border-emerald-800/60 hover:bg-emerald-900/60'
              }`}
            >
              Play vs Computer AI
            </button>
            <button
              type="button"
              onClick={() => { sound.playClick(); setMode('MULTIPLAYER'); }}
              className={`py-3 px-4 rounded-xl font-bold text-sm transition border ${
                mode === 'MULTIPLAYER'
                  ? 'bg-emerald-500 text-black border-emerald-400 shadow-md'
                  : 'bg-emerald-950/60 text-slate-200 border-emerald-800/60 hover:bg-emerald-900/60'
              }`}
            >
              Play with Friend (Online)
            </button>
          </div>
        </div>

        {/* Format Selector: Overs vs Wickets */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-emerald-400 mb-3">
            2. Match Format
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => { sound.playClick(); setFormat('OVERS'); }}
              className={`py-3 px-4 rounded-xl font-bold text-sm transition border flex items-center justify-center space-x-2 ${
                format === 'OVERS'
                  ? 'bg-gradient-to-r from-emerald-600 to-green-600 text-white border-emerald-400 shadow-md'
                  : 'bg-emerald-950/60 text-slate-300 border-emerald-800/60 hover:bg-emerald-900/60'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>Overs-Based Mode</span>
            </button>
            <button
              type="button"
              onClick={() => { sound.playClick(); setFormat('WICKETS'); }}
              className={`py-3 px-4 rounded-xl font-bold text-sm transition border flex items-center justify-center space-x-2 ${
                format === 'WICKETS'
                  ? 'bg-gradient-to-r from-emerald-600 to-green-600 text-white border-emerald-400 shadow-md'
                  : 'bg-emerald-950/60 text-slate-300 border-emerald-800/60 hover:bg-emerald-900/60'
              }`}
            >
              <Target className="w-4 h-4" />
              <span>Wickets-Based Mode</span>
            </button>
          </div>
        </div>

        {/* Overs Configuration */}
        {format === 'OVERS' ? (
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-emerald-400 mb-3">
              3. Overs Limit (6 balls per over)
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-3">
              {[1, 3, 5, 10, 20, 50].map((ov) => (
                <button
                  key={ov}
                  type="button"
                  onClick={() => { sound.playClick(); setOversLimit(ov); setCustomOvers(''); }}
                  className={`py-2.5 rounded-xl font-scoreboard text-sm font-bold border transition ${
                    oversLimit === ov && !customOvers
                      ? 'bg-emerald-500/30 border-emerald-400 text-emerald-200'
                      : 'bg-emerald-950/50 border-emerald-800/40 text-slate-300 hover:bg-emerald-900/50'
                  }`}
                >
                  {ov} {ov === 1 ? 'Over' : 'Overs'}
                </button>
              ))}
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="number"
                min="1"
                max="100"
                value={customOvers}
                onChange={(e) => setCustomOvers(e.target.value)}
                placeholder="Or enter custom overs (e.g. 2, 7, 15)..."
                className="w-full px-4 py-2.5 rounded-xl bg-emerald-950/60 border border-emerald-800/60 focus:border-emerald-400 focus:outline-none text-white text-xs"
              />
            </div>
          </div>
        ) : (
          /* Wickets Configuration */
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-emerald-400 mb-3">
              3. Wickets Limit (No over limit)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
              {[1, 3, 5, 10].map((wk) => (
                <button
                  key={wk}
                  type="button"
                  onClick={() => { sound.playClick(); setWicketsLimit(wk); setCustomWickets(''); }}
                  className={`py-2.5 rounded-xl font-scoreboard text-sm font-bold border transition ${
                    wicketsLimit === wk && !customWickets
                      ? 'bg-amber-500/30 border-amber-400 text-amber-200'
                      : 'bg-emerald-950/50 border-emerald-800/40 text-slate-300 hover:bg-emerald-900/50'
                  }`}
                >
                  {wk} {wk === 1 ? 'Wicket' : 'Wickets'}
                </button>
              ))}
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="number"
                min="1"
                max="20"
                value={customWickets}
                onChange={(e) => setCustomWickets(e.target.value)}
                placeholder="Or enter custom wickets (e.g. 2, 4)..."
                className="w-full px-4 py-2.5 rounded-xl bg-emerald-950/60 border border-emerald-800/60 focus:border-emerald-400 focus:outline-none text-white text-xs"
              />
            </div>
          </div>
        )}

        {/* Toss & Batting Order */}
        {mode === 'COMPUTER' && (
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-emerald-400 mb-3">
              4. Toss & Batting Role
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'TOSS', label: '🪙 Flip Coin Toss' },
                { id: 'BAT', label: '🏏 Bat First' },
                { id: 'BOWL', label: '⚾ Bowl First' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => { sound.playClick(); setTossOption(opt.id); }}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition ${
                    tossOption === opt.id
                      ? 'bg-emerald-500/30 border-emerald-400 text-emerald-200'
                      : 'bg-emerald-950/50 border-emerald-800/40 text-slate-300 hover:bg-emerald-900/50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Match Summary Box */}
        <div className="bg-emerald-950/80 rounded-2xl p-4 border border-emerald-800/60 text-xs space-y-1.5">
          <div className="font-bold uppercase tracking-wider text-emerald-400 mb-2">
            Selected Match Rules Summary:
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
            <strong className="text-white">Complete 2 Innings with Target Chase</strong>
          </div>
        </div>

        {/* Start Button */}
        <button
          onClick={handleStartFlow}
          disabled={loading}
          className="w-full py-4 rounded-2xl font-bold text-base bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-black shadow-xl shadow-emerald-950 flex items-center justify-center space-x-2 transition active:scale-95 disabled:opacity-60"
        >
          <Play className="w-5 h-5 fill-current" />
          <span>{loading ? 'Creating Match...' : mode === 'COMPUTER' ? 'Start Computer Match' : 'Create Room & Invite Friend'}</span>
        </button>
      </div>

      <TossModal
        isOpen={isTossOpen}
        onComplete={handleTossComplete}
        opponentName="Computer AI"
      />
    </div>
  );
}
