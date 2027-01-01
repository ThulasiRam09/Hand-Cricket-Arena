import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ArrowRight } from 'lucide-react';

const STEPS = [
  { num: '01', title: 'Choose Action', desc: 'Choose your batting or bowling action.' },
  { num: '02', title: 'Pick Number', desc: 'Select a number.' },
  { num: '03', title: 'Compare Picks', desc: 'Compare your number with your opponent.' },
  { num: '04', title: 'Runs or Wicket', desc: 'Score runs or get the opponent out.' },
  { num: '05', title: 'Win the Match', desc: 'Complete the innings and win the match.' },
];

export default function HowToPlaySteps() {
  return (
    <section className="hub-panel p-5" aria-label="How to play quick guide">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <span className="hub-eyebrow">Quick Guide</span>
          <h2 className="hub-title flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#00C8D8]" />
            <span>HOW TO PLAY</span>
          </h2>
        </div>

        <Link to="/rules" className="hub-link-btn">
          <span>Full How to Play Guide</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="hub-steps-grid">
        {STEPS.map((step) => (
          <div key={step.num} className="hub-step-item">
            <span className="hub-step-num">{step.num}</span>
            <div className="min-w-0">
              <div className="text-xs font-extrabold uppercase tracking-wide text-white">
                {step.title}
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                {step.desc}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
