import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { sound } from '../utils/sound';
import { api } from '../services/api';
import CricketLottie from '../components/CricketLottie';
import AuthChoiceModal from '../components/AuthChoiceModal';
import { Bot, Users, Trophy, Flame, Zap, Radio, BrainCircuit, ShieldCheck, MessageSquare, ChevronDown, ChevronUp } from 'lucide-react';

const FAQS = [
  { q: 'How does the adaptive AI work?', a: 'It is a modular probabilistic engine combining Laplace-smoothed frequency, exponential recency decay, first-order Markov transitions, and match-phase context. It learns across your matches without secretly rigging outcomes.' },
  { q: 'Is multiplayer fair and cheat-proof?', a: 'Yes! Both players submit numbers secretly. The Spring Boot backend only reveals both picks and updates the authoritative scoreboard after both submissions arrive.' },
  { q: 'How does live voice chat work?', a: 'Voice chat uses real browser WebRTC peer-to-peer audio with STUN/TURN ICE servers. Spring WebSocket handles signaling only — audio is never stored or sent over REST.' },
  { q: 'Can I play single-innings or two-innings matches?', a: 'Yes! Choose Overs (1, 3, 5, 10, 20, 50, or custom) or Wickets (1, 3, 5, 10), and pick either Single Innings or Two Innings chase mode.' },
];

