import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, saveMatchPlayerId } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { sound } from '../utils/sound';
import AuthChoiceModal from '../components/AuthChoiceModal';
import { KeyRound, ArrowRight, ShieldAlert } from 'lucide-react';

export default function JoinRoomPage() {
  const { isAuthenticated, isGuest, user } = useAuth();
  const navigate = useNavigate();
  const [roomCode, setRoomCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showAuth, setShowAuth] = useState(false);

  const performJoin = async () => {
    const code = roomCode.trim().toUpperCase();
    if (!code) { setError('Please enter a room code (e.g. HCA-7K92P).'); return; }
    setLoading(true);
    setError('');
    try {
      const updated = await api.joinRoom({ roomCode: code });
      const me = (user?.id && updated.players?.find((p) => p.userId === user.id))
        || updated.players?.[1]
        || updated.players?.[0];
      if (me?.id) saveMatchPlayerId(updated.id, me.id);
      sound.playCheer();
      navigate(`/room/${updated.roomCode}`);
    } catch (err) {
      setError(err.message || 'Could not find or join that room.');
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sound.playClick();
    if (!isAuthenticated && !isGuest) {
      setShowAuth(true);
      return;
    }
    performJoin();
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="glass-panel-glow rounded-3xl p-6 sm:p-8 space-y-5 text-center">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-cyan-500/30 to-blue-500/20 border border-cyan-400/50 flex items-center justify-center">
          <KeyRound className="w-7 h-7 text-cyan-300" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white">Join Private Room</h1>
          <p className="text-xs text-slate-300 mt-1">Enter the unique room code shared by your friend.</p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-950/60 border border-red-400/50 text-red-200 text-xs flex items-center gap-2 text-left">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
            placeholder="HCA-7K92P"
            maxLength={16}
            className="arena-input w-full text-center font-scoreboard text-2xl font-bold tracking-widest py-3.5 rounded-2xl uppercase"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#00CFEA] to-[#00AFC8] text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 hover:scale-[1.02] transition cursor-pointer disabled:opacity-60"
          >
            <span>{loading ? 'Joining...' : 'Enter Waiting Lobby'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>

      <AuthChoiceModal
        isOpen={showAuth}
        onClose={() => setShowAuth(false)}
        targetMode="MULTIPLAYER"
        onProceed={() => { setShowAuth(false); performJoin(); }}
      />
    </div>
  );
}
