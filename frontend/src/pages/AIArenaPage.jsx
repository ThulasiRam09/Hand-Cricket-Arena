import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { api, saveMatchPlayerId } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { sound } from '../utils/sound';
import AuthChoiceModal from '../components/AuthChoiceModal';
import TossModal from '../components/TossModal';
import { Bot, BrainCircuit, Play, Clock, Target, ShieldAlert } from 'lucide-react';

const DEFAULT_DIFFS = [
  { id: 'BEGINNER', label: 'Beginner', tier: 1, adaptationWeight: 15, explorationPct: 80, accentColor: '#00CFEA', description: 'Mostly random deliveries with minimal pattern tracking.' },
  { id: 'INTERMEDIATE', label: 'Intermediate', tier: 2, adaptationWeight: 50, explorationPct: 35, accentColor: '#38BDF8', description: 'Basic frequency analysis with light recency weighting.' },
  { id: 'ADVANCED', label: 'Advanced', tier: 3, adaptationWeight: 75, explorationPct: 22, accentColor: '#F59E0B', description: 'Frequency, recency decay, and Markov transition patterns.' },
  { id: 'EXPERT', label: 'Expert', tier: 4, adaptationWeight: 88, explorationPct: 14, accentColor: '#F97316', description: 'Context-aware adaptation with strategic batting risk control.' },
  { id: 'LEGENDARY', label: 'Legendary', tier: 5, adaptationWeight: 96, explorationPct: 8, accentColor: '#EF4444', description: 'Maximum probabilistic adaptation across your full history.' },
];

