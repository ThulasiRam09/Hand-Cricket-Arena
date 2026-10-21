import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { sound } from '../utils/sound';
import { Trophy, History, BookOpen, Volume2, VolumeX, User, LogOut, Swords, Menu, X } from 'lucide-react';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [muted, setMuted] = useState(sound.isSoundMuted());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleToggleSound = () => {
    const isNowMuted = sound.toggleMute();
    setMuted(isNowMuted);
    if (!isNowMuted) sound.playClick();
  };

  return (
    <nav className="glass-panel sticky top-0 z-50 border-b border-emerald-900/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center space-x-3 group" onClick={() => sound.playClick()}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-green-700 flex items-center justify-center shadow-lg shadow-emerald-950/60 group-hover:scale-105 transition-transform">
              <span className="text-xl">🏏</span>
            </div>
            <div>
              <div className="font-display text-2xl tracking-wide uppercase font-bold bg-gradient-to-r from-emerald-400 via-green-200 to-emerald-400 bg-clip-text text-transparent">
                HandCricket Arena
              </div>
              <div className="text-[10px] tracking-widest uppercase text-emerald-400/80 -mt-1 font-semibold">
                Multiplayer Platform
              </div>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center space-x-1 lg:space-x-2">
            <Link
              to="/modes"
              onClick={() => sound.playClick()}
              className="px-3 py-2 rounded-lg text-sm font-medium text-emerald-100/90 hover:text-white hover:bg-emerald-800/40 transition flex items-center space-x-1.5"
            >
              <Swords className="w-4 h-4 text-emerald-400" />
              <span>Play Match</span>
            </Link>

            <Link
              to="/leaderboard"
              onClick={() => sound.playClick()}
              className="px-3 py-2 rounded-lg text-sm font-medium text-emerald-100/90 hover:text-white hover:bg-emerald-800/40 transition flex items-center space-x-1.5"
            >
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Leaderboard</span>
            </Link>

            {isAuthenticated && (
              <Link
                to="/history"
                onClick={() => sound.playClick()}
                className="px-3 py-2 rounded-lg text-sm font-medium text-emerald-100/90 hover:text-white hover:bg-emerald-800/40 transition flex items-center space-x-1.5"
              >
                <History className="w-4 h-4 text-emerald-400" />
                <span>History</span>
              </Link>
            )}

            <Link
              to="/rules"
              onClick={() => sound.playClick()}
              className="px-3 py-2 rounded-lg text-sm font-medium text-emerald-100/90 hover:text-white hover:bg-emerald-800/40 transition flex items-center space-x-1.5"
            >
              <BookOpen className="w-4 h-4 text-emerald-400" />
              <span>Rules</span>
            </Link>
          </div>

          {/* Right Action Buttons */}
          <div className="hidden md:flex items-center space-x-3">
            {/* Audio Toggle */}
            <button
              onClick={handleToggleSound}
              className="p-2 rounded-lg text-emerald-300 hover:text-white hover:bg-emerald-800/40 transition"
              title={muted ? 'Unmute Game Audio' : 'Mute Game Audio'}
            >
              {muted ? <VolumeX className="w-5 h-5 text-red-400" /> : <Volume2 className="w-5 h-5 text-emerald-400" />}
            </button>

            {/* Profile or Login */}
            {isAuthenticated ? (
              <div className="flex items-center space-x-2">
                <Link
                  to="/profile"
                  onClick={() => sound.playClick()}
                  className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-emerald-900/60 border border-emerald-700/50 hover:bg-emerald-800/60 transition"
                >
                  <User className="w-4 h-4 text-emerald-400" />
                  <span className="text-sm font-medium text-emerald-200">{user?.username}</span>
                </Link>
                <button
                  onClick={() => {
                    sound.playClick();
                    logout();
                    navigate('/');
                  }}
                  className="p-2 rounded-lg text-emerald-400/80 hover:text-red-400 hover:bg-red-950/40 transition"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  onClick={() => sound.playClick()}
                  className="px-4 py-1.5 rounded-lg text-sm font-semibold text-emerald-200 hover:text-white hover:bg-emerald-800/40 transition"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  onClick={() => sound.playClick()}
                  className="px-4 py-1.5 rounded-lg text-sm font-bold bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-black shadow-lg shadow-emerald-950/80 transition"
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
              className="p-2 rounded-lg text-emerald-300 hover:bg-emerald-800/40"
            >
              {muted ? <VolumeX className="w-5 h-5 text-red-400" /> : <Volume2 className="w-5 h-5 text-emerald-400" />}
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-emerald-200 hover:bg-emerald-800/40"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden glass-panel border-t border-emerald-900/60 px-4 pt-2 pb-4 space-y-1">
          <Link
            to="/modes"
            onClick={() => { setMobileMenuOpen(false); sound.playClick(); }}
            className="block px-3 py-2 rounded-lg text-base font-medium text-emerald-100 hover:bg-emerald-800/40"
          >
            Play Match
          </Link>
          <Link
            to="/leaderboard"
            onClick={() => { setMobileMenuOpen(false); sound.playClick(); }}
            className="block px-3 py-2 rounded-lg text-base font-medium text-emerald-100 hover:bg-emerald-800/40"
          >
            Leaderboard
          </Link>
          {isAuthenticated && (
            <Link
              to="/history"
              onClick={() => { setMobileMenuOpen(false); sound.playClick(); }}
              className="block px-3 py-2 rounded-lg text-base font-medium text-emerald-100 hover:bg-emerald-800/40"
            >
              Match History
            </Link>
          )}
          <Link
            to="/rules"
            onClick={() => { setMobileMenuOpen(false); sound.playClick(); }}
            className="block px-3 py-2 rounded-lg text-base font-medium text-emerald-100 hover:bg-emerald-800/40"
          >
            Rules & How to Play
          </Link>
          <div className="pt-3 border-t border-emerald-900/60">
            {isAuthenticated ? (
              <div className="flex items-center justify-between">
                <Link
                  to="/profile"
                  onClick={() => { setMobileMenuOpen(false); sound.playClick(); }}
                  className="text-emerald-300 font-semibold"
                >
                  Profile ({user?.username})
                </Link>
                <button
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="text-red-400 text-sm font-medium"
                >
                  Log Out
                </button>
              </div>
            ) : (
              <div className="flex space-x-2 pt-1">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center py-2 rounded-lg bg-emerald-900/80 text-emerald-200 font-semibold text-sm"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center py-2 rounded-lg bg-emerald-500 text-black font-bold text-sm"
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
