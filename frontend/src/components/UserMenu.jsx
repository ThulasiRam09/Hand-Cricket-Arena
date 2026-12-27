import React, { useState, useRef, useEffect } from 'react';
import { LayoutDashboard, User, Users, History, Settings, LogOut, ChevronDown } from 'lucide-react';

export default function UserMenu({ user, onNavigate, onLogout }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const displayName = user?.displayName || user?.username || 'Player';
  const avatar = user?.avatarUrl;

  const items = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, color: 'text-[#00CFEA]' },
    { path: '/profile', label: 'Profile', icon: User, color: 'text-[#FF7A1A]' },
    { path: '/friends', label: 'Friends', icon: Users, color: 'text-[#00CFEA]' },
    { path: '/history', label: 'Match History', icon: History, color: 'text-[#FF9D42]' },
    { path: '/settings', label: 'Settings', icon: Settings, color: 'text-slate-300' },
  ];

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="neu-btn flex items-center gap-2 px-2.5 py-1.5 rounded-2xl cursor-pointer"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open user menu"
      >
        <span className="w-7 h-7 rounded-xl gradient-orange-cyan flex items-center justify-center text-sm font-bold text-white overflow-hidden shrink-0">
          {avatar && avatar.startsWith('http') ? (
            <img src={avatar} alt={displayName} className="w-full h-full object-cover" />
          ) : (
            avatar || displayName.charAt(0).toUpperCase()
          )}
        </span>
        <span className="text-xs font-bold text-white max-w-[96px] truncate hidden sm:inline">
          {displayName}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-56 glass-panel-glow rounded-2xl p-2 z-50 border border-[#00CFEA]/30 space-y-1"
        >
          <div className="px-3 py-2 border-b border-white/10">
            <div className="text-xs font-bold text-white truncate">{displayName}</div>
            {user?.email && <div className="text-[10px] text-slate-400 truncate">{user.email}</div>}
          </div>
          {items.map(({ path, label, icon: Icon, color }) => (
            <button
              key={path}
              type="button"
              role="menuitem"
              onClick={() => { setOpen(false); onNavigate(path); }}
              className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold text-slate-200 hover:bg-white/10 flex items-center gap-2.5 cursor-pointer transition"
            >
              <Icon className={`w-4 h-4 ${color}`} />
              <span>{label}</span>
            </button>
          ))}
          <div className="pt-1 border-t border-white/10">
            <button
              type="button"
              role="menuitem"
              onClick={() => { setOpen(false); onLogout(); }}
              className="w-full px-3 py-2 rounded-xl text-left text-xs font-bold text-red-400 hover:bg-red-500/15 flex items-center gap-2.5 cursor-pointer transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
