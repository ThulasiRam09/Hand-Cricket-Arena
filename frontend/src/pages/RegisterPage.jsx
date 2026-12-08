import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { sound } from '../utils/sound';
import { UserPlus, AlertCircle, Mail, CheckCircle2, Globe, Shield, Sparkles } from 'lucide-react';

export default function RegisterPage() {
  const { register, loginWithSocial, continueAsGuest } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState(null);
  const [registeredEmailSuccess, setRegisteredEmailSuccess] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    sound.playClick();
    setError('');

    if (username.length < 3) {
      setError('Username must be at least 3 characters.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      await register(username, email, password);
      sound.playCheer();
      setRegisteredEmailSuccess(email);
      setTimeout(() => {
        navigate('/modes');
      }, 1600);
    } catch (err) {
      setError(err.message || 'Registration failed.');
      setLoading(false);
    }
  };

  const handleSocialRegister = async (provider) => {
    sound.playClick();
    setError('');
    setSocialLoading(provider);

    try {
      const mockEmail = `${provider.toLowerCase()}_champ@handcricket.arena`;
      const mockName = `${provider.charAt(0) + provider.slice(1).toLowerCase()} Champ`;

      await loginWithSocial(provider, mockEmail, mockName);
      sound.playCheer();
      setRegisteredEmailSuccess(mockEmail);
      setTimeout(() => {
        navigate('/modes');
      }, 1600);
    } catch (err) {
      setError(err.message || `Failed to sign up with ${provider}`);
      setSocialLoading(null);
    }
  };

  const handleGuest = () => {
    sound.playClick();
    continueAsGuest('Guest Batter');
    navigate('/modes');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-10 sm:py-16">
      <div className="glass-panel-glow rounded-3xl p-6 sm:p-8 border border-blue-500/30 relative overflow-hidden">
        {/* Glow effects */}
        <div className="absolute top-0 right-0 w-48 h-48 bg-orange-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />

        <div className="text-center mb-6 relative">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-orange-500 via-amber-400 to-yellow-300 flex items-center justify-center text-3xl shadow-lg shadow-orange-950/80 mx-auto mb-3">
            🏆
          </div>
          <h1 className="text-2xl sm:text-3xl font-display uppercase tracking-wider text-white font-bold">
            Create Arena Account
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Unlock multi-device cloud sync, global leaderboards & match records
          </p>
        </div>

        {registeredEmailSuccess && (
          <div className="mb-5 p-4 rounded-2xl bg-blue-950/90 border border-sky-400 text-sky-200 text-xs flex flex-col space-y-1.5 animate-bounce-short">
            <div className="flex items-center space-x-2 font-bold text-sky-300">
              <CheckCircle2 className="w-4 h-4 text-orange-400" />
              <span>Registration Successful!</span>
            </div>
            <p className="text-slate-300">
              A welcome confirmation pass has been dispatched to <strong>{registeredEmailSuccess}</strong>.
            </p>
            <div className="text-[10px] text-orange-300 font-semibold">
              Entering the Arena Turf...
            </div>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-950/60 border border-red-800/60 text-red-200 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* 1-Click Social Sign-Up */}
        <div className="space-y-2 mb-5">
          <button
            type="button"
            onClick={() => handleSocialRegister('GOOGLE')}
            disabled={socialLoading !== null || loading}
            className="w-full py-2.5 px-4 rounded-xl font-semibold text-xs bg-slate-900/80 hover:bg-slate-800 border border-slate-700/70 text-white transition-all flex items-center justify-center space-x-2.5 hover:scale-[1.01] active:scale-95 disabled:opacity-60 cursor-pointer"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg>
            <span>{socialLoading === 'GOOGLE' ? 'Setting up Google account...' : 'Sign up with Google'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSocialRegister('FACEBOOK')}
            disabled={socialLoading !== null || loading}
            className="w-full py-2.5 px-4 rounded-xl font-semibold text-xs bg-blue-900/60 hover:bg-blue-800/70 border border-blue-700/80 text-white transition-all flex items-center justify-center space-x-2.5 hover:scale-[1.01] active:scale-95 disabled:opacity-60 cursor-pointer"
          >
            <svg className="w-4 h-4 fill-[#1877F2] shrink-0" viewBox="0 0 24 24">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
            <span>{socialLoading === 'FACEBOOK' ? 'Setting up Facebook account...' : 'Sign up with Facebook'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSocialRegister('YAHOO')}
            disabled={socialLoading !== null || loading}
            className="w-full py-2.5 px-4 rounded-xl font-semibold text-xs bg-purple-950/50 hover:bg-purple-900/60 border border-purple-800/60 text-purple-200 transition-all flex items-center justify-center space-x-2.5 hover:scale-[1.01] active:scale-95 disabled:opacity-60 cursor-pointer"
          >
            <span className="font-bold text-sm text-purple-400">Y!</span>
            <span>{socialLoading === 'YAHOO' ? 'Setting up Yahoo account...' : 'Sign up with Yahoo'}</span>
          </button>
        </div>

        <div className="relative flex py-2 items-center mb-5">
          <div className="flex-grow border-t border-blue-900/60"></div>
          <span className="flex-shrink mx-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">Or with Email</span>
          <div className="flex-grow border-t border-blue-900/60"></div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Player Username
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. sachin_coverdrive"
              className="w-full px-4 py-3 rounded-xl bg-blue-950/60 border border-blue-800/60 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-500/30 text-white text-sm placeholder:text-slate-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="player@arena.com"
              className="w-full px-4 py-3 rounded-xl bg-blue-950/60 border border-blue-800/60 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-500/30 text-white text-sm placeholder:text-slate-600"
            />
            <p className="text-[10px] text-sky-400/90 mt-1 flex items-center space-x-1">
              <Mail className="w-3 h-3 text-orange-400 shrink-0" />
              <span>A welcome email confirmation will be sent to this address</span>
            </p>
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
              placeholder="At least 6 characters"
              className="w-full px-4 py-3 rounded-xl bg-blue-950/60 border border-blue-800/60 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-500/30 text-white text-sm placeholder:text-slate-600"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl font-bold bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 hover:from-orange-400 hover:to-amber-400 text-slate-950 shadow-lg shadow-orange-950/70 transition-all hover:scale-[1.01] active:scale-95 flex items-center justify-center space-x-2 disabled:opacity-60"
          >
            <UserPlus className="w-4 h-4" />
            <span>{loading ? 'Registering & Dispatching Email...' : 'Sign Up & Send Welcome Pass'}</span>
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-blue-900/60 space-y-3">
          <div className="p-3 rounded-xl bg-blue-950/40 border border-blue-900/40 text-[11px] text-slate-300 space-y-1">
            <div className="flex items-center space-x-1.5 text-sky-400 font-bold uppercase tracking-wider">
              <Globe className="w-3.5 h-3.5" />
              <span>Multi-Device Sync Guarantee</span>
            </div>
            <p>
              By registering, you can sign in from your mobile, tablet, and PC anytime. Your career stats, 50s, 100s, and match history remain synchronized across all devices!
            </p>
          </div>

          <button
            onClick={handleGuest}
            type="button"
            className="w-full py-2.5 rounded-xl font-bold text-xs text-sky-300 bg-blue-950/60 hover:bg-blue-900/50 border border-blue-700/50 transition-all flex items-center justify-center space-x-1.5 hover:scale-[1.01] active:scale-95"
          >
            <span>Skip for now, play as guest on this device &rarr;</span>
          </button>

          <p className="text-xs text-slate-400 text-center">
            Already registered?{' '}
            <Link to="/login" className="text-orange-400 font-semibold hover:underline">
              Sign In &rarr;
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