export default function LandingPage() {
  const { isAuthenticated, isGuest } = useAuth();
  const navigate = useNavigate();
  const [topPlayers, setTopPlayers] = useState([]);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [targetPath, setTargetPath] = useState('/ai-arena');
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    api.getLeaderboard(0, 5, 'WINS').then((lb) => {
      if (Array.isArray(lb)) setTopPlayers(lb);
    }).catch(() => {});
  }, []);

  const handlePlayAI = () => {
    sound.playClick();
    navigate('/ai-arena');
  };

  const handlePlayFriends = () => {
    sound.playClick();
    if (!isAuthenticated && !isGuest) {
      setTargetPath('/friends');
      setAuthModalOpen(true);
      return;
    }
    navigate('/friends');
  };

  return (
    <div className="space-y-16 sm:space-y-20 pb-16">
      <AuthChoiceModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        targetMode="MULTIPLAYER"
        onProceed={() => navigate(targetPath)}
      />

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 sm:pt-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center lg:text-left space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-panel border border-[#00CFEA]/40 text-[#00CFEA] text-[11px] font-bold uppercase tracking-widest">
              <Flame className="w-3.5 h-3.5 text-orange-400" />
              <span>Every Number Has a Story. Every Match Is a Battle.</span>
            </div>

            <h1 className="text-4xl sm:text-6xl font-display font-extrabold leading-[1.04] text-white">
              HANDCRICKET <br />
              <span className="gradient-text-arena">ARENA</span>
            </h1>

            <p className="text-lg sm:text-xl font-display font-semibold text-[#00CFEA]">
              Your instincts. Your strategy. Your victory.
            </p>
            <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto lg:mx-0 leading-relaxed">
              Challenge an adaptive AI that learns from your playing history, or battle friends live in private rooms with real-time text chat and peer-to-peer WebRTC voice.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-1">
              <button
                type="button"
                onClick={handlePlayAI}
                className="w-full sm:w-auto px-7 py-4 rounded-2xl font-extrabold text-sm bg-gradient-to-r from-[#FF7A1A] via-[#FF9D42] to-[#00CFEA] text-slate-950 shadow-xl hover:scale-105 active:scale-95 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <Bot className="w-5 h-5" />
                <span>Play Against AI</span>
              </button>
              <button
                type="button"
                onClick={handlePlayFriends}
                className="w-full sm:w-auto px-7 py-4 rounded-2xl font-extrabold text-sm bg-gradient-to-r from-orange-500 to-amber-400 text-slate-950 shadow-xl hover:scale-105 active:scale-95 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <Users className="w-5 h-5" />
                <span>Play With Friends</span>
              </button>
            </div>
          </motion.div>

          {/* Animated Floating Glass Hero Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            className="flex justify-center"
          >
            <div className="glass-panel-glow rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-5 relative">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 rounded-full bg-[#00CFEA]/20 border border-[#00CFEA]/40 text-[#00CFEA] text-[10px] font-bold uppercase tracking-wider">Live Preview</span>
                <span className="text-[11px] font-scoreboard font-bold text-cyan-300">2nd Innings · 4.3 Ov</span>
              </div>
              <div className="flex items-center justify-center gap-4 py-2">
                <CricketLottie name="ball" className="w-24 h-24" />
                <div className="text-left">
                  <div className="font-scoreboard text-5xl font-bold leading-none">
                    <span className="gradient-text-orange">42</span>
                    <span className="text-slate-500 text-3xl">/</span>
                    <span className="text-orange-400">2</span>
                  </div>
                  <div className="text-xs text-slate-300 mt-1 font-scoreboard">Target 68 · Need 26 off 33b</div>
                </div>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {[1, 4, 6, 7, 10].map((n) => (
                  <div key={n} className="neu-btn py-2.5 rounded-xl text-center font-scoreboard text-lg font-bold text-white">
                    {n}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Feature Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-4xl font-display font-extrabold text-white">Built Like a Pro Cricket Platform</h2>
          <p className="text-sm text-slate-300 mt-1">Real backend authority, adaptive intelligence, and live social rooms.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: BrainCircuit, title: 'Adaptive AI (5 Tiers)', desc: 'Frequency, recency decay, Markov transitions & phase context that remember you across matches.', color: 'text-violet-400' },
            { icon: ShieldCheck, title: 'Fair Simultaneous Play', desc: 'Numbers stay secret on the server until both players lock in. Zero peeking or cheating.', color: 'text-[#00CFEA]' },
            { icon: MessageSquare, title: 'Real-Time Room Chat', desc: 'Sanitized, rate-limited STOMP chat with live umpire event pills for wickets and sixes.', color: 'text-cyan-400' },
            { icon: Radio, title: 'WebRTC Voice Chat', desc: 'True peer-to-peer mic audio with speaking indicators and STUN/TURN support.', color: 'text-orange-400' },
          ].map(({ icon: Icon, title, desc, color }) => (
            <div key={title} className="glass-card rounded-3xl p-5 space-y-2.5">
              <Icon className={`w-7 h-7 ${color}`} />
              <h3 className="text-base font-display font-bold text-white">{title}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How To Play */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="glass-panel-glow rounded-3xl p-6 sm:p-10 grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            { step: '01', title: 'Pick 1 to 10', desc: 'Choose your number simultaneously with your opponent.', c: 'text-cyan-300' },
            { step: '02', title: 'Different = Runs', desc: 'If picks differ, the batter scores the number they picked.', c: 'text-[#00CFEA]' },
            { step: '03', title: 'Match = Wicket', desc: 'If both pick the same number, timber! Batter is out.', c: 'text-red-400' },
            { step: '04', title: 'Chase & Win', desc: 'Beat the target score before wickets or overs run out.', c: 'text-amber-300' },
          ].map((s) => (
            <div key={s.step} className="neu-inset rounded-2xl p-4">
              <div className={`font-scoreboard text-2xl font-bold ${s.c}`}>{s.step}</div>
              <div className="text-sm font-bold text-white mt-1">{s.title}</div>
              <p className="text-xs text-slate-300 mt-1">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Top Champions */}
      {topPlayers.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="glass-panel rounded-3xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-display font-bold text-white flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400" />
                <span>Top Arena Champions</span>
              </h2>
              <Link to="/leaderboard" className="text-xs font-bold text-[#00CFEA] hover:underline">Full Leaderboard →</Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              {topPlayers.map((p, i) => (
                <div key={p.userId || i} className="neu-inset rounded-2xl p-3.5 text-center">
                  <div className="text-lg">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${p.rank}`}</div>
                  <div className="text-xs font-bold text-white truncate mt-1">{p.username}</div>
                  <div className="text-[11px] font-scoreboard text-[#00CFEA]">{p.matchesWon} Wins · {p.winPercentage}%</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQ */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 space-y-3">
        <h2 className="text-2xl font-display font-extrabold text-center text-white mb-4 flex items-center justify-center gap-2">
          <Zap className="w-5 h-5 text-[#00CFEA]" />
          <span>Frequently Asked Questions</span>
        </h2>
        {FAQS.map((item, idx) => (
          <div key={idx} className="glass-panel rounded-2xl overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
              className="w-full px-5 py-3.5 flex items-center justify-between text-left text-sm font-bold text-white cursor-pointer"
            >
              <span>{item.q}</span>
              {openFaq === idx ? <ChevronUp className="w-4 h-4 text-[#00CFEA]" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
            </button>
            {openFaq === idx && (
              <div className="px-5 pb-4 text-xs text-slate-300 leading-relaxed">{item.a}</div>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
