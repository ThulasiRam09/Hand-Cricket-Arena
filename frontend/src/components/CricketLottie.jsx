import React, { Component } from 'react';
import { Lottie } from 'lottie-react';
import { useTheme } from '../context/ThemeContext';
import cricketBallSpin from '../assets/lottie/cricket-ball-spin.json';
import batSwing from '../assets/lottie/bat-swing.json';
import stumpsBreak from '../assets/lottie/stumps-break.json';
import trophyCelebrate from '../assets/lottie/trophy-celebrate.json';

const ANIMATION_MAP = {
  ball: cricketBallSpin,
  bat: batSwing,
  stumps: stumpsBreak,
  trophy: trophyCelebrate,
};

const FALLBACK_EMOJI = {
  ball: '🏏',
  bat: '🏏',
  stumps: '💥',
  trophy: '🏆',
};

class LottieErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export default function CricketLottie({ name = 'ball', loop = true, className = 'w-16 h-16' }) {
  const { reducedMotion } = useTheme();
  const data = ANIMATION_MAP[name] || cricketBallSpin;
  const fallback = (
    <span className={`inline-flex items-center justify-center text-3xl select-none ${className}`} aria-hidden="true">
      {FALLBACK_EMOJI[name] || '🏏'}
    </span>
  );

  if (reducedMotion || typeof window === 'undefined') {
    return fallback;
  }

  return (
    <LottieErrorBoundary fallback={fallback}>
      <div className={className} aria-hidden="true">
        <Lottie src={data} loop={loop} autoplay className="w-full h-full" />
      </div>
    </LottieErrorBoundary>
  );
}
