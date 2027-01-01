import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ArenaHub from '../components/hub/ArenaHub';

export default function DashboardPage() {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <div className="hub-panel p-8 border-t-2 border-[#00C8D8]">
          <h1 className="text-2xl font-display font-bold text-white mb-2">
            Sign In For Your Dashboard
          </h1>
          <p className="text-sm text-slate-300 mb-5">
            Track your career stats, AI insights, streaks, friends, and achievements across every device.
          </p>
          <div className="flex justify-center gap-3">
            <Link
              to="/login"
              className="px-5 py-2.5 rounded-lg border border-[#29404B] bg-[#0D171C] text-xs font-bold text-white hover:border-[#00C8D8] transition"
            >
              Log In
            </Link>
            <Link
              to="/register"
              className="hub-mode-cta-ai"
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <ArenaHub showPhaseAnalytics />;
}
