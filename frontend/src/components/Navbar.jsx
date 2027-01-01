import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useMatchGuard } from '../context/MatchGuardContext';
import { api } from '../services/api';
import { sound } from '../utils/sound';
import UserMenu from './UserMenu';
import {
  Home, Trophy, BookOpen, Volume2, VolumeX, Menu, X, Sun, Moon,
  LayoutDashboard, Bot, Users, Bell, Settings, LogOut
} from 'lucide-react';

function ArenaCrestLogo() {
  return (
    <svg viewBox="0 0 40 40" className="w-8 h-8 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id="hcaLogoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FF8A1D" />
          <stop offset="100%" stopColor="#00C8D8" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="37" height="37" rx="10" fill="#13232C" stroke="url(#hcaLogoGrad)" strokeWidth="2" />
      <path d="M13 28L25 11" stroke="#FF8A1D" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M23.5 11L27 13.5L22.5 20L19 17.5L23.5 11Z" fill="#FF8A1D" />
      <circle cx="25.5" cy="25.5" r="4.8" fill="#00C8D8" />
      <path d="M22.2 22.8C24.4 24.4 25.8 26.2 27 28.6" stroke="#0D171C" strokeWidth="1.2" strokeDasharray="1.6 1.2" />
    </svg>
  );
}

