import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { sound } from '../utils/sound';
import { api, saveMatchPlayerId } from '../services/api';
import { Bot, Users, ArrowRight, AlertCircle, Zap } from 'lucide-react';
import AuthChoiceModal from '../components/AuthChoiceModal';

export default function GameModeSelectPage() {
  const { isAuthenticated, isGuest } = useAuth();
  const navigate = useNavigate();
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [targetAction, setTargetAction] = useState('COMPUTER'); // 'COMPUTER' | 'CREATE_ROOM' | 'JOIN_ROOM'

  const handleSelectComputer = () => {
    sound.playClick();
    if (!isAuthenticated && !isGuest) {
      setTargetAction('COMPUTER');
      setAuthModalOpen(true);
      return;
    }
    navigate('/setup?mode=COMPUTER');
  };

  const handleCreateRoom = () => {
    sound.playClick();
    if (!isAuthenticated) {
      navigate('/login?next=%2Ffriends&reason=friends_auth_required');
      return;
    }
    navigate('/setup?mode=MULTIPLAYER');
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    sound.playClick();
    setJoinError('');

    const cleanCode = joinCode.trim().toUpperCase();
    if (!cleanCode) {
      setJoinError('Please enter a room code.');
      return;
    }

    if (!isAuthenticated) {
      navigate(`/login?next=${encodeURIComponent(`/room/${cleanCode}`)}&reason=friends_auth_required`);
      return;
    }

    setJoining(true);
    try {
      const match = await api.joinMatch({ roomCode: cleanCode });
      const joinedPlayer = match?.players?.[1] || match?.players?.[0];
      if (joinedPlayer?.id) {
        saveMatchPlayerId(match.id, joinedPlayer.id);
      }
      sound.playCheer();
      navigate(`/room/${cleanCode}`);
    } catch (err) {
      setJoinError(err.message || 'Room not found or game already in progress.');
    } finally {
      setJoining(false);
    }
  };

  const handleAuthModalProceed = async () => {
    if (targetAction === 'COMPUTER') {
      navigate('/setup?mode=COMPUTER');
    } else if (targetAction === 'CREATE_ROOM') {
      navigate('/setup?mode=MULTIPLAYER');
    } else if (targetAction === 'JOIN_ROOM' && joinCode.trim()) {
      const cleanCode = joinCode.trim().toUpperCase();
      setJoining(true);
      setJoinError('');
      try {
        const match = await api.joinMatch({ roomCode: cleanCode });
        const joinedPlayer = match?.players?.[1] || match?.players?.[0];
        if (joinedPlayer?.id) {
          saveMatchPlayerId(match.id, joinedPlayer.id);
        }
        sound.playCheer();
        navigate(`/room/${cleanCode}`);
      } catch (err) {
        setJoinError(err.message || 'Room not found or game already in progress.');
      } finally {
        setJoining(false);
      }
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 sm:py-16">
      {/* Auth Gate Modal */}
      <AuthChoiceModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        targetMode={targetAction === 'COMPUTER' ? 'COMPUTER' : 'MULTIPLAYER'}
        onProceed={handleAuthModalProceed}
      />

      <div className="text-center mb-10">
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-blue-950/70 border border-blue-800/50 text-sky-400 text-[11px] font-bold uppercase tracking-widest mb-3">
          <Zap className="w-3.5 h-3.5 text-orange-400" />
          <span>Game Mode</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-display uppercase tracking-wider text-white font-bold">
          Select Game Mode
        </h1>
        <p className="text-sm text-slate-300 mt-1">
          Play offline against AI or test your skills in real-time friend battles
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
        {/* Computer Mode Card */}
        <div
          onClick={handleSelectComputer}
          className="glass-panel-glow rounded-3xl p-6 sm:p-8 border border-blue-500/40 hover:border-sky-400 hover:scale-[1.02] cursor-pointer transition-all duration-300 flex flex-col justify-between group"
        >
          <div>
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600/30 to-cyan-500/20 border border-blue-500/50 flex items-center justify-center text-3xl mb-4 group-hover:rotate-6 transition-transform duration-300">
              🤖
            </div>
            <h2 className="text-2xl font-display uppercase tracking-wide text-white font-bold mb-2">
              Play vs Computer
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed mb-6">
              Instant action against the computer AI. Experience complete two-innings cricket with toss, target chase, and ball-by-ball scorecards.
            </p>
          </div>

          <div className="flex items-center space-x-2 text-sm font-bold text-sky-400 group-hover:text-sky-300">
            <span>Configure Computer Match</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* Friend Multiplayer Card */}
        <div className="glass-panel-glow rounded-3xl p-6 sm:p-8 border border-orange-500/40 hover:border-orange-400 transition-all duration-300 flex flex-col justify-between">
          <div>
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-600/30 to-amber-500/20 border border-orange-500/50 flex items-center justify-center text-3xl mb-4">
              👥
            </div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <h2 className="text-2xl font-display uppercase tracking-wide text-white font-bold">
                Play with Friend
              </h2>
              {!isAuthenticated && (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#FF7A1A]/15 border border-[#FF7A1A]/45 text-[#FF9D42] shrink-0">
                  Account Required
                </span>
              )}
            </div>
            <p className="text-sm text-slate-300 leading-relaxed mb-4">
              Real-time multiplayer over WebSockets! Host a private room with custom rules, or join an active room with a 6-digit code.
            </p>

            <button
              onClick={handleCreateRoom}
              className="w-full py-3.5 px-4 rounded-xl font-bold text-sm bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-slate-950 shadow-lg shadow-orange-950/60 transition-all hover:scale-[1.01] active:scale-95 mb-5 cursor-pointer"
            >
              Host New Match Room
            </button>

            {/* Join Room Form */}
            <form onSubmit={handleJoinRoom} className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                Or Join With Room Code
              </label>
              <div className="flex space-x-2">
                <input
                  type="text"
                  maxLength={10}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="e.g. 7X9K2P"
                  className="flex-1 px-4 py-2.5 rounded-xl bg-blue-950/70 border border-blue-800/60 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-500/30 text-white text-sm font-scoreboard uppercase tracking-wider placeholder:text-slate-600"
                />
                <button
                  type="submit"
                  disabled={joining}
                  className="px-5 py-2.5 rounded-xl font-bold text-sm bg-blue-700/80 hover:bg-blue-600 border border-blue-600/60 text-white transition disabled:opacity-60 cursor-pointer"
                >
                  {joining ? 'Joining...' : 'Join'}
                </button>
              </div>
              {joinError && (
                <div className="text-xs text-red-400 flex items-center space-x-1 mt-1">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{joinError}</span>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
