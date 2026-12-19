import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, getSavedMatchPlayerId, saveMatchPlayerId } from '../services/api';
import { gameSocket } from '../services/websocket';
import { sound } from '../utils/sound';
import AuthChoiceModal from '../components/AuthChoiceModal';
import { Copy, Check, Play, ShieldAlert, Wifi, WifiOff, Link2, UserPlus } from 'lucide-react';

export default function WaitingRoomPage() {
  const { roomCode } = useParams();
  const normalizedCode = (roomCode || '').trim().toUpperCase();
  const { user, isAuthenticated, isGuest } = useAuth();
  const navigate = useNavigate();

  const [match, setMatch] = useState(null);
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [starting, setStarting] = useState(false);
  const [hostBatsFirst, setHostBatsFirst] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [error, setError] = useState('');

  const loadRoom = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const data = await api.getMatchByCode(normalizedCode);
      setMatch(data);
      if (data.status === 'IN_PROGRESS') {
        navigate(`/match/${data.id}`);
      } else if (data.status === 'COMPLETED') {
        navigate(`/match/${data.id}/result`);
      }
    } catch (err) {
      setError(err.message || 'Failed to load room details.');
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [normalizedCode, navigate]);

  useEffect(() => {
    loadRoom(true);

    gameSocket.connect(
      normalizedCode,
      (event) => {
        if (event.type === 'ERROR') {
          setError(event.message || 'Room error occurred.');
          setStarting(false);
          return;
        }
        if (event.matchState) {
          setMatch(event.matchState);
          if (event.matchState.status === 'IN_PROGRESS') {
            sound.playCheer();
            navigate(`/match/${event.matchState.id}`);
          } else if (event.matchState.status === 'COMPLETED') {
            navigate(`/match/${event.matchState.id}/result`);
          }
        }
      },
      (isConnected) => setConnected(isConnected)
    );

    // Lightweight polling safety net while waiting in lobby
    const pollInterval = setInterval(() => {
      loadRoom(false);
    }, 3000);

    return () => {
      clearInterval(pollInterval);
      gameSocket.disconnect();
    };
  }, [normalizedCode, navigate, loadRoom]);

  const handleCopyCode = () => {
    sound.playClick();
    navigator.clipboard.writeText(normalizedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyInviteLink = () => {
    sound.playClick();
    const link = `${window.location.origin}/room/${normalizedCode}`;
    navigator.clipboard.writeText(link);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const performJoinRoom = async () => {
    setJoining(true);
    setError('');
    try {
      const updated = await api.joinMatch({ roomCode: normalizedCode });
      setMatch(updated);
      const token = localStorage.getItem('hca_token');
      const isGuestLocal = localStorage.getItem('hca_is_guest') === 'true';
      const joinedPlayer = (token && !isGuestLocal && user?.id)
        ? updated.players?.find(p => p.userId === user.id)
        : (updated.players?.[1] || updated.players?.[0]);
      if (joinedPlayer?.id) {
        saveMatchPlayerId(updated.id, joinedPlayer.id);
      }
      sound.playCheer();
    } catch (err) {
      setError(err.message || 'Could not join this room.');
    } finally {
      setJoining(false);
    }
  };

  const handleJoinClick = () => {
    sound.playClick();
    if (!isAuthenticated && !isGuest) {
      setAuthModalOpen(true);
      return;
    }
    performJoinRoom();
  };

  const handleStartMatch = async () => {
    sound.playClick();
    if (!match || starting) return;
    setStarting(true);
    setError('');
    try {
      await api.startMatch(match.id, hostBatsFirst);
      sound.playCheer();
      navigate(`/match/${match.id}`);
    } catch (err) {
      setError(err.message || 'Failed to start match.');
      setStarting(false);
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
  const savedPlayerId = match?.id ? getSavedMatchPlayerId(match.id) : null;

  const isPlayer1 = Boolean(
    player1 && (
      (savedPlayerId && savedPlayerId === player1.id) ||
      (user?.id && player1.userId && user.id === player1.userId)
    )
  );
  const isPlayer2 = Boolean(
    player2 && (
      (savedPlayerId && savedPlayerId === player2.id) ||
      (user?.id && player2.userId && user.id === player2.userId)
    )
  );
  const isHost = isPlayer1;
  const isInRoom = isPlayer1 || isPlayer2;
  const canJoinThisRoom = !isInRoom && !player2 && match?.status === 'WAITING_FOR_PLAYERS';

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 sm:py-16">
      <AuthChoiceModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        targetMode="MULTIPLAYER"
        onProceed={() => {
          setAuthModalOpen(false);
          performJoinRoom();
        }}
      />

      <div className="text-center mb-8">
        <div className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold mb-3 border ${
          connected
            ? 'bg-blue-950/70 border-blue-700/50 text-sky-300'
            : 'bg-orange-950/60 border-orange-800/50 text-orange-300'
        }`}>
          {connected ? (
            <><Wifi className="w-3.5 h-3.5" /><span>Live Multiplayer Connected</span></>
          ) : (
            <><WifiOff className="w-3.5 h-3.5" /><span>Connecting Live Server (Auto-Sync Active)...</span></>
          )}
        </div>
        <h1 className="text-3xl sm:text-4xl font-display uppercase tracking-wider text-white font-bold">
          Match Waiting Room
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Share this room code or invite link with your friend to jump into live battle
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-950/60 border border-red-800/60 text-red-200 text-xs flex items-center space-x-2">
          <ShieldAlert className="w-4 h-4 flex-shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Room Code Card */}
      <div className="glass-panel-glow rounded-3xl p-6 sm:p-8 text-center mb-8 border border-blue-500/35">
        <div className="text-xs font-bold uppercase tracking-widest text-sky-400 mb-2">
          Your Private Room Code
        </div>
        <div className="font-scoreboard text-4xl sm:text-5xl font-bold tracking-widest bg-gradient-to-r from-sky-400 via-blue-300 to-orange-400 bg-clip-text text-transparent mb-5 select-all">
          {normalizedCode}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={handleCopyCode}
            className={`inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all active:scale-95 ${
              copied
                ? 'bg-blue-600/30 border border-blue-500/60 text-sky-300'
                : 'bg-orange-500/20 hover:bg-orange-500/30 border border-orange-500/50 text-orange-300 hover:text-orange-200'
            }`}
          >
            {copied ? <Check className="w-4 h-4 text-sky-400" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Room Code Copied!' : 'Copy Code'}</span>
          </button>

          <button
            onClick={handleCopyInviteLink}
            className={`inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all active:scale-95 ${
              copiedLink
                ? 'bg-blue-600/30 border border-blue-500/60 text-sky-300'
                : 'bg-blue-900/50 hover:bg-blue-800/60 border border-blue-700/60 text-sky-200'
            }`}
          >
            {copiedLink ? <Check className="w-4 h-4 text-sky-400" /> : <Link2 className="w-4 h-4" />}
            <span>{copiedLink ? 'Invite Link Copied!' : 'Copy Invite Link'}</span>
          </button>
        </div>
      </div>

      {/* Players Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
        {/* Player 1 (Host) */}
        <div className="glass-panel rounded-2xl p-5 border border-blue-800/40">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600/30 to-indigo-600/20 border border-blue-500/40 flex items-center justify-center text-xl">
              👑
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                Host (Player 1) {isPlayer1 ? '• YOU' : ''}
              </div>
              <div className="text-base font-bold text-white">
                {player1 ? player1.playerName : 'Waiting...'}
              </div>
              <div className="text-xs text-sky-300 font-semibold mt-0.5">
                Ready for Match
              </div>
            </div>
          </div>
        </div>

        {/* Player 2 (Challenger) */}
        <div className="glass-panel rounded-2xl p-5 border border-orange-800/40">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-600/30 to-amber-500/20 border border-orange-500/40 flex items-center justify-center text-xl">
              ⚔️
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-orange-400">
                Challenger (Player 2) {isPlayer2 ? '• YOU' : ''}
              </div>
              <div className="text-base font-bold text-white">
                {player2 ? player2.playerName : 'Awaiting Friend...'}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                {player2 ? (
                  <span className="text-orange-300 font-semibold">Joined & Ready</span>
                ) : (
                  <span className="animate-pulse text-slate-500">Waiting to join with code...</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      {canJoinThisRoom ? (
        <button
          onClick={handleJoinClick}
          disabled={joining}
          className="w-full py-4 rounded-2xl font-bold text-base bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-500 hover:to-sky-400 text-white shadow-xl shadow-blue-950/60 flex items-center justify-center space-x-2.5 transition-all hover:scale-[1.01] active:scale-95 disabled:opacity-60"
        >
          <UserPlus className="w-5 h-5" />
          <span>{joining ? 'Joining Room...' : 'Join Match as Challenger'}</span>
        </button>
      ) : player2 ? (
        isHost ? (
          <div className="space-y-4">
            <div className="glass-panel rounded-2xl p-4 border border-blue-900/50">
              <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400 mb-2 text-center">
                Host Toss Choice — Who Bats First?
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => { sound.playClick(); setHostBatsFirst(true); }}
                  className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                    hostBatsFirst
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                      : 'bg-blue-950/50 border-blue-900/50 text-slate-400 hover:text-white'
                  }`}
                >
                  🏏 {player1?.playerName || 'Host'} Bats First
                </button>
                <button
                  type="button"
                  onClick={() => { sound.playClick(); setHostBatsFirst(false); }}
                  className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                    !hostBatsFirst
                      ? 'bg-orange-500/20 border-orange-400 text-orange-200'
                      : 'bg-blue-950/50 border-blue-900/50 text-slate-400 hover:text-white'
                  }`}
                >
                  ⚾ {player2?.playerName || 'Friend'} Bats First
                </button>
              </div>
            </div>

            <button
              onClick={handleStartMatch}
              disabled={starting}
              className="w-full py-4 rounded-2xl font-bold text-base bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 hover:from-orange-400 hover:to-amber-400 text-slate-950 shadow-xl shadow-orange-950/60 flex items-center justify-center space-x-2.5 transition-all hover:scale-[1.01] active:scale-95 disabled:opacity-60"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>{starting ? 'Starting Match...' : 'Both Players Ready! Start Match Now'}</span>
            </button>
          </div>
        ) : (
          <div className="glass-panel rounded-2xl p-4 text-center text-sm font-semibold text-sky-300 animate-pulse border border-blue-800/40">
            Both players connected! Waiting for {player1?.playerName || 'the host'} to start the match...
          </div>
        )
      ) : (
        <div className="glass-panel rounded-2xl p-4 text-center text-xs text-slate-400 border border-blue-900/30">
          Send the room code <strong className="text-orange-400 font-scoreboard text-sm">{normalizedCode}</strong> or invite link to your friend. Once they join, the match can begin!
        </div>
      )}
    </div>
  );
}
