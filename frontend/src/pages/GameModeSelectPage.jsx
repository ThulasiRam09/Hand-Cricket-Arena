import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { sound } from '../utils/sound';
import { api } from '../services/api';
import { Bot, Users, KeyRound, ArrowRight, AlertCircle } from 'lucide-react';

export default function GameModeSelectPage() {
  const navigate = useNavigate();
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);

  const handleSelectComputer = () => {
    sound.playClick();
    navigate('/setup?mode=COMPUTER');
  };

  const handleCreateRoom = () => {
    sound.playClick();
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

    setJoining(true);
    try {
      const match = await api.joinMatch({ roomCode: cleanCode });
      sound.playCheer();
      navigate(`/room/${cleanCode}`);
    } catch (err) {
      setJoinError(err.message || 'Room not found or game already in progress.');
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 sm:py-16">
      <div className="text-center mb-10">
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
          className="glass-panel-glow rounded-3xl p-6 sm:p-8 border border-emerald-500/40 hover:border-emerald-400 hover:scale-[1.02] cursor-pointer transition flex flex-col justify-between group"
        >
          <div>
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center text-3xl mb-4 group-hover:rotate-6 transition-transform">
              🤖
            </div>
            <h2 className="text-2xl font-display uppercase tracking-wide text-white font-bold mb-2">
              Play vs Computer
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed mb-6">
              Instant action against the computer AI. Experience complete two-innings cricket with toss, target chase, and ball-by-ball scorecards.
            </p>
          </div>

          <div className="flex items-center space-x-2 text-sm font-bold text-emerald-400 group-hover:text-emerald-300">
            <span>Configure Computer Match</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* Friend Multiplayer Card */}
        <div className="glass-panel-glow rounded-3xl p-6 sm:p-8 border border-amber-500/40 hover:border-amber-400 transition flex flex-col justify-between">
          <div>
            <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-500/50 flex items-center justify-center text-3xl mb-4">
              👥
            </div>
            <h2 className="text-2xl font-display uppercase tracking-wide text-white font-bold mb-2">
              Play with Friend
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed mb-4">
              Real-time multiplayer over WebSockets! Host a private room with custom rules, or join an active room with a 6-digit code.
            </p>

            <button
              onClick={handleCreateRoom}
              className="w-full py-3.5 px-4 rounded-xl font-bold text-sm bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-black shadow-lg shadow-amber-950/60 transition mb-6"
            >
              Host New Match Room
            </button>

            {/* Join Room Form */}
            <form onSubmit={handleJoinRoom} className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                Or Join With Room Code
              </label>
              <div className="flex space-x-2">
                <input
                  type="text"
                  maxLength={10}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="e.g. 7X9K2P"
                  className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-950/80 border border-emerald-800/80 focus:border-amber-400 focus:outline-none text-white text-sm font-scoreboard uppercase tracking-wider"
                />
                <button
                  type="submit"
                  disabled={joining}
                  className="px-5 py-2.5 rounded-xl font-bold text-sm bg-emerald-800/80 hover:bg-emerald-700 border border-emerald-600/60 text-white transition disabled:opacity-60"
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
