import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { gameSocket } from '../services/websocket';
import { sound } from '../utils/sound';
import { Copy, Check, Users, Swords, Play, ShieldAlert, Wifi, WifiOff } from 'lucide-react';

export default function WaitingRoomPage() {
  const { roomCode } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [match, setMatch] = useState(null);
  const [copied, setCopied] = useState(false);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadRoom() {
      try {
        const data = await api.getMatchByCode(roomCode);
        setMatch(data);

        // If match is already in progress, redirect directly to live match
        if (data.status === 'IN_PROGRESS') {
          navigate(`/match/${data.id}`);
          return;
        }
      } catch (err) {
        setError(err.message || 'Failed to load room details.');
      } finally {
        setLoading(false);
      }
    }
    loadRoom();

    // Connect WebSocket
    gameSocket.connect(
      roomCode,
      (event) => {
        // Event received from STOMP
        if (event.matchState) {
          setMatch(event.matchState);
          if (event.matchState.status === 'IN_PROGRESS') {
            sound.playCheer();
            navigate(`/match/${event.matchState.id}`);
          }
        }
      },
      (isConnected) => setConnected(isConnected)
    );

    return () => {
      gameSocket.disconnect();
    };
  }, [roomCode, navigate]);

  const handleCopyCode = () => {
    sound.playClick();
    navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleStartMatch = async () => {
    sound.playClick();
    if (!match) return;

    try {
      await api.startMatch(match.id, true);
      gameSocket.startMatch(roomCode);
      sound.playCheer();
      navigate(`/match/${match.id}`);
    } catch (err) {
      setError(err.message || 'Failed to start match.');
    }
  };

  if (loading) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="animate-spin text-3xl mb-3">🏏</div>
        <p className="text-sm text-slate-300">Setting up cricket room...</p>
      </div>
    );
  }

  const players = match?.players || [];
  const player1 = players[0];
  const player2 = players[1];
  const isHost = user && player1 && (user.id === player1.userId || user.username === player1.playerName);

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 sm:py-16">
      <div className="text-center mb-8">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-500/30 text-xs font-semibold text-emerald-300 mb-3">
          {connected ? (
            <span className="flex items-center space-x-1.5 text-emerald-400">
              <Wifi className="w-3.5 h-3.5" />
              <span>Multiplayer Server Connected</span>
            </span>
          ) : (
            <span className="flex items-center space-x-1.5 text-amber-400">
              <WifiOff className="w-3.5 h-3.5" />
              <span>Connecting STOMP...</span>
            </span>
          )}
        </div>
        <h1 className="text-3xl sm:text-4xl font-display uppercase tracking-wider text-white font-bold">
          Match Waiting Room
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Share this room code with your friend to jump into live battle
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-950/60 border border-red-800/60 text-red-200 text-xs flex items-center space-x-2">
          <ShieldAlert className="w-4 h-4 flex-shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Room Code Card */}
      <div className="glass-panel-glow rounded-3xl p-6 sm:p-8 text-center mb-8 border border-emerald-500/40">
        <div className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-2">
          Your Private Room Code
        </div>
        <div className="font-scoreboard text-4xl sm:text-5xl font-bold tracking-widest text-amber-400 mb-4 select-all">
          {roomCode}
        </div>

        <button
          onClick={handleCopyCode}
          className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-emerald-800/60 hover:bg-emerald-700/80 border border-emerald-600/50 text-white text-xs font-bold transition active:scale-95"
        >
          {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          <span>{copied ? 'Room Code Copied!' : 'Copy Code & Share'}</span>
        </button>
      </div>

      {/* Players Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
        {/* Player 1 (Host) */}
        <div className="glass-panel rounded-2xl p-5 border border-emerald-800/40">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-xl">
              👑
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                Host (Player 1)
              </div>
              <div className="text-base font-bold text-white">
                {player1 ? player1.playerName : 'Waiting...'}
              </div>
              <div className="text-xs text-emerald-300 font-semibold mt-0.5">
                Ready for Match
              </div>
            </div>
          </div>
        </div>

        {/* Player 2 (Challenger) */}
        <div className="glass-panel rounded-2xl p-5 border border-emerald-800/40">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-xl">
              ⚔️
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                Challenger (Player 2)
              </div>
              <div className="text-base font-bold text-white">
                {player2 ? player2.playerName : 'Awaiting Friend...'}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                {player2 ? (
                  <span className="text-emerald-300 font-semibold">Joined & Ready</span>
                ) : (
                  <span className="animate-pulse">Waiting to join with code...</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Match Start Button */}
      {player2 ? (
        isHost ? (
          <button
            onClick={handleStartMatch}
            className="w-full py-4 rounded-2xl font-bold text-base bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-black shadow-xl shadow-emerald-950 flex items-center justify-center space-x-2 transition active:scale-95"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Both Players Ready! Start Match Now</span>
          </button>
        ) : (
          <div className="glass-panel rounded-2xl p-4 text-center text-sm font-semibold text-emerald-300 animate-pulse">
            Both players connected! Waiting for the host to bowl the first ball...
          </div>
        )
      ) : (
        <div className="glass-panel rounded-2xl p-4 text-center text-xs text-slate-400">
          Send the room code <strong className="text-amber-400 font-scoreboard">{roomCode}</strong> to your friend. Once they enter it, the match can begin!
        </div>
      )}
    </div>
  );
}