export default function Navbar() {
  const { user, isAuthenticated, loading, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { attemptLeaveMatch } = useMatchGuard();
  const navigate = useNavigate();
  const location = useLocation();
  const [muted, setMuted] = useState(sound.isSoundMuted());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) { setUnreadCount(0); return; }
    api.getNotifications().then((d) => setUnreadCount(d?.unreadCount || 0)).catch(() => {});
  }, [isAuthenticated, location.pathname]);

  const goTo = (path) => {
    sound.playClick();
    setMobileMenuOpen(false);
    attemptLeaveMatch(() => navigate(path));
  };

  const handleLogout = () => {
    attemptLeaveMatch(() => {
      logout();
      navigate('/');
    });
  };

  const handleToggleSound = () => {
    const isNowMuted = sound.toggleMute();
    setMuted(isNowMuted);
    if (!isNowMuted) sound.playClick();
  };

  const isActive = (path) => location.pathname === path;
  const isLiveMatch = location.pathname.startsWith('/match/') && !location.pathname.endsWith('/result');

  const navItems = isAuthenticated
    ? [
        { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { path: '/ai-arena', label: 'AI Arena', icon: Bot },
        { path: '/friends', label: 'Friends', icon: Users },
        { path: '/leaderboard', label: 'Leaderboard', icon: Trophy },
        { path: '/rules', label: 'How to Play', icon: BookOpen },
      ]
    : [
        { path: '/', label: 'Home', icon: Home },
        { path: '/leaderboard', label: 'Leaderboard', icon: Trophy },
        { path: '/rules', label: 'How to Play', icon: BookOpen },
      ];

  return (
    <nav className="hub-navbar sticky top-0 z-50">
      <div className="max-w-[1320px] mx-auto px-3 sm:px-5">
        <div className={`flex items-center justify-between gap-2 ${isLiveMatch ? 'h-12' : 'h-14'}`}>
          {/* LEFT: Custom Logo + Name + Compact Tagline */}
          <button
            type="button"
            onClick={() => goTo(isAuthenticated ? '/dashboard' : '/')}
            className="flex items-center gap-2.5 group cursor-pointer shrink-0"
          >
            <span className="group-hover:scale-105 transition-transform duration-150">
              <ArenaCrestLogo />
            </span>
            <div className="text-left">
              <div className="font-display text-base sm:text-lg font-extrabold leading-none tracking-tight text-white">
                HandCricket <span className="text-[#FF8A1D]">Arena</span>
              </div>
              <div className="text-[9px] tracking-[0.14em] uppercase text-[#00C8D8] font-bold hidden sm:block leading-tight mt-0.5">
                Every Number Has a Story
              </div>
            </div>
          </button>

          {/* CENTER: Compact Navigation */}
          <div className="hidden lg:flex items-center gap-1" role="navigation" aria-label="Main navigation">
            {navItems.map(({ path, label, icon: Icon }) => (
              <button
                key={path}
                type="button"
                onClick={() => goTo(path)}
                className={`hub-nav-link cursor-pointer ${isActive(path) ? 'hub-nav-link-active' : ''}`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* RIGHT: Theme + Sound + Notifications + Auth Control */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="hub-icon-btn cursor-pointer"
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} theme`}
              aria-label="Toggle theme"
            >
              {theme === 'dark'
                ? <Sun className="w-4 h-4 text-[#FFC247]" />
                : <Moon className="w-4 h-4 text-[#007C94]" />}
            </button>

            <button
              type="button"
              onClick={handleToggleSound}
              className="hub-icon-btn cursor-pointer hidden sm:inline-flex"
              title={muted ? 'Unmute Sound' : 'Mute Sound'}
              aria-label="Toggle sound"
            >
              {muted
                ? <VolumeX className="w-4 h-4 text-red-400" />
                : <Volume2 className="w-4 h-4 text-[#00C8D8]" />}
            </button>

            {loading ? (
              <div className="w-24 h-8 rounded-lg hub-skeleton" aria-label="Loading account" />
            ) : isAuthenticated ? (
              <>
                <button
                  type="button"
                  onClick={() => goTo('/friends')}
                  className="hub-icon-btn relative cursor-pointer hidden sm:inline-flex"
                  title="Notifications & Invites"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4 text-[#00C8D8]" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#FF8A1D] text-white text-[9px] font-bold flex items-center justify-center keep-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>
                <UserMenu user={user} onNavigate={goTo} onLogout={handleLogout} />
              </>
            ) : (
              <div className="hidden md:flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => goTo('/login')}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-white border border-[#29404B] bg-[#172630] hover:border-[#00C8D8] transition cursor-pointer hub-btn-press"
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => goTo('/register')}
                  className="btn-primary-orange px-3.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer hub-btn-press"
                >
                  Sign Up
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden hub-icon-btn text-white cursor-pointer"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden hub-navbar px-4 py-3 space-y-1.5">
          {navItems.map(({ path, label, icon: Icon }) => (
            <button
              key={path}
              type="button"
              onClick={() => goTo(path)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-2.5 cursor-pointer ${
                isActive(path)
                  ? 'bg-[#00C8D8]/15 text-[#00C8D8] border border-[#00C8D8]/35'
                  : 'text-slate-200 hover:bg-white/5'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={handleToggleSound}
            className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-2.5 text-slate-200 hover:bg-white/5 cursor-pointer sm:hidden"
          >
            {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-[#00C8D8]" />}
            <span>{muted ? 'Unmute Sound' : 'Mute Sound'}</span>
          </button>
          {!loading && isAuthenticated && (
            <>
              <button type="button" onClick={() => goTo('/settings')} className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-2.5 text-slate-200 hover:bg-white/5 cursor-pointer">
                <Settings className="w-4 h-4 text-[#00C8D8]" />
                <span>Settings</span>
              </button>
              <button type="button" onClick={handleLogout} className="w-full text-left px-3 py-2 rounded-lg text-sm font-bold flex items-center gap-2.5 text-red-400 hover:bg-red-500/15 cursor-pointer">
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </>
          )}
          {!loading && !isAuthenticated && (
            <div className="pt-2 border-t border-white/10 flex gap-2">
              <button type="button" onClick={() => goTo('/login')} className="flex-1 py-2.5 rounded-lg border border-[#29404B] bg-[#172630] text-xs font-bold text-white cursor-pointer">Log In</button>
              <button type="button" onClick={() => goTo('/register')} className="flex-1 py-2.5 rounded-lg btn-primary-orange text-xs font-extrabold cursor-pointer">Sign Up</button>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}
