import React, { useEffect, useState, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, getSavedMatchPlayerId, saveMatchPlayerId } from '../services/api';
import { gameSocket } from '../services/websocket';
import { sound } from '../utils/sound';
import AuthChoiceModal from '../components/AuthChoiceModal';
import { Copy, Check, Play, ShieldAlert, Wifi, WifiOff, Link2, UserPlus, Coins, Radio, User } from 'lucide-react';

export default function WaitingRoomPage() {
  const { roomCode } = useParams();
  const normalizedCode = (roomCode || '').trim().toUpperCase();
  const { user, isAuthenticated, isGuest, continueAsGuest } = useAuth();
  const navigate = useNavigate();

  const [match, setMatch] = useState(null);
  const [guestName, setGuestName] = useState('Guest Challenger');
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [starting, setStarting] = useState(false);
  const [tossing, setTossing] = useState(false);
  const [hostBatsFirst, setHostBatsFirst] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [error, setError] = useState('');
  const [tossNotice, setTossNotice] = useState('');
  const [friends, setFriends] = useState([]);
  const [invitedIds, setInvitedIds] = useState([]);

  useEffect(() => {
    if (isAuthenticated) {
      api.getFriends().then((f) => setFriends(Array.isArray(f) ? f : [])).catch(() => {});
    }
  }, [isAuthenticated]);

  const handleInviteFriend = async (friendId) => {
    sound.playClick();
    try {
      await api.inviteFriendToRoom(normalizedCode, friendId);
      setInvitedIds((prev) => [...prev, friendId]);
    } catch (err) {
      setError(err.message || 'Could not send invite.');
    }
  };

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
          setTossing(false);
          return;
        }
        if (event.type === 'TOSS_RESULT') {
          setTossing(false);
          setTossNotice(event.message || 'Toss completed!');
          sound.playCheer();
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

    const pollInterval = setInterval(() => loadRoom(false), 3000);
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
    navigator.clipboard.writeText(`${window.location.origin}/room/${normalizedCode}`);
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
        ? updated.players?.find((p) => p.userId === user.id)
        : (updated.players?.[1] || updated.players?.[0]);
      if (joinedPlayer?.id) saveMatchPlayerId(updated.id, joinedPlayer.id);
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
      const name = guestName.trim() || 'Guest Challenger';
      continueAsGuest(name);
    }
    performJoinRoom();
  };

  const handleFlipToss = async () => {
    sound.playClick();
    setTossing(true);
    setError('');
    try {
      const updated = await api.performToss(normalizedCode);
      setMatch(updated);
    } catch (err) {
      setError(err.message || 'Could not flip coin toss.');
    } finally {
      setTossing(false);
    }
  };

  const handleTossDecision = async (decision) => {
    sound.playClick();
    setStarting(true);
    setError('');
    try {
      const started = await api.submitTossDecision(normalizedCode, decision);
      sound.playCheer();
      navigate(`/match/${started.id}`);
    } catch (err) {
      setError(err.message || 'Could not submit toss decision.');
      setStarting(false);
    }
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

  const myPlayer = (savedPlayerId && players.find((p) => p.id === savedPlayerId))
    || (user?.id && players.find((p) => p.userId === user.id))
    || null;
  const isPlayer1 = Boolean(player1 && myPlayer?.id === player1.id);
  const isPlayer2 = Boolean(player2 && myPlayer?.id === player2.id);
  const isHost = isPlayer1;
  const isInRoom = isPlayer1 || isPlayer2;
  const canJoinThisRoom = !isInRoom && !player2 && match?.status === 'WAITING_FOR_PLAYERS';
  const tossWinner = match?.tossWinnerPlayerId ? players.find((p) => p.id === match.tossWinnerPlayerId) : null;
  const iWonToss = Boolean(tossWinner && myPlayer && tossWinner.id === myPlayer.id);

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 sm:py-12 space-y-5">
      <AuthChoiceModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        targetMode="MULTIPLAYER"
        onProceed={() => {
          setAuthModalOpen(false);
          performJoinRoom();
        }}
      />

      <div className="text-center">
        <div className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold mb-3 border ${
          connected ? 'bg-[#00CFEA]/15 border-[#00CFEA]/45 text-[#00CFEA]' : 'bg-[#FF7A1A]/15 border-[#FF7A1A]/45 text-[#FF9D42]'
        }`}>
          {connected ? <><Wifi className="w-3.5 h-3.5" /><span>Live Lobby Connected</span></> : <><WifiOff className="w-3.5 h-3.5" /><span>Syncing Lobby...</span></>}
        </div>
        <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-white">Friends Arena Lobby</h1>
        <p className="text-xs sm:text-sm text-slate-300 mt-1">
          {match?.formatType === 'OVERS' ? `${match.oversLimit} Overs` : `${match?.wicketsLimit} Wickets`} · {match?.inningsCount === 1 ? 'Single Innings' : 'Two Innings'}
          {' · '}
          <span className="inline-flex items-center gap-1 text-[#00CFEA]">
            <Radio className="w-3 h-3" /> Voice {match?.voiceChatEnabled !== false ? 'Enabled' : 'Off'}
          </span>
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-500/15 border border-red-400/50 text-red-200 text-xs flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {tossNotice && (
        <div className="p-3 rounded-2xl bg-[#FF7A1A]/15 border border-[#FF7A1A]/50 text-[#FF9D42] text-xs font-bold text-center">
          🪙 {tossNotice}
        </div>
      )}

      {/* Room Code Card */}
      <div className="glass-panel-glow rounded-3xl p-6 text-center">
        <div className="text-[11px] font-bold uppercase tracking-widest text-[#00CFEA] mb-1.5">Private Room Code</div>
        <div className="font-scoreboard text-4xl sm:text-5xl font-extrabold tracking-widest gradient-text-arena mb-4 select-all">
          {normalizedCode}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyCode}
            className="neu-btn inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold text-[#FF9D42] cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-[#00CFEA]" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Code Copied!' : 'Copy Code'}</span>
          </button>
          <button
            type="button"
            onClick={handleCopyInviteLink}
            className="neu-btn inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold text-[#00CFEA] cursor-pointer"
          >
            {copiedLink ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
            <span>{copiedLink ? 'Link Copied!' : 'Copy Invite Link'}</span>
          </button>
        </div>
      </div>

      {/* Players Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {[{ p: player1, roleLabel: 'Host (Player 1)', isMe: isPlayer1, accent: 'border-[#00CFEA]/40' }, { p: player2, roleLabel: 'Challenger (Player 2)', isMe: isPlayer2, accent: 'border-[#FF7A1A]/40' }].map(({ p, roleLabel, isMe, accent }, idx) => (
          <div key={idx} className={`glass-panel rounded-2xl p-4 border ${accent} flex items-center gap-3`}>
            {p?.avatarUrl ? (
              <img src={p.avatarUrl} alt={p.playerName} className="w-11 h-11 rounded-xl object-cover border border-white/20" />
            ) : (
              <div className="w-11 h-11 rounded-xl neu-inset flex items-center justify-center text-xl">
                {idx === 0 ? '👑' : '⚔️'}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#00CFEA]">
                {roleLabel} {isMe ? '• YOU' : ''}
              </div>
              <div className="text-sm font-bold text-white truncate">{p ? p.playerName : 'Awaiting Friend...'}</div>
              <div className="text-[11px] flex items-center gap-1.5 text-slate-300">
                <span className={`w-1.5 h-1.5 rounded-full ${p ? 'bg-[#00CFEA]' : 'bg-slate-500 animate-pulse'}`} />
                {p ? 'Joined & Ready' : 'Waiting to join...'}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Join / Fair Coin Toss / Start Controls */}
      {canJoinThisRoom ? (
        <div className="glass-panel rounded-2xl p-4 sm:p-5 space-y-3 border border-[#00CFEA]/35">
          {!isAuthenticated && (
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#00CFEA] flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" /> Enter Your Name (No Sign-Up Needed)
              </label>
              <input
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Guest Challenger"
                maxLength={18}
                className="arena-input w-full px-3.5 py-2.5 rounded-xl text-sm"
              />
            </div>
          )}
          <button
            type="button"
            onClick={handleJoinClick}
            disabled={joining}
            className="btn-secondary-cyan w-full py-3.5 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <UserPlus className="w-5 h-5" />
            <span>{joining ? 'Joining Room...' : isAuthenticated ? 'Join Match as Challenger' : 'Join Match as Guest'}</span>
          </button>
          {!isAuthenticated && (
            <p className="text-[11px] text-slate-400 text-center">
              Want cloud stats?{' '}
              <Link to={`/login?next=${encodeURIComponent(`/room/${normalizedCode}`)}`} className="text-[#FF7A1A] font-bold hover:underline">
                Sign in optionally
              </Link>
            </p>
          )}
        </div>
      ) : player2 ? (
        <div className="space-y-3">
          {/* Fair Randomized Toss Card */}
          <div className="glass-panel rounded-2xl p-4 border border-[#00CFEA]/30 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#00CFEA] flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-[#FF7A1A]" /> Official Coin Toss
              </span>
              {tossWinner && (
                <span className="text-[11px] font-bold text-[#FF9D42]">
                  Winner: {tossWinner.playerName}
                </span>
              )}
            </div>

            {!tossWinner ? (
              <button
                type="button"
                onClick={handleFlipToss}
                disabled={tossing}
                className="btn-secondary-cyan w-full py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Coins className="w-4 h-4" />
                <span>{tossing ? 'Flipping Coin...' : 'Flip Coin Toss (Fair Random)'}</span>
              </button>
            ) : iWonToss ? (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={starting}
                  onClick={() => handleTossDecision('BAT')}
                  className="btn-primary-orange py-3 rounded-xl font-extrabold text-xs cursor-pointer disabled:opacity-60"
                >
                  🏏 Bat First
                </button>
                <button
                  type="button"
                  disabled={starting}
                  onClick={() => handleTossDecision('BOWL')}
                  className="btn-secondary-cyan py-3 rounded-xl font-extrabold text-xs cursor-pointer disabled:opacity-60"
                >
                  ⚾ Bowl First
                </button>
              </div>
            ) : (
              <div className="text-center text-xs font-semibold text-[#00CFEA] animate-pulse py-1">
                Waiting for {tossWinner.playerName} to choose Bat or Bowl...
              </div>
            )}
          </div>

          {isHost && !tossWinner && (
            <div className="glass-panel rounded-2xl p-4 space-y-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 text-center">
                Or Quick Start (Skip Coin Toss)
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => { sound.playClick(); setHostBatsFirst(true); }}
                  className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${hostBatsFirst ? 'bg-[#FF7A1A]/20 border-[#FF7A1A] text-[#FF9D42]' : 'border-white/10 text-slate-300'}`}
                >
                  {player1?.playerName || 'Host'} Bats First
                </button>
                <button
                  type="button"
                  onClick={() => { sound.playClick(); setHostBatsFirst(false); }}
                  className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${!hostBatsFirst ? 'bg-[#00CFEA]/20 border-[#00CFEA] text-[#00CFEA]' : 'border-white/10 text-slate-300'}`}
                >
                  {player2?.playerName || 'Friend'} Bats First
                </button>
              </div>
              <button
                type="button"
                onClick={handleStartMatch}
                disabled={starting}
                className="btn-primary-orange w-full py-3 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{starting ? 'Starting...' : 'Start Match Now'}</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="glass-panel rounded-2xl p-4 text-center text-xs text-slate-300">
            Share code <strong className="text-[#00CFEA] font-scoreboard text-sm">{normalizedCode}</strong> or invite link with your friend. Once they join, flip the toss to begin!
          </div>

          {isAuthenticated && friends.length > 0 && (
            <div className="glass-panel rounded-2xl p-4 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#00CFEA]">Invite From Friends List</div>
              <div className="space-y-2">
                {friends.map((f) => {
                  const sent = invitedIds.includes(f.id);
                  return (
                    <div key={f.id} className="flex items-center justify-between p-2.5 rounded-xl neu-inset text-xs">
                      <span className="font-bold text-white flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${f.online ? 'bg-[#00CFEA]' : 'bg-slate-500'}`} />
                        {f.displayName}
                      </span>
                      <button
                        type="button"
                        disabled={sent}
                        onClick={() => handleInviteFriend(f.id)}
                        className="px-3 py-1 rounded-lg bg-[#FF7A1A]/20 border border-[#FF7A1A]/50 text-[#FF9D42] font-bold disabled:opacity-50 cursor-pointer"
                      >
                        {sent ? 'Invited ✓' : 'Invite'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
