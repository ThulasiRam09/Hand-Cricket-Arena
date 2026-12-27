import React from 'react';
import { BookOpen, Swords, Target, Clock, ShieldCheck, CheckCircle2, Globe, Smartphone, Trophy, Sparkles } from 'lucide-react';

export default function RulesPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-10 sm:py-16">
      {/* Header */}
      <div className="text-center mb-12">
        <div className="inline-flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-sky-400 mb-2">
          <BookOpen className="w-4 h-4 text-orange-400" />
          <span>Official Arena Rulebook</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-display uppercase tracking-wider text-white font-bold">
          HandCricket Arena Rules & Guidelines
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl mx-auto">
          From street cricket nostalgia to full-stack competitive platform
        </p>
      </div>

      <div className="space-y-8">
        {/* Core Rules */}
        <div className="glass-panel-glow rounded-3xl p-6 sm:p-8 border border-blue-500/30">
          <h2 className="text-xl font-display uppercase tracking-wider text-white font-bold mb-4 flex items-center space-x-2">
            <Swords className="w-5 h-5 text-orange-400" />
            <span>The Fundamental Rule</span>
          </h2>
          <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
            <p>
              In Hand Cricket, each delivery consists of both players selecting an integer number between <strong>1 and 10</strong> at the same time:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-4">
              <div className="bg-red-950/40 border border-red-800/50 rounded-2xl p-4">
                <div className="text-base font-bold text-red-400 mb-1">🚨 Matching Numbers = OUT!</div>
                <p className="text-xs text-slate-300">
                  If the batter's chosen number is <strong>identical</strong> to the bowler's chosen number, the batter is clean bowled! Zero runs are awarded for that ball, and the wicket counter increases by 1.
                </p>
              </div>

              <div className="bg-blue-950/50 border border-blue-800/60 rounded-2xl p-4">
                <div className="text-base font-bold text-sky-400 mb-1">🏏 Different Numbers = RUNS!</div>
                <p className="text-xs text-slate-300">
                  If the numbers are <strong>different</strong>, the batter successfully scores the exact number they picked. The score is immediately added to the innings total.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Formats: Overs vs Wickets */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-panel rounded-3xl p-6 border border-blue-800/40">
            <h3 className="text-lg font-display uppercase tracking-wider text-white font-bold mb-3 flex items-center space-x-2">
              <Clock className="w-5 h-5 text-sky-400" />
              <span>Overs-Based Mode</span>
            </h3>
            <ul className="space-y-2.5 text-xs text-slate-300">
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-sky-400 flex-shrink-0 mt-0.5" />
                <span>Choose between 1 over (Super Over), 3 overs, 5 overs, 20 overs (T20), 50 overs, or custom.</span>
              </li>
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-sky-400 flex-shrink-0 mt-0.5" />
                <span>Each over contains exactly <strong>6 valid deliveries</strong>.</span>
              </li>
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-sky-400 flex-shrink-0 mt-0.5" />
                <span>Cricket notation display: <code>0.1</code> (1 ball), <code>0.5</code> (5 balls), <code>1.0</code> (completed over).</span>
              </li>
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-sky-400 flex-shrink-0 mt-0.5" />
                <span>Innings ends when either all overs are bowled OR all configured wickets are lost.</span>
              </li>
            </ul>
          </div>

          <div className="glass-panel rounded-3xl p-6 border border-orange-800/40">
            <h3 className="text-lg font-display uppercase tracking-wider text-white font-bold mb-3 flex items-center space-x-2">
              <Target className="w-5 h-5 text-orange-400" />
              <span>Wickets-Based Mode</span>
            </h3>
            <ul className="space-y-2.5 text-xs text-slate-300">
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-orange-400 flex-shrink-0 mt-0.5" />
                <span>Choose 1 wicket (Sudden Death), 3 wickets, 5 wickets, or 10 wickets.</span>
              </li>
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-orange-400 flex-shrink-0 mt-0.5" />
                <span><strong>No over or ball limits!</strong> Batter can keep scoring until all wickets are exhausted.</span>
              </li>
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-orange-400 flex-shrink-0 mt-0.5" />
                <span>High-risk, high-reward format testing true psychological reads.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Milestones & Celebrations Showcase */}
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-blue-900/40">
          <h2 className="text-xl font-display uppercase tracking-wider text-white font-bold mb-4 flex items-center space-x-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <span>In-Game Animations & Milestones</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs text-slate-300">
            <div className="p-3.5 rounded-2xl bg-blue-950/60 border border-blue-800/50">
              <div className="font-bold text-amber-400 mb-1">👏 Half Century (50+)</div>
              Bat raised to the crowd, golden starburst & fanfare chime.
            </div>
            <div className="p-3.5 rounded-2xl bg-blue-950/60 border border-blue-800/50">
              <div className="font-bold text-sky-400 mb-1">💯 Century Ton Up (100+)</div>
              Full confetti fireworks shower and roaring stadium salute.
            </div>
            <div className="p-3.5 rounded-2xl bg-blue-950/60 border border-blue-800/50">
              <div className="font-bold text-orange-400 mb-1">👑 150+ Daddy Innings</div>
              Royal crown badge & electric beam animations.
            </div>
            <div className="p-3.5 rounded-2xl bg-blue-950/60 border border-blue-800/50">
              <div className="font-bold text-purple-400 mb-1">🌟 200+ Double Century</div>
              Cosmic supernova celebration for all-time cricket legends.
            </div>
            <div className="p-3.5 rounded-2xl bg-red-950/40 border border-red-900/50">
              <div className="font-bold text-red-400 mb-1">🦆 Duck Out (0 Runs)</div>
              Comical duck waddle animation with quack quack audio.
            </div>
            <div className="p-3.5 rounded-2xl bg-red-950/40 border border-red-900/50">
              <div className="font-bold text-orange-400 mb-1">💥 Clean Bowled</div>
              Screen shake, splintering stumps and bails sent flying.
            </div>
          </div>
        </div>

        {/* Multi-Device Account vs Single Device Guest Mode */}
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-blue-800/40">
          <h2 className="text-xl font-display uppercase tracking-wider text-white font-bold mb-4 flex items-center space-x-2">
            <Globe className="w-5 h-5 text-sky-400" />
            <span>Multi-Device vs Guest Mode Rules</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-300">
            <div className="p-4 rounded-2xl bg-blue-950/60 border border-blue-800/50 space-y-2">
              <div className="flex items-center space-x-2 text-sky-300 font-bold text-sm">
                <Globe className="w-4 h-4 text-sky-400" />
                <span>Registered Account (Multi-Device)</span>
              </div>
              <p>
                Sign in with your email or 1-click Google (Gmail). You can log in on multiple phones, PCs, or tablets. Your career records, trophies, and leaderboard ranking are automatically synchronized across all your devices.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-orange-950/40 border border-orange-900/50 space-y-2">
              <div className="flex items-center space-x-2 text-orange-300 font-bold text-sm">
                <Smartphone className="w-4 h-4 text-orange-400" />
                <span>Guest Account (This Device Only)</span>
              </div>
              <p>
                No registration required! Jump straight into a match with 1 click. Your match statistics and high scores are preserved locally in this browser on this device.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
