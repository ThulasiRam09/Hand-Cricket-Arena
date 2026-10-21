import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { sound } from '../utils/sound';
import { LogIn, UserCheck, AlertCircle } from 'lucide-react';

export default function LoginPage() {
  const { login, continueAsGuest } = useAuth();
  const navigate = useNavigate();
  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    sound.playClick();
    setError('');
    setLoading(true);

    try {
      await login(usernameOrEmail, password);
      sound.playCheer();
      navigate('/modes');
    } catch (err) {
      setError(err.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = () => {
    sound.playClick();
    continueAsGuest('Guest Batter');
    navigate('/modes');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-20">
      <div className="glass-panel-glow rounded-3xl p-6 sm:p-8 border border-emerald-500/30">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-2xl mx-auto mb-3">
            🏏
          </div>
          <h1 className="text-2xl font-display uppercase tracking-wider text-white font-bold">
            Sign In to Arena
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Access your stats, match history, and ranked multiplayer
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-950/60 border border-red-800/60 text-red-200 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Username or Email
            </label>
            <input
              type="text"
              required
              value={usernameOrEmail}
              onChange={(e) => setUsernameOrEmail(e.target.value)}
              placeholder="e.g. virat_strike or player@arena.com"
              className="w-full px-4 py-3 rounded-xl bg-emerald-950/60 border border-emerald-800/60 focus:border-emerald-400 focus:outline-none text-white text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-xl bg-emerald-950/60 border border-emerald-800/60 focus:border-emerald-400 focus:outline-none text-white text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl font-bold bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-black shadow-lg shadow-emerald-950/80 transition flex items-center justify-center space-x-2 disabled:opacity-60"
          >
            <LogIn className="w-4 h-4" />
            <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-emerald-900/60 text-center space-y-3">
          <button
            onClick={handleGuest}
            type="button"
            className="w-full py-2.5 rounded-xl font-semibold text-xs text-emerald-300 bg-emerald-950/50 hover:bg-emerald-900/50 border border-emerald-800/40 transition flex items-center justify-center space-x-1.5"
          >
            <UserCheck className="w-4 h-4 text-emerald-400" />
            <span>Continue as Guest (No Login Required)</span>
          </button>

          <p className="text-xs text-slate-400">
            Don't have an account?{' '}
            <Link to="/register" className="text-emerald-400 font-semibold hover:underline">
              Create Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
