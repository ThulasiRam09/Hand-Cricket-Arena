import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useMatchGuard } from '../context/MatchGuardContext';
import { api } from '../services/api';
import { sound } from '../utils/sound';
import UserMenu from './UserMenu';
import {
  Trophy, History, BookOpen, Volume2, VolumeX, Menu, X, Sun, Moon,
  LayoutDashboard, Bot, Users, BrainCircuit, Bell, Settings, LogOut
} from 'lucide-react';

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
        { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, color: 'text-[#00CFEA]' },
        { path: '/ai-arena', label: 'AI Arena', icon: Bot, color: 'text-[#FF7A1A]' },
        { path: '/friends', label: 'Friends', icon: Users, color: 'text-[#00CFEA]' },
        { path: '/ai-insights', label: 'AI Lab', icon: BrainCircuit, color: 'text-[#FF9D42]' },
        { path: '/leaderboard', label: 'Ranks', icon: Trophy, color: 'text-[#FF7A1A]' },
        { path: '/history', label: 'History', icon: History, color: 'text-[#00CFEA]' },
      ]
    : [
        { path: '/leaderboard', label: 'Leaderboard', icon: Trophy, color: 'text-[#FF7A1A]' },
        { path: '/rules', label: 'How to Play', icon: BookOpen, color: 'text-[#00CFEA]' },
      ];

  return (
    <nav className="glass-panel sticky top-0 z-50 border-b border-[#00CFEA]/20">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className={`flex items-center justify-between gap-2 ${isLiveMatch ? 'h-12' : 'h-16'}`}>
          {/* Logo */}
          <button
            type="button"
            onClick={() => goTo(isAuthenticated ? '/dashboard' : '/')}
            className="flex items-center gap-2.5 group cursor-pointer shrink-0"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl gradient-orange-cyan flex items-center justify-center shadow-lg group-hover:scale-105 transition keep-white">
              <span className="text-lg sm:text-xl select-none">🏏</span>
            </div>
            <div className="text-left">
              <div className="font-display text-lg sm:text-xl font-extrabold leading-none gradient-text-arena">
                HandCricket Arena
              </div>
              <div className="text-[9px] tracking-widest uppercase text-[#00CFEA] font-bold hidden sm:block">
                Every Number Has a Story
              </div>
            </div>
          </button>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-1">
            {navItems.map(({ path, label, icon: Icon, color }) => (
              <button
                key={path}
                type="button"
                onClick={() => goTo(path)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  isActive(path)
                    ? 'bg-[#FF7A1A]/18 text-[#FF7A1A] border border-[#FF7A1A]/45'
                    : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${color}`} />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Right Controls — strictly auth-state aware (NEVER flashes Login/Sign Up while loading) */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="neu-btn p-2 rounded-xl text-[#FF7A1A] cursor-pointer"
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} theme`}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4 text-[#00AFC8]" />}
            </button>

            <button
              type="button"
              onClick={handleToggleSound}
              className="neu-btn p-2 rounded-xl cursor-pointer hidden sm:inline-flex"
              title={muted ? 'Unmute Sound' : 'Mute Sound'}
              aria-label="Toggle sound"
            >
              {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-[#00CFEA]" />}
            </button>

            {loading ? (
              <div className="w-24 h-9 rounded-2xl bg-white/10 animate-pulse" aria-label="Loading account" />
            ) : isAuthenticated ? (
              <>
                <button
                  type="button"
                  onClick={() => goTo('/friends')}
                  className="neu-btn relative p-2 rounded-xl text-[#00CFEA] cursor-pointer hidden sm:inline-flex"
                  title="Notifications & Invites"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#FF7A1A] text-white text-[9px] font-bold flex items-center justify-center keep-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>
                <UserMenu user={user} onNavigate={goTo} onLogout={handleLogout} />
              </>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => goTo('/login')}
                  className="px-4 py-1.5 rounded-xl text-xs font-bold text-white neu-btn cursor-pointer"
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => goTo('/register')}
                  className="btn-primary-orange px-4 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer"
                >
                  Sign Up
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden neu-btn p-2 rounded-xl text-white cursor-pointer"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden glass-panel-glow border-t border-[#00CFEA]/20 px-4 py-3 space-y-1.5">
          {navItems.map(({ path, label, icon: Icon, color }) => (
            <button
              key={path}
              type="button"
              onClick={() => goTo(path)}
              className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2.5 cursor-pointer ${
                isActive(path) ? 'bg-[#FF7A1A]/18 text-[#FF7A1A]' : 'text-slate-200 hover:bg-white/5'
              }`}
            >
              <Icon className={`w-4 h-4 ${color}`} />
              <span>{label}</span>
            </button>
          ))}
          {!loading && isAuthenticated && (
            <>
              <button type="button" onClick={() => goTo('/settings')} className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2.5 text-slate-200 hover:bg-white/5 cursor-pointer">
                <Settings className="w-4 h-4 text-[#00CFEA]" />
                <span>Settings</span>
              </button>
              <button type="button" onClick={handleLogout} className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2.5 text-red-400 hover:bg-red-500/15 cursor-pointer">
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </>
          )}
          {!loading && !isAuthenticated && (
            <div className="pt-2 border-t border-white/10 flex gap-2">
              <button type="button" onClick={() => goTo('/login')} className="flex-1 py-2.5 rounded-xl neu-btn text-xs font-bold text-white cursor-pointer">Log In</button>
              <button type="button" onClick={() => goTo('/register')} className="flex-1 py-2.5 rounded-xl btn-primary-orange text-xs font-extrabold cursor-pointer">Sign Up</button>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}
