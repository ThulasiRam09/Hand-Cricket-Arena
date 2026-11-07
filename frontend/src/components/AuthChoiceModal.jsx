import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { sound } from '../utils/sound';
import { X, Sparkles, User, Shield, AlertCircle, Smartphone, Cloud, ArrowRight } from 'lucide-react';

/**
 * AuthChoiceModal — Prompt shown before playing a game:
 * Allows user to choose between:
 * 1. Social Login (Google, Facebook, Yahoo) or Email Login (Multi-device cloud synced)
 * 2. Play as Guest (Instant play, device-only records)
 */
export default function AuthChoiceModal({ isOpen, onClose, onProceed, targetMode = 'COMPUTER' }) {
  const { loginWithSocial, continueAsGuest } = useAuth();
  const navigate = useNavigate();

  const [guestName, setGuestName] = useState('Guest Batter');
  const [socialLoading, setSocialLoading] = useState(null);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSocial = async (provider) => {
    setError('');
    setSocialLoading(provider);
    sound.playClick();
    try {
      const mockEmail = `${provider.toLowerCase()}_player@handcricket.arena`;
      const mockName = `${provider.charAt(0) + provider.slice(1).toLowerCase()} Cricketer`;

      await loginWithSocial(provider, mockEmail, mockName);
      sound.playCheer();
      if (onProceed) {
        onProceed();
      } else {
        navigate(`/setup?mode=${targetMode}`);
      }
      if (onClose) onClose();
    } catch (err) {
      setError(err.message || `Failed to sign in with ${provider}`);
    } finally {
      setSocialLoading(null);
    }
  };

  const handleGuestSubmit = (e) => {
    e.preventDefault();
    sound.playClick();
    const finalName = guestName.trim() || 'Guest Batter';
    continueAsGuest(finalName);
    sound.playBatHit();
    if (onProceed) {
      onProceed();
    } else {
      navigate(`/setup?mode=${targetMode}`);
    }
    if (onClose) onClose();
  };

  const handleGoToEmailLogin = () => {
    sound.playClick();
    if (onClose) onClose();
    navigate('/login');
  };

  const handleGoToEmailRegister = () => {
    sound.playClick();
    if (onClose) onClose();
    navigate('/register');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 select-none animate-fade-in">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-md"
        onClick={() => {
          sound.playClick();
          if (onClose) onClose();
        }}
      />

      {/* Modal Container */}
      <div className="relative z-10 max-w-lg w-full rounded-3xl p-6 sm:p-8 glass-panel-glow border border-blue-500/40 shadow-2xl overflow-hidden animate-pop-bounce">
        {/* Glow orbs */}
        <div className="absolute top-0 right-0 w-48 h-48 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-orange-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Close Button */}
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            if (onClose) onClose();
          }}
          className="absolute top-4 right-4 p-2 rounded-full bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700 transition hover:scale-105 active:scale-95 z-20"
          title="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="text-center mb-6 relative">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-orange-500 flex items-center justify-center text-3xl shadow-xl shadow-blue-950/80 mx-auto mb-3">
            🏏
          </div>
          <h2 className="text-2xl sm:text-3xl font-display uppercase tracking-wider text-white font-bold">
            Enter HandCricket Arena
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            Choose how you want to play before stepping onto the pitch
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-950/60 border border-red-800/60 text-red-200 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-5">
          {/* OPTION 1: SIGN IN / SOCIAL LOGIN */}
          <div className="rounded-2xl p-4 bg-blue-950/60 border border-blue-800/60 relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-white flex items-center space-x-1.5">
                <Cloud className="w-4 h-4 text-sky-400" />
                <span>Option 1: Sign In With Account</span>
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/40">
                Multi-Device Cloud Sync
              </span>
            </div>
            <p className="text-[11px] text-slate-300 mb-3 leading-relaxed">
              Play across phones, laptops & tablets with cloud career stats, milestone trophies, and welcome confirmation email.
            </p>

            {/* Social Buttons: Google, Facebook, Yahoo */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {/* Google Button */}
              <button
                type="button"
                onClick={() => handleSocial('GOOGLE')}
                disabled={socialLoading !== null}
                className="py-2.5 px-3 rounded-xl font-semibold text-xs bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-white transition-all flex items-center justify-center space-x-2 hover:scale-[1.02] active:scale-95 disabled:opacity-60 shadow-sm"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>{socialLoading === 'GOOGLE' ? '...' : 'Google'}</span>
              </button>

              {/* Facebook Button */}
              <button
                type="button"
                onClick={() => handleSocial('FACEBOOK')}
                disabled={socialLoading !== null}
                className="py-2.5 px-3 rounded-xl font-semibold text-xs bg-blue-900/60 hover:bg-blue-800/70 border border-blue-700/80 text-white transition-all flex items-center justify-center space-x-2 hover:scale-[1.02] active:scale-95 disabled:opacity-60 shadow-sm"
              >
                <svg className="w-4 h-4 fill-[#1877F2] shrink-0" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
                <span>{socialLoading === 'FACEBOOK' ? '...' : 'Facebook'}</span>
              </button>

              {/* Yahoo Button */}
              <button
                type="button"
                onClick={() => handleSocial('YAHOO')}
                disabled={socialLoading !== null}
                className="py-2.5 px-3 rounded-xl font-semibold text-xs bg-purple-950/60 hover:bg-purple-900/70 border border-purple-800/80 text-purple-200 transition-all flex items-center justify-center space-x-2 hover:scale-[1.02] active:scale-95 disabled:opacity-60 shadow-sm"
              >
                <span className="font-bold text-sm text-purple-400">Y!</span>
                <span>{socialLoading === 'YAHOO' ? '...' : 'Yahoo'}</span>
              </button>
            </div>

            {/* Email Login/Register Links */}
            <div className="mt-3 pt-2.5 border-t border-blue-900/60 flex items-center justify-between text-[11px]">
              <button
                type="button"
                onClick={handleGoToEmailLogin}
                className="text-sky-300 hover:text-white font-semibold flex items-center space-x-1"
              >
                <span>Sign In with Email</span>
                <ArrowRight className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={handleGoToEmailRegister}
                className="text-orange-400 hover:text-orange-300 font-semibold"
              >
                New? Register Account
              </button>
            </div>
          </div>

          {/* DIVIDER */}
          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-700/60"></div>
            <span className="flex-shrink mx-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">OR</span>
            <div className="flex-grow border-t border-slate-700/60"></div>
          </div>

          {/* OPTION 2: PLAY AS GUEST */}
          <form
            onSubmit={handleGuestSubmit}
            className="rounded-2xl p-4 bg-orange-950/40 border border-orange-800/50 relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-white flex items-center space-x-1.5">
                <Smartphone className="w-4 h-4 text-orange-400" />
                <span>Option 2: Play as Guest</span>
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-500/20 text-orange-300 border border-orange-500/40">
                This Device Only
              </span>
            </div>
            <p className="text-[11px] text-slate-300 mb-3 leading-relaxed">
              No registration or email required. Play immediately! Stats and records are saved strictly on this device.
            </p>

            <div className="flex items-center space-x-2">
              <div className="relative flex-1">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Enter guest name"
                  maxLength={18}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-900/80 border border-orange-800/60 text-white text-xs placeholder:text-slate-600 focus:outline-none focus:border-orange-500"
                />
              </div>

              <button
                type="submit"
                className="py-2.5 px-5 rounded-xl font-bold text-xs bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-slate-950 shadow-lg shadow-orange-950/70 transition-all hover:scale-105 active:scale-95 shrink-0"
              >
                Play Now 🚀
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
