import React from 'react';
import { BookOpen, Swords, Target, Clock, ShieldCheck, CheckCircle2 } from 'lucide-react';

export default function RulesPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-10 sm:py-16">
      {/* Header */}
      <div className="text-center mb-12">
        <div className="inline-flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
          <BookOpen className="w-4 h-4" />
          <span>Official Rulebook</span>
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
        <div className="glass-panel-glow rounded-3xl p-6 sm:p-8 border border-emerald-500/30">
          <h2 className="text-xl font-display uppercase tracking-wider text-white font-bold mb-4 flex items-center space-x-2">
            <Swords className="w-5 h-5 text-emerald-400" />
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

              <div className="bg-emerald-950/40 border border-emerald-800/50 rounded-2xl p-4">
                <div className="text-base font-bold text-emerald-400 mb-1">🏏 Different Numbers = RUNS!</div>
                <p className="text-xs text-slate-300">
                  If the numbers are <strong>different</strong>, the batter successfully scores the exact number they picked. The score is immediately added to the innings total.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Formats: Overs vs Wickets */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-panel rounded-3xl p-6 border border-emerald-800/40">
            <h3 className="text-lg font-display uppercase tracking-wider text-white font-bold mb-3 flex items-center space-x-2">
              <Clock className="w-5 h-5 text-emerald-400" />
              <span>Overs-Based Mode</span>
            </h3>
            <ul className="space-y-2.5 text-xs text-slate-300">
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <span>Choose between 1 over (Super Over), 3 overs, 5 overs, 20 overs (T20), 50 overs, or custom.</span>
              </li>
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <span>Each over contains exactly <strong>6 valid deliveries</strong>.</span>
              </li>
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <span>Cricket notation display: <code>0.1</code> (1 ball), <code>0.5</code> (5 balls), <code>1.0</code> (completed over).</span>
              </li>
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <span>Innings ends when either all overs are bowled OR all configured wickets are lost.</span>
              </li>
            </ul>
          </div>

          <div className="glass-panel rounded-3xl p-6 border border-emerald-800/40">
            <h3 className="text-lg font-display uppercase tracking-wider text-white font-bold mb-3 flex items-center space-x-2">
              <Target className="w-5 h-5 text-amber-400" />
              <span>Wickets-Based Mode</span>
            </h3>
            <ul className="space-y-2.5 text-xs text-slate-300">
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <span>Choose 1 wicket (Sudden Death), 3 wickets, 5 wickets, or 10 wickets.</span>
              </li>
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <span><strong>No over or ball limits!</strong> Batter can keep scoring until all wickets are exhausted.</span>
              </li>
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <span>High-risk, high-reward format testing true psychological reads.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Innings & Target Chase */}
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-emerald-800/40">
          <h2 className="text-xl font-display uppercase tracking-wider text-white font-bold mb-4 flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <span>Two-Innings Match & Chase Logic</span>
          </h2>
          <div className="space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
            <p>
              1. <strong>First Innings:</strong> Team A bats and Team B bowls. Runs accumulate until the over limit is exhausted or all wickets fall.
            </p>
            <p>
              2. <strong>Target Calculation:</strong> The second innings target is set to <code>First Innings Runs + 1</code>.
            </p>
            <p>
              3. <strong>Immediate Win on Chase:</strong> In the second innings, if Team B reaches or exceeds the target, the match concludes <strong>immediately</strong>, declaring Team B the winner with wickets/balls to spare.
            </p>
            <p>
              4. <strong>Defending Win:</strong> If Team B loses all wickets or runs out of deliveries before reaching the target, Team A wins by the run deficit.
            </p>
            <p>
              5. <strong>Tie:</strong> If Team B finishes with exactly <code>Target - 1</code> (equal runs), the match is declared a <strong>TIE</strong>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
