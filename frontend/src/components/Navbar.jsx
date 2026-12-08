import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { sound } from '../utils/sound';
import { Trophy, History, BookOpen, Volume2, VolumeX, User, LogOut, Swords, Menu, X, Sparkles } from 'lucide-react';

export default function Navbar() {
  const { user, isAuthenticated, isGuest, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [muted, setMuted] = useState(sound.isSoundMuted());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleToggleSound = () => {
    const isNowMuted = sound.toggleMute();
    setMuted(isNowMuted);
    if (!isNowMuted) sound.playClick();
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="glass-panel sticky top-0 z-50 border-b border-blue-900/40 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center space-x-3 group" onClick={() => sound.playClick()}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-orange-500 flex items-center justify-center shadow-lg shadow-blue-900/50 group-hover:scale-105 group-hover:shadow-orange-500/30 transition-all duration-300">
              <span className="text-xl select-none">🏏</span>
            </div>
            <div>
              <div className="font-display text-2xl tracking-wide uppercase font-bold bg-gradient-to-r from-sky-400 via-blue-200 to-orange-400 bg-clip-text text-transparent">
                HandCricket Arena
              </div>
              <div className="text-[10px] tracking-widest uppercase text-orange-400 font-semibold -mt-1 flex items-center space-x-1">
                <span>Multiplayer Esports</span>
                <span className="w-1 h-1 rounded-full bg-cyan-400"></span>
              </div>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center space-x-1 lg:space-x-2">
            <Link
              to="/modes"
              onClick={() => sound.playClick()}
              className={`px-3 py-2 rounded-xl text-sm font-semibold transition flex items-center space-x-1.5 ${
                isActive('/modes')
                  ? 'bg-blue-600/30 text-sky-300 border border-blue-500/40'
                  : 'text-slate-300 hover:text-white hover:bg-blue-950/40'
              }`}
            >
              <Swords className="w-4 h-4 text-sky-400" />
              <span>Play Match</span>
            </Link>

            <Link
              to="/leaderboard"
              onClick={() => sound.playClick()}
              className={`px-3 py-2 rounded-xl text-sm font-semibold transition flex items-center space-x-1.5 ${
                isActive('/leaderboard')
                  ? 'bg-blue-600/30 text-amber-300 border border-amber-500/40'
                  : 'text-slate-300 hover:text-white hover:bg-blue-950/40'
              }`}
            >
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Leaderboard</span>
            </Link>

            {(isAuthenticated || isGuest) && (
              <Link
                to="/history"
                onClick={() => sound.playClick()}
                className={`px-3 py-2 rounded-xl text-sm font-semibold transition flex items-center space-x-1.5 ${
                  isActive('/history')
                    ? 'bg-blue-600/30 text-sky-300 border border-blue-500/40'
                    : 'text-slate-300 hover:text-white hover:bg-blue-950/40'
                }`}
              >
                <History className="w-4 h-4 text-sky-400" />
                <span>History</span>
              </Link>
            )}

            <Link
              to="/rules"
              onClick={() => sound.playClick()}
              className={`px-3 py-2 rounded-xl text-sm font-semibold transition flex items-center space-x-1.5 ${
                isActive('/rules')
                  ? 'bg-blue-600/30 text-orange-300 border border-orange-500/40'
                  : 'text-slate-300 hover:text-white hover:bg-blue-950/40'
              }`}
            >
              <BookOpen className="w-4 h-4 text-orange-400" />
              <span>Rules</span>
            </Link>
          </div>

          {/* Right Action Buttons */}
          <div className="hidden md:flex items-center space-x-3">
            {/* Audio Toggle */}
            <button
              onClick={handleToggleSound}
              className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-blue-900/30 border border-transparent hover:border-blue-800/40 transition"
              title={muted ? 'Unmute Game Audio' : 'Mute Game Audio'}
            >
              {muted ? <VolumeX className="w-5 h-5 text-red-400" /> : <Volume2 className="w-5 h-5 text-sky-400" />}
            </button>

            {/* Profile or Login */}
            {isAuthenticated ? (
              <div className="flex items-center space-x-2">
                <Link
                  to="/profile"
                  onClick={() => sound.playClick()}
                  className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-blue-950/60 border border-blue-700/50 hover:border-orange-500/50 transition group"
                >
                  <User className="w-4 h-4 text-sky-400 group-hover:text-orange-400 transition" />
                  <span className="text-sm font-semibold text-slate-200">{user?.username}</span>
                </Link>
                <button
                  onClick={() => {
                    sound.playClick();
                    logout();
                    navigate('/');
                  }}
                  className="p-2 rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-950/30 transition"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2.5">
                <Link
                  to="/login"
                  onClick={() => sound.playClick()}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-sky-200 hover:text-white hover:bg-blue-900/40 transition border border-blue-800/40"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  onClick={() => sound.playClick()}
                  className="px-5 py-2 rounded-xl text-sm font-bold bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 hover:from-orange-400 hover:to-amber-400 text-slate-950 shadow-lg shadow-orange-950/70 transition-all hover:scale-105 active:scale-95"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center space-x-2">
            <button
              onClick={handleToggleSound}
              className="p-2 rounded-lg text-slate-300 hover:bg-blue-900/40"
            >
              {muted ? <VolumeX className="w-5 h-5 text-red-400" /> : <Volume2 className="w-5 h-5 text-sky-400" />}
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-200 hover:bg-blue-900/40"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden glass-panel border-t border-blue-900/60 px-4 pt-3 pb-5 space-y-2">
          <Link
            to="/modes"
            onClick={() => { setMobileMenuOpen(false); sound.playClick(); }}
            className="block px-3 py-2.5 rounded-xl text-base font-semibold text-slate-200 hover:bg-blue-900/40"
          >
            Play Match
          </Link>
          <Link
            to="/leaderboard"
            onClick={() => { setMobileMenuOpen(false); sound.playClick(); }}
            className="block px-3 py-2.5 rounded-xl text-base font-semibold text-slate-200 hover:bg-blue-900/40"
          >
            Leaderboard
          </Link>
          {isAuthenticated && (
            <Link
              to="/history"
              onClick={() => { setMobileMenuOpen(false); sound.playClick(); }}
              className="block px-3 py-2.5 rounded-xl text-base font-semibold text-slate-200 hover:bg-blue-900/40"
            >
              Match History
            </Link>
          )}
          <Link
            to="/rules"
            onClick={() => { setMobileMenuOpen(false); sound.playClick(); }}
            className="block px-3 py-2.5 rounded-xl text-base font-semibold text-slate-200 hover:bg-blue-900/40"
          >
            Rules & How to Play
          </Link>
          <div className="pt-3 border-t border-blue-900/60">
            {isAuthenticated ? (
              <div className="flex items-center justify-between">
                <Link
                  to="/profile"
                  onClick={() => { setMobileMenuOpen(false); sound.playClick(); }}
                  className="text-sky-300 font-semibold"
                >
                  Profile ({user?.username})
                </Link>
                <button
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="text-red-400 text-sm font-semibold"
                >
                  Log Out
                </button>
              </div>
            ) : (
              <div className="flex space-x-2 pt-1">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center py-2.5 rounded-xl bg-blue-950/80 border border-blue-800 text-sky-200 font-semibold text-sm"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 font-bold text-sm shadow-md"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