export default function AIArenaPage() {
  const { isAuthenticated, isGuest } = useAuth();
  const navigate = useNavigate();

  const [difficulties, setDifficulties] = useState(DEFAULT_DIFFS);
  const [selectedDiff, setSelectedDiff] = useState('INTERMEDIATE');
  const [format, setFormat] = useState('OVERS');
  const [oversLimit, setOversLimit] = useState(5);
  const [wicketsLimit, setWicketsLimit] = useState(10);
  const [inningsCount, setInningsCount] = useState(2);
  const [tossOption, setTossOption] = useState('BAT');
  const [showToss, setShowToss] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getAIDifficulties().then((list) => {
      if (Array.isArray(list) && list.length > 0) setDifficulties(list);
    }).catch(() => {});
  }, []);

  const launchMatch = async (userBatsFirst) => {
    setLoading(true);
    setError('');
    try {
      const match = await api.createMatch({
        matchMode: 'COMPUTER',
        formatType: format,
        oversLimit: format === 'OVERS' ? oversLimit : null,
        wicketsLimit,
        inningsCount,
        aiDifficulty: selectedDiff,
        userBatsFirst,
      });
      if (match?.players?.[0]?.id) saveMatchPlayerId(match.id, match.players[0].id);
      sound.playCheer();
      navigate(`/match/${match.id}`);
    } catch (err) {
      setError(err.message || 'Could not start AI match.');
      setLoading(false);
    }
  };

  const handleStart = () => {
    sound.playClick();
    if (!isAuthenticated && !isGuest) {
      setShowAuth(true);
      return;
    }
    if (tossOption === 'TOSS' && inningsCount === 2) {
      setShowToss(true);
      return;
    }
    launchMatch(tossOption !== 'BOWL');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#17212B]/80 border border-[#00CFEA]/40 text-[#00CFEA] text-[11px] font-bold uppercase tracking-widest mb-2">
            <Bot className="w-3.5 h-3.5" />
            <span>Adaptive Probabilistic AI</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-white">AI Arena</h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            The AI learns your batting & bowling patterns across matches using frequency, recency, and Markov transitions.
          </p>
        </div>
        <Link to="/ai-insights" className="neu-btn px-4 py-2 rounded-xl text-xs font-bold text-violet-300 flex items-center gap-1.5 self-start">
          <BrainCircuit className="w-4 h-4" />
          <span>View AI Insights</span>
        </Link>
      </div>

      {error && (
        <div className="p-3 rounded-2xl bg-red-950/60 border border-red-400/50 text-red-200 text-xs flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 5-Tier Difficulty Grid */}
      <div className="space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-[#00CFEA]">1. Select AI Difficulty</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {difficulties.map((d) => {
            const active = selectedDiff === d.id;
            return (
              <motion.button
                key={d.id}
                type="button"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => { sound.playClick(); setSelectedDiff(d.id); }}
                className={`text-left rounded-2xl p-4 border transition cursor-pointer ${active ? 'glass-panel-glow' : 'glass-panel opacity-85 hover:opacity-100'}`}
                style={{ borderColor: active ? d.accentColor : undefined }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full text-slate-950 font-scoreboard" style={{ background: d.accentColor }}>
                    Tier {d.tier}
                  </span>
                  <span className="text-[10px] font-scoreboard text-slate-300">{d.adaptationWeight}% adapt</span>
                </div>
                <div className="text-base font-display font-bold text-white">{d.label}</div>
                <p className="text-[11px] text-slate-300 leading-relaxed mt-1">{d.description}</p>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Match Settings Card */}
      <div className="glass-panel-glow rounded-3xl p-5 sm:p-7 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-cyan-300 mb-2">2. Match Format</label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => { sound.playClick(); setFormat('OVERS'); }}
                className={`py-3 rounded-2xl text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${format === 'OVERS' ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100' : 'neu-btn text-slate-300'}`}
              >
                <Clock className="w-4 h-4" />
                <span>Overs</span>
              </button>
              <button
                type="button"
                onClick={() => { sound.playClick(); setFormat('WICKETS'); }}
                className={`py-3 rounded-2xl text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${format === 'WICKETS' ? 'bg-orange-500/25 border-orange-400 text-orange-100' : 'neu-btn text-slate-300'}`}
              >
                <Target className="w-4 h-4" />
                <span>Wickets</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#00CFEA] mb-2">3. Innings Mode</label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => { sound.playClick(); setInningsCount(1); setTossOption('BAT'); }}
                className={`py-3 rounded-2xl text-xs font-bold border cursor-pointer ${inningsCount === 1 ? 'bg-[#00CFEA]/20 border-[#00CFEA] text-white' : 'neu-btn text-slate-300'}`}
              >
                Single Innings
              </button>
              <button
                type="button"
                onClick={() => { sound.playClick(); setInningsCount(2); }}
                className={`py-3 rounded-2xl text-xs font-bold border cursor-pointer ${inningsCount === 2 ? 'bg-[#00CFEA]/20 border-[#00CFEA] text-white' : 'neu-btn text-slate-300'}`}
              >
                Two Innings (Chase)
              </button>
            </div>
          </div>
        </div>

        {format === 'OVERS' ? (
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">Overs Limit</label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {[1, 3, 5, 10, 20, 50].map((ov) => (
                <button
                  key={ov}
                  type="button"
                  onClick={() => { sound.playClick(); setOversLimit(ov); }}
                  className={`py-2.5 rounded-xl font-scoreboard text-sm font-bold border cursor-pointer ${oversLimit === ov ? 'bg-cyan-500/25 border-cyan-400 text-white' : 'neu-btn text-slate-300'}`}
                >
                  {ov} Ov
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">Wickets Limit</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[1, 3, 5, 10].map((wk) => (
                <button
                  key={wk}
                  type="button"
                  onClick={() => { sound.playClick(); setWicketsLimit(wk); }}
                  className={`py-2.5 rounded-xl font-scoreboard text-sm font-bold border cursor-pointer ${wicketsLimit === wk ? 'bg-orange-500/25 border-orange-400 text-white' : 'neu-btn text-slate-300'}`}
                >
                  {wk} Wkt{wk > 1 ? 's' : ''}
                </button>
              ))}
            </div>
          </div>
        )}

        {inningsCount === 2 && (
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">Toss Choice</label>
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
                  className={`py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${tossOption === opt.id ? 'bg-[#FF7A1A]/20 border-[#00CFEA] text-[#5CE8FA]' : 'neu-btn text-slate-300'}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleStart}
          disabled={loading}
          className="w-full py-4 rounded-2xl font-extrabold text-base bg-gradient-to-r from-[#FF7A1A] via-[#FF9D42] to-[#00CFEA] text-slate-950 shadow-xl hover:scale-[1.01] active:scale-95 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          <Play className="w-5 h-5 fill-current" />
          <span>{loading ? 'Preparing Match...' : `Challenge ${selectedDiff} AI`}</span>
        </button>
      </div>

      <AuthChoiceModal
        isOpen={showAuth}
        onClose={() => setShowAuth(false)}
        targetMode="COMPUTER"
        onProceed={() => { setShowAuth(false); launchMatch(tossOption !== 'BOWL'); }}
      />
      <TossModal isOpen={showToss} onComplete={(userBats) => { setShowToss(false); launchMatch(userBats); }} opponentName={`Arena AI (${selectedDiff})`} />
    </div>
  );
}
