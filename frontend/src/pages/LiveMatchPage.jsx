import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, getSavedMatchPlayerId } from '../services/api';
import { gameSocket } from '../services/websocket';
import { sound } from '../utils/sound';
import { guestStorage } from '../services/guestStorage';
import Scoreboard from '../components/Scoreboard';
import Keypad from '../components/Keypad';
import BallTimeline from '../components/BallTimeline';
import CommentaryFeed from '../components/CommentaryFeed';
import CelebrationOverlay from '../components/CelebrationOverlay';
import EmojiBar from '../components/EmojiBar';
import FloatingEmojiOverlay from '../components/FloatingEmojiOverlay';
import ExitMatchModal from '../components/ExitMatchModal';
import { AlertCircle, Wifi, WifiOff, RefreshCw, Zap, ShieldAlert, Sparkles, AlertTriangle } from 'lucide-react';

export default function LiveMatchPage() {
  const { matchId } = useParams();
  const { user, isGuest } = useAuth();
  const navigate = useNavigate();

  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [moveLocked, setMoveLocked] = useState(false);
  const [opponentLocked, setOpponentLocked] = useState(false);
  const [connected, setConnected] = useState(false);
  const [latestDelivery, setLatestDelivery] = useState(null);
  const [inningsRunsBefore, setInningsRunsBefore] = useState(0);
  const [currentInningsTotal, setCurrentInningsTotal] = useState(0);
  const [latestAlertMessage, setLatestAlertMessage] = useState('');
  const [screenShake, setScreenShake] = useState(false);

  // Ongoing Match Exit Warning Modal State
  const [showExitModal, setShowExitModal] = useState(false);

  // Online Emoji Chat Reactions
  const [activeReactions, setActiveReactions] = useState([]);

  const prevInningsTotalRef = useRef(0);
  const matchRef = useRef(null);
  const myPlayerIdRef = useRef(null);

  useEffect(() => {
    matchRef.current = match;
    if (match) {
      const savedId = getSavedMatchPlayerId(match.id);
      const matched = (savedId && match.players?.find(p => p.id === savedId))
        || (user?.id && match.players?.find(p => p.userId === user.id))
        || (match.matchMode === 'COMPUTER' && match.players?.find(p => !p.isComputer))
        || null;
      myPlayerIdRef.current = matched?.id ?? savedId ?? null;
    }
  }, [match, user?.id]);

  const saveGuestMatchIfFinished = useCallback((finishedMatch) => {
    if (isGuest && finishedMatch && finishedMatch.status === 'COMPLETED') {
      const myId = myPlayerIdRef.current || getSavedMatchPlayerId(finishedMatch.id);
      const userPlayer = (myId && finishedMatch.players?.find(p => p.id === myId)) || finishedMatch.players?.[0];
      const oppPlayer = finishedMatch.players?.find(p => p.id !== userPlayer?.id) || finishedMatch.players?.[1];
      guestStorage.recordMatch({
        matchId: finishedMatch.id,
        opponentName: oppPlayer?.playerName || 'Computer AI',
        userScore: userPlayer?.finalScore || 0,
        userWickets: userPlayer?.wicketsLost || 0,
        userBallsFaced: userPlayer?.ballsFaced || 0,
        oppScore: oppPlayer?.finalScore || 0,
        oppWickets: oppPlayer?.wicketsLost || 0,
        result: userPlayer?.result || 'TIED',
        resultSummary: finishedMatch.resultSummary,
        formatType: finishedMatch.formatType,
        oversLimit: finishedMatch.oversLimit,
        wicketsLimit: finishedMatch.wicketsLimit
      });
    }
  }, [isGuest]);

  // Load match from REST API
  const refreshMatch = useCallback(async () => {
    try {
      const data = await api.getMatch(matchId);
      setMatch(data);

      const currentInn = data.innings?.find(i => i.inningsNumber === data.currentInnings);
      prevInningsTotalRef.current = currentInn?.totalRuns || 0;

      if (data.status === 'COMPLETED') {
        saveGuestMatchIfFinished(data);
        navigate(`/match/${matchId}/result`);
      }
    } catch (err) {
      setError(err.message || 'Failed to load match.');
    } finally {
      setLoading(false);
    }
  }, [matchId, navigate, saveGuestMatchIfFinished]);

  useEffect(() => {
    refreshMatch();
  }, [refreshMatch]);

  // Intercept Browser Back Button and Window Reload when match is in progress
  useEffect(() => {
    if (!match || match.status !== 'IN_PROGRESS') return;

    // Push dummy history entry so back button can be intercepted
    window.history.pushState(null, '', window.location.href);

    const handlePopState = () => {
      // Re-push state so page doesn't instantly leave
      window.history.pushState(null, '', window.location.href);
      setShowExitModal(true);
    };

    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = 'Match is in progress! Exiting will forfeit the game.';
      return e.returnValue;
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [match?.status]);

  // Connect WebSocket if multiplayer
  useEffect(() => {
    if (!match?.roomCode || match?.matchMode !== 'MULTIPLAYER') return;

    const handleDeliveryUpdate = (event) => {
      if (event.delivery) {
        const latestMatch = matchRef.current;
        const currentInn = latestMatch?.innings?.find(i => i.inningsNumber === latestMatch?.currentInnings);
        const runsBefore = currentInn?.totalRuns || 0;
        const runsAfter = runsBefore + (event.delivery.runsScored || 0);

        setInningsRunsBefore(runsBefore);
        setCurrentInningsTotal(runsAfter);
        setLatestDelivery(event.delivery);

        if (event.delivery.isWicket) {
          setScreenShake(true);
          setTimeout(() => setScreenShake(false), 600);
        }
      }
    };

    gameSocket.connect(
      match.roomCode,
      (event) => {
        if (event.type === 'ERROR') {
          setError(event.message || 'Move could not be processed.');
          setMoveLocked(false);
          setSubmitting(false);
          return;
        }
        if (event.type === 'MOVE_LOCKED') {
          const myId = myPlayerIdRef.current;
          if (!event.actorPlayerId || event.actorPlayerId !== myId) {
            setOpponentLocked(true);
          }
          setLatestAlertMessage(event.message);
        } else if (event.type === 'DELIVERY_RESOLVED') {
          setMoveLocked(false);
          setOpponentLocked(false);
          setSubmitting(false);
          setError('');
          handleDeliveryUpdate(event);
          if (event.matchState) {
            setMatch(event.matchState);
          }
        } else if (event.type === 'INNINGS_TRANSITION') {
          sound.playCheer();
          setMoveLocked(false);
          setOpponentLocked(false);
          setSubmitting(false);
          setError('');
          handleDeliveryUpdate(event);
          setLatestAlertMessage(event.message);
          if (event.matchState) {
            setMatch(event.matchState);
          }
        } else if (event.type === 'MATCH_COMPLETED') {
          sound.playCheer();
          setMoveLocked(false);
          setOpponentLocked(false);
          setSubmitting(false);
          handleDeliveryUpdate(event);
          if (event.matchState) {
            setMatch(event.matchState);
            saveGuestMatchIfFinished(event.matchState);
          }
          setTimeout(() => {
            navigate(`/match/${matchId}/result`);
          }, 2000);
        } else if (event.type === 'EMOJI_REACTION') {
          const myName = user?.username || 'Player';
          if (event.sender && event.sender === myName) return;
          sound.playClick();
          const reaction = {
            id: Date.now() + Math.random(),
            emoji: event.emoji || '🔥',
            sender: event.sender || 'Opponent'
          };
          setActiveReactions(prev => [...prev.slice(-3), reaction]);
          setLatestAlertMessage(`${reaction.sender}: ${reaction.emoji}`);
          setTimeout(() => {
            setActiveReactions(prev => prev.filter(r => r.id !== reaction.id));
          }, 3200);
        } else if (event.matchState) {
          setMatch(event.matchState);
        }
      },
      (isConnected) => setConnected(isConnected)
    );

    return () => {
      gameSocket.disconnect();
    };
  }, [match?.roomCode, match?.matchMode, matchId, navigate, saveGuestMatchIfFinished, user?.username]);

  // Safety-net HTTP sync in multiplayer if waiting on opponent or WebSocket disconnected
  useEffect(() => {
    if (match?.matchMode !== 'MULTIPLAYER' || match?.status !== 'IN_PROGRESS') return;
    if (!moveLocked && connected) return;

    const timer = setInterval(async () => {
      try {
        const prev = matchRef.current;
        const fresh = await api.getMatch(matchId);
        if (!fresh) return;
        const prevInn = prev?.innings?.find(i => i.inningsNumber === prev?.currentInnings);
        const freshInn = fresh?.innings?.find(i => i.inningsNumber === fresh?.currentInnings);
        const prevBalls = prevInn?.deliveries?.length || 0;
        const freshBalls = freshInn?.deliveries?.length || 0;

        if (fresh.status === 'COMPLETED' || fresh.currentInnings !== prev?.currentInnings || freshBalls > prevBalls) {
          setMoveLocked(false);
          setOpponentLocked(false);
          setSubmitting(false);
          setMatch(fresh);
          if (freshBalls > prevBalls && freshInn?.deliveries?.[freshBalls - 1]) {
            setLatestDelivery(freshInn.deliveries[freshBalls - 1]);
          }
          if (fresh.status === 'COMPLETED') {
            saveGuestMatchIfFinished(fresh);
            navigate(`/match/${matchId}/result`);
          }
        }
      } catch (_) {}
    }, 2500);

    return () => clearInterval(timer);
  }, [match?.matchMode, match?.status, moveLocked, connected, matchId, navigate, saveGuestMatchIfFinished]);

  const handleSendEmoji = (emoji) => {
    const senderName = user?.username || 'Player';
    if (match?.matchMode === 'MULTIPLAYER' && match?.roomCode) {
      gameSocket.sendEmoji(match.roomCode, emoji, senderName);
    }

    // Local instant reaction
    const reaction = {
      id: Date.now() + Math.random(),
      emoji,
      sender: 'You'
    };
    setActiveReactions(prev => [...prev.slice(-3), reaction]);
    setTimeout(() => {
      setActiveReactions(prev => prev.filter(r => r.id !== reaction.id));
    }, 3200);

    // If Computer AI mode, have the bot send a playful response back
    if (match?.matchMode === 'COMPUTER') {
      setTimeout(() => {
        const botEmojis = ['🔥', '👏', '😂', '🎯', '🚀', '⚡', '🤝', '👑'];
        const randomBotEmoji = botEmojis[Math.floor(Math.random() * botEmojis.length)];
        const botReaction = {
          id: Date.now() + Math.random(),
          emoji: randomBotEmoji,
          sender: 'Computer AI'
        };
        setActiveReactions(prev => [...prev.slice(-3), botReaction]);
        setLatestAlertMessage(`Computer AI: ${randomBotEmoji}`);
        setTimeout(() => {
          setActiveReactions(prev => prev.filter(r => r.id !== botReaction.id));
        }, 3200);
      }, 700);
    }
  };

  const handleConfirmExit = async () => {
    setShowExitModal(false);
    sound.playClick();
    if (match?.matchMode === 'MULTIPLAYER' && match?.status === 'IN_PROGRESS') {
      try {
        const forfeited = await api.forfeitMatch(matchId);
        saveGuestMatchIfFinished(forfeited);
      } catch (err) {
        console.warn('Forfeit API error:', err?.message);
      }
    } else if (isGuest && match) {
      guestStorage.recordMatch({
        matchId: match.id,
        opponentName: match.players?.[1]?.playerName || 'Opponent',
        userScore: match.innings?.[0]?.totalRuns || 0,
        userWickets: match.wicketsLimit || 10,
        userBallsFaced: 0,
        oppScore: (match.innings?.[0]?.totalRuns || 0) + 1,
        oppWickets: 0,
        result: 'LOST',
        resultSummary: 'Match abandoned by player (Forfeited).',
        formatType: match.formatType,
        oversLimit: match.oversLimit,
        wicketsLimit: match.wicketsLimit
      });
    }
    gameSocket.disconnect();
    navigate('/modes');
  };

  const handleSelectNumber = async (selectedNumber) => {
    if (!match || match.status !== 'IN_PROGRESS' || submitting || moveLocked) return;

    setSubmitting(true);
    setError('');

    if (match.matchMode === 'COMPUTER') {
      try {
        const currentInnings = match.innings?.find(i => i.inningsNumber === match.currentInnings);
        const deliveryIndex = (currentInnings?.deliveries?.length || 0) + 1;
        const runsBefore = currentInnings?.totalRuns || 0;

        const res = await api.submitMove(matchId, selectedNumber, deliveryIndex);

        const runsAfter = res.totalRuns !== undefined ? res.totalRuns : (runsBefore + (res.runsScored || 0));
        setInningsRunsBefore(runsBefore);
        setCurrentInningsTotal(runsAfter);
        setLatestDelivery(res.delivery);

        if (res.delivery?.isWicket) {
          setScreenShake(true);
          setTimeout(() => setScreenShake(false), 600);
        }

        if (res.matchState) {
          setMatch(res.matchState);
          if (res.matchState.status === 'COMPLETED') {
            saveGuestMatchIfFinished(res.matchState);
            setTimeout(() => {
              navigate(`/match/${matchId}/result`);
            }, 2000);
          }
        }
      } catch (err) {
        setError(err.message || 'Failed to submit move.');
      } finally {
        setSubmitting(false);
      }
    } else {
      // Multiplayer mode: STOMP move with automatic REST fallback if WebSocket isn't ready
      setMoveLocked(true);
      const currentInnings = match.innings?.find(i => i.inningsNumber === match.currentInnings);
      const deliveryIndex = (currentInnings?.deliveries?.length || 0) + 1;
      const sent = gameSocket.sendMove(match.roomCode, selectedNumber, deliveryIndex);
      if (!sent) {
        try {
          const res = await api.submitMove(matchId, selectedNumber, deliveryIndex);
          if (res?.matchState) {
            setMatch(res.matchState);
            const updatedInn = res.matchState.innings?.find(i => i.inningsNumber === res.matchState.currentInnings);
            const prevBalls = currentInnings?.deliveries?.length || 0;
            const newBalls = updatedInn?.deliveries?.length || 0;
            if (res.matchState.status === 'COMPLETED' || res.matchState.currentInnings !== match.currentInnings || newBalls > prevBalls) {
              setMoveLocked(false);
              setOpponentLocked(false);
              setSubmitting(false);
              if (newBalls > prevBalls) {
                setLatestDelivery(updatedInn.deliveries[newBalls - 1]);
              }
              if (res.matchState.status === 'COMPLETED') {
                saveGuestMatchIfFinished(res.matchState);
                setTimeout(() => navigate(`/match/${matchId}/result`), 2000);
              }
            }
          }
        } catch (err) {
          setError(err.message || 'Failed to submit move.');
          setMoveLocked(false);
          setSubmitting(false);
        }
      }
    }
  };

  if (loading) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="animate-spin text-3xl mb-3">🏏</div>
        <p className="text-sm text-slate-300">Entering stadium turf...</p>
      </div>
    );
  }

  const currentInnings = match?.innings?.find(i => i.inningsNumber === match?.currentInnings) || {};
  const deliveries = currentInnings?.deliveries || [];

  // Derive accurate per-player role client-side so broadcast updates never flip roles
  const savedPlayerId = match?.id ? getSavedMatchPlayerId(match.id) : null;
  const myPlayer = (savedPlayerId && match?.players?.find(p => p.id === savedPlayerId))
    || (user?.id && match?.players?.find(p => p.userId === user.id))
    || (match?.matchMode === 'COMPUTER' && match?.players?.find(p => !p.isComputer))
    || null;

  let effectiveRole = match?.userBattingOrBowling || 'BATTING';
  if (myPlayer && currentInnings) {
    if (currentInnings.battingPlayerId === myPlayer.id) {
      effectiveRole = 'BATTING';
    } else if (currentInnings.bowlingPlayerId === myPlayer.id) {
      effectiveRole = 'BOWLING';
    } else if (match?.matchMode === 'MULTIPLAYER') {
      effectiveRole = 'SPECTATOR';
    }
  }
  const isSpectator = match?.matchMode === 'MULTIPLAYER' && effectiveRole === 'SPECTATOR';

  const currentScoreDesc = currentInnings
    ? `${currentInnings.battingPlayerName || 'Batter'}: ${currentInnings.totalRuns || 0}/${currentInnings.wicketsLost || 0} (${currentInnings.oversNotation || '0.0'} ov)`
    : 'Match in progress';

  /* ── Derived values for sticky score strip ── */
  const stickyInnings = match?.innings?.find(i => i.inningsNumber === match?.currentInnings) || {};
  const stickyRuns = stickyInnings.totalRuns ?? 0;
  const stickyWickets = stickyInnings.wicketsLost ?? 0;
  const stickyOvers = stickyInnings.oversNotation || '0.0';
  const stickyBatter = stickyInnings.battingPlayerName || 'Batter';
  const stickyBowler = stickyInnings.bowlingPlayerName || 'Bowler';
  const stickyTarget = match?.targetRuns;
  const stickyNeeded = match?.runsNeeded;
  const stickyBallsLeft = match?.ballsRemaining;
  const isChase = match?.currentInnings === 2;

  return (
    <div className={`transition-transform ${screenShake ? 'animate-screenShake' : ''}`}>

      {/* ── STICKY LIVE SCORE STRIP ── always visible while playing */}
      {match?.status === 'IN_PROGRESS' && (
        <div className="sticky top-16 z-40 w-full bg-slate-950/95 backdrop-blur-md border-b border-blue-700/50 shadow-xl shadow-blue-950/60">
          <div className="max-w-6xl mx-auto px-3 py-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs sm:text-sm">
            {/* Innings badge */}
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${isChase ? 'bg-orange-950/80 text-orange-300 border-orange-700/60' : 'bg-blue-950/80 text-sky-300 border-blue-700/60'}`}>
              {isChase ? '2nd Inn · Chase' : '1st Innings'}
            </span>

            {/* Batter vs Bowler */}
            <div className="flex items-center space-x-1.5 text-slate-300 font-medium shrink-0">
              <span className="text-sky-400">🏏 {stickyBatter}</span>
              <span className="text-slate-600">vs</span>
              <span className="text-orange-400">⚾ {stickyBowler}</span>
            </div>

            {/* BIG Score */}
            <div className="flex items-baseline space-x-1 font-scoreboard">
              <span className="text-xl sm:text-2xl font-bold text-white">{stickyRuns}</span>
              <span className="text-slate-500 text-lg">/</span>
              <span className="text-orange-400 text-xl sm:text-2xl font-bold">{stickyWickets}</span>
              <span className="text-slate-400 text-xs ml-2">({stickyOvers} ov)</span>
            </div>

            {/* Chase target or format info */}
            {isChase && stickyTarget ? (
              <div className="flex items-center space-x-2 text-orange-200 font-semibold">
                <span>Target <strong className="text-white font-scoreboard">{stickyTarget}</strong></span>
                <span className="text-slate-500">·</span>
                <span>Need <strong className="text-orange-400 font-scoreboard">{stickyNeeded}</strong>
                  {stickyBallsLeft != null && <span className="text-slate-400 font-normal"> off {stickyBallsLeft} balls</span>}
                </span>
              </div>
            ) : (
              <div className="text-slate-400 font-medium">
                Overs: <span className="text-sky-300 font-bold font-scoreboard">{stickyOvers}</span>
                <span className="mx-1.5 text-slate-600">·</span>
                Wkts left: <span className="text-orange-300 font-bold font-scoreboard">{Math.max(0, (match?.wicketsLimit || 10) - stickyWickets)}</span>
              </div>
            )}

            {/* Mode pill */}
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider hidden sm:block">
              {match?.matchMode === 'MULTIPLAYER' ? '🌐 Multiplayer' : '🤖 vs Computer'}
            </span>
          </div>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4 py-4 sm:py-8">
      {/* Top Match Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 text-xs">
        <div className="flex items-center space-x-2 font-semibold">
          <span className="text-slate-400">Match ID: #{match?.id}</span>
          {match?.matchMode === 'MULTIPLAYER' ? (
            connected ? (
              <span className="flex items-center space-x-1 text-sky-400 bg-blue-950/80 px-3 py-1 rounded-full border border-blue-700/60">
                <Wifi className="w-3.5 h-3.5 text-sky-400" />
                <span>Room {match?.roomCode} (Live)</span>
              </span>
            ) : (
              <span className="flex items-center space-x-1 text-orange-400 bg-orange-950/80 px-3 py-1 rounded-full border border-orange-800/50">
                <WifiOff className="w-3.5 h-3.5" />
                <span>Connecting...</span>
              </span>
            )
          ) : (
            <span className="text-sky-300 bg-blue-950/80 px-3 py-1 rounded-full border border-blue-800/60 flex items-center space-x-1.5">
              <span>🤖 vs Computer AI</span>
              {isGuest && (
                <span className="text-[10px] text-orange-400 border-l border-blue-800 pl-1.5 font-normal">
                  Guest Mode (Saved on Device)
                </span>
              )}
            </span>
          )}
        </div>

        {/* Exit Match & Refresh Controls */}
        <div className="flex items-center space-x-2">
          {match?.status === 'IN_PROGRESS' && (
            <button
              type="button"
              onClick={() => setShowExitModal(true)}
              className="flex items-center space-x-1.5 text-red-300 hover:text-white px-3 py-1.5 rounded-xl bg-red-950/40 hover:bg-red-900/60 border border-red-800/60 hover:border-red-500 transition cursor-pointer text-xs font-bold"
              title="Leave match (Warning: counts as forfeit)"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              <span>Exit Match</span>
            </button>
          )}

          <button
            type="button"
            onClick={refreshMatch}
            className="flex items-center space-x-1 text-slate-300 hover:text-white px-2.5 py-1.5 rounded-xl bg-blue-950/50 border border-blue-900/50 hover:bg-blue-900/50 transition cursor-pointer"
            title="Refresh match state"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-950/60 border border-red-800/60 text-red-200 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Primary Scoreboard Component */}
      <Scoreboard matchState={match} deliveries={deliveries} />

      {/* Main Pitch & Action Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Pitch Outcome, Keypad, Timeline & Live Emoji Chat */}
        <div className="lg:col-span-2 space-y-6">
          {isSpectator && (
            <div className="p-3 rounded-xl bg-blue-950/70 border border-blue-700/50 text-sky-300 text-xs text-center font-semibold">
              You are spectating this live multiplayer match. Controls are disabled.
            </div>
          )}

          {/* Number Keypad */}
          <Keypad
            onSelectNumber={handleSelectNumber}
            disabled={submitting || isSpectator || match?.status !== 'IN_PROGRESS'}
            locked={moveLocked}
            role={effectiveRole === 'SPECTATOR' ? 'BATTING' : effectiveRole}
            resetKey={`${currentInnings?.inningsNumber || 1}-${deliveries.length}`}
          />

          {/* Real-time Emoji Chat with Opponent / Friend */}
          <EmojiBar
            onSendEmoji={handleSendEmoji}
            disabled={match?.status !== 'IN_PROGRESS'}
          />

          {/* Over Deliveries Timeline */}
          <BallTimeline deliveries={deliveries} />

          {/* Pitch Action Box */}
          <div className="glass-panel-glow rounded-3xl p-6 text-center relative overflow-hidden border border-blue-500/30">
            <div className="relative z-10">
              {latestDelivery ? (
                <div>
                  <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-3 bg-blue-950 border border-blue-700/60 text-sky-300">
                    <Zap className="w-3.5 h-3.5 text-orange-400" />
                    <span>Ball {latestDelivery.deliveryNumber} Outcome</span>
                  </div>

                  <div className="flex items-center justify-center space-x-6 my-2">
                    <div className="text-center">
                      <div className="text-[11px] uppercase tracking-wider text-sky-300 font-bold">Batter Pick</div>
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600/30 to-sky-600/20 border border-sky-500/50 flex items-center justify-center font-scoreboard text-3xl font-bold text-white shadow-lg mx-auto mt-1">
                        {latestDelivery.batterNumber}
                      </div>
                    </div>

                    <div className="font-scoreboard text-2xl font-bold text-slate-500">VS</div>

                    <div className="text-center">
                      <div className="text-[11px] uppercase tracking-wider text-orange-300 font-bold">Bowler Pick</div>
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-600/30 to-amber-600/20 border border-orange-500/50 flex items-center justify-center font-scoreboard text-3xl font-bold text-white shadow-lg mx-auto mt-1">
                        {latestDelivery.opponentNumber}
                      </div>
                    </div>
                  </div>

                  {latestDelivery.isWicket ? (
                    <div className="mt-4 inline-block px-6 py-2.5 rounded-2xl bg-red-600/30 border border-red-500/60 text-red-300 font-display text-2xl uppercase tracking-wider font-bold animate-bounce-short">
                      🚨 WICKET! CLEAN BOWLED! 🚨
                    </div>
                  ) : (
                    <div className="mt-4 inline-block px-6 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600/30 to-sky-600/20 border border-sky-400/50 text-sky-200 font-scoreboard text-2xl font-bold">
                      +{latestDelivery.runsScored} {latestDelivery.runsScored === 1 ? 'Run' : 'Runs'}!
                    </div>
                  )}

                  <p className="text-xs text-slate-300 mt-3 font-medium">
                    {latestDelivery.commentary}
                  </p>
                </div>
              ) : (
                <div className="py-6">
                  <div className="text-5xl mb-3 animate-pulse">🏏</div>
                  <h3 className="text-xl font-display uppercase tracking-wider text-white font-bold">
                    Ready For Delivery
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Select your number on the keypad below to bowl or bat
                  </p>
                </div>
              )}

              {match?.matchMode === 'MULTIPLAYER' && (
                <div className="mt-4 flex items-center justify-center space-x-2 text-xs">
                  <div className="flex items-center space-x-1.5 px-3 py-1 rounded-full bg-blue-950/60 border border-blue-800/60 text-slate-300">
                    <span className={`w-2 h-2 rounded-full ${opponentLocked ? 'bg-orange-400 animate-pulse' : 'bg-slate-500'}`} />
                    <span>
                      {opponentLocked ? 'Opponent Locked In!' : 'Opponent Thinking...'}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Right 1 Column: Commentary Stream */}
        <div>
          <CommentaryFeed
            deliveries={deliveries}
            latestEventMessage={latestAlertMessage}
          />

          {/* Quick Match Rules Card */}
          <div className="glass-panel rounded-2xl p-4 mt-6 text-xs space-y-2 border border-blue-900/40">
            <div className="font-bold uppercase tracking-wider text-sky-400 mb-1 flex items-center space-x-1.5">
              <Sparkles className="w-3.5 h-3.5 text-orange-400" />
              <span>Field Strategy Tips:</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              • High numbers (6, 10) yield massive runs quickly, but opponents anticipate them on boundary balls.
            </p>
            <p className="text-slate-300 leading-relaxed">
              • Mix low runs (1, 2, 3) to keep the scorecard ticking and dodge dismissal traps!
            </p>
            <p className="text-slate-300 leading-relaxed">
              • Use the live emoji bar to react in real-time with your friend during multiplayer battles!
            </p>
          </div>
        </div>
      </div>

      {/* Floating Emoji Reactions Stream */}
      <FloatingEmojiOverlay reactions={activeReactions} />

      {/* High-End Celebration Overlay (Duck Out, Clean Bowled, 50, 100, 150, 200, Boundaries) */}
      <CelebrationOverlay
        delivery={latestDelivery}
        inningsRunsBefore={inningsRunsBefore}
        currentInningsTotal={currentInningsTotal}
      />

      {/* Ongoing Match Exit Caution Modal */}
      <ExitMatchModal
        isOpen={showExitModal}
        onClose={() => setShowExitModal(false)}
        onConfirmExit={handleConfirmExit}
        currentScore={currentScoreDesc}
      />
    </div>
  </div>
  );
}
