import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useMatchGuard } from '../context/MatchGuardContext';
import { api, getSavedMatchPlayerId } from '../services/api';
import { gameSocket } from '../services/websocket';
import { useVoiceChat } from '../hooks/useVoiceChat';
import { sound } from '../utils/sound';
import { guestStorage } from '../services/guestStorage';
import Scoreboard from '../components/Scoreboard';
import DeliveryReveal from '../components/DeliveryReveal';
import Keypad from '../components/Keypad';
import CommentaryFeed from '../components/CommentaryFeed';
import LastBallBanner from '../components/LastBallBanner';
import MilestoneCelebration from '../components/MilestoneCelebration';
import WicketCelebration from '../components/WicketCelebration';
import OverCompletionAnimation from '../components/OverCompletionAnimation';
import EmojiBar from '../components/EmojiBar';
import FloatingEmojiOverlay from '../components/FloatingEmojiOverlay';
import ExitMatchModal from '../components/ExitMatchModal';
import LiveChatPanel from '../components/LiveChatPanel';
import VoiceChatPanel from '../components/VoiceChatPanel';
import CricketLoader from '../components/CricketLoader';
import {
  AlertCircle, Wifi, WifiOff, RefreshCw, AlertTriangle, MessageSquare, Radio, UserX
} from 'lucide-react';

function countTotalDeliveries(m) {
  if (!m?.innings) return 0;
  return m.innings.reduce((sum, inn) => sum + (inn?.deliveries?.length || 0), 0);
}

function getMostRecentDelivery(m) {
  if (!m?.innings) return null;
  const cur = m.innings.find((i) => i.inningsNumber === m.currentInnings);
  if (cur?.deliveries?.length > 0) {
    return cur.deliveries[cur.deliveries.length - 1];
  }
  if (m.currentInnings > 1) {
    const prev = m.innings.find((i) => i.inningsNumber === m.currentInnings - 1);
    if (prev?.deliveries?.length > 0) {
      return prev.deliveries[prev.deliveries.length - 1];
    }
  }
  return null;
}

export default function LiveMatchPage() {
  const { matchId } = useParams();
  const { user, isGuest } = useAuth();
  const { registerActiveMatch, clearActiveMatch } = useMatchGuard();
  const navigate = useNavigate();

  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [moveLocked, setMoveLocked] = useState(false);
  const [myLockedNumber, setMyLockedNumber] = useState(null);
  const [opponentLocked, setOpponentLocked] = useState(false);
  const [connected, setConnected] = useState(false);
  const [latestDelivery, setLatestDelivery] = useState(null);
  const [deliveryKey, setDeliveryKey] = useState(0);
  const [latestMilestone, setLatestMilestone] = useState(null);
  const [completedOver, setCompletedOver] = useState(null);
  const [latestAlertMessage, setLatestAlertMessage] = useState('');
  const [screenShake, setScreenShake] = useState(false);
  const [activeReactions, setActiveReactions] = useState([]);
  const [disconnectedMap, setDisconnectedMap] = useState({});

  // Exit Warning Modal + Pending Navigation callback from Navbar
  const [showExitModal, setShowExitModal] = useState(false);
  const pendingNavRef = useRef(null);

  // Social Drawer (Chat / Voice — Commentary stays ALWAYS visible above!)
  const [socialTab, setSocialTab] = useState('NONE'); // NONE | CHAT | VOICE
  const [chatMessages, setChatMessages] = useState([]);
  const [unreadChat, setUnreadChat] = useState(0);
  const [chatError, setChatError] = useState('');

  const matchRef = useRef(null);
  const myPlayerIdRef = useRef(null);
  const lastEventSeqRef = useRef(0);
  const seenOversRef = useRef(new Set());
  const socialTabRef = useRef('NONE');
  const socialInitializedRef = useRef(false);
  const prevOpponentLockedRef = useRef(false);
  const syncTickRef = useRef(0);

  const savedPlayerId = match?.id ? getSavedMatchPlayerId(match.id) : null;
  const myPlayer = (savedPlayerId && match?.players?.find((p) => p.id === savedPlayerId))
    || (user?.id && match?.players?.find((p) => p.userId === user.id))
    || (match?.matchMode === 'COMPUTER' && match?.players?.find((p) => !p.isComputer))
    || null;
  const myPlayerId = myPlayer?.id ?? savedPlayerId ?? null;
  const oppPlayer = match?.players?.find((p) => p.id !== myPlayer?.id) || null;

  useEffect(() => {
    matchRef.current = match;
    myPlayerIdRef.current = myPlayerId;
  }, [match, myPlayerId]);

  useEffect(() => {
    socialTabRef.current = socialTab;
  }, [socialTab]);

  useEffect(() => {
    if (match?.matchMode === 'MULTIPLAYER' && !socialInitializedRef.current) {
      socialInitializedRef.current = true;
      setSocialTab('CHAT');
      setUnreadChat(0);
    }
  }, [match?.matchMode]);

  const applyOpponentLocked = useCallback((nextLocked) => {
    const boolVal = Boolean(nextLocked);
    if (boolVal && !prevOpponentLockedRef.current) {
      sound.playClick();
    }
    prevOpponentLockedRef.current = boolVal;
    setOpponentLocked(boolVal);
  }, []);

  const myDisplayName = user?.displayName || user?.username || 'Player';
  const voice = useVoiceChat(
    match?.matchMode === 'MULTIPLAYER' ? match?.roomCode : null,
    myPlayerId,
    myDisplayName,
    match?.matchMode === 'MULTIPLAYER' && match?.voiceChatEnabled !== false,
    connected
  );

  // Register active match with global MatchGuard so Navbar links open ExitMatchModal
  useEffect(() => {
    if (match?.status === 'IN_PROGRESS') {
      registerActiveMatch({
        inProgress: true,
        matchId: match.id,
        onRequestExit: (afterConfirm) => {
          pendingNavRef.current = afterConfirm;
          setShowExitModal(true);
        },
      });
    } else {
      clearActiveMatch();
    }
    return () => clearActiveMatch();
  }, [match?.status, match?.id, registerActiveMatch, clearActiveMatch]);

  const showOverOnce = useCallback((overSummary, inningsNum) => {
    if (!overSummary?.overNumber) return;
    const key = `${matchId}-${inningsNum}-${overSummary.overNumber}`;
    if (seenOversRef.current.has(key)) return;
    seenOversRef.current.add(key);
    setCompletedOver(overSummary);
  }, [matchId]);

  const saveGuestMatchIfFinished = useCallback((finishedMatch) => {
    if (isGuest && finishedMatch?.status === 'COMPLETED') {
      const myId = myPlayerIdRef.current || getSavedMatchPlayerId(finishedMatch.id);
      const userPlayer = (myId && finishedMatch.players?.find((p) => p.id === myId)) || finishedMatch.players?.[0];
      const oppPlayer = finishedMatch.players?.find((p) => p.id !== userPlayer?.id) || finishedMatch.players?.[1];
      guestStorage.recordMatch({
        matchId: finishedMatch.id,
        opponentName: oppPlayer?.playerName || 'Arena AI',
        userScore: userPlayer?.finalScore || 0,
        userWickets: userPlayer?.wicketsLost || 0,
        userBallsFaced: userPlayer?.ballsFaced || 0,
        oppScore: oppPlayer?.finalScore || 0,
        oppWickets: oppPlayer?.wicketsLost || 0,
        result: userPlayer?.result || 'TIED',
        resultSummary: finishedMatch.resultSummary,
        formatType: finishedMatch.formatType,
        oversLimit: finishedMatch.oversLimit,
        wicketsLimit: finishedMatch.wicketsLimit,
      });
    }
  }, [isGuest]);

  const refreshMatch = useCallback(async () => {
    try {
      const data = await api.getMatch(matchId);
      setMatch(data);
      if (data?.matchMode === 'MULTIPLAYER') {
        setMoveLocked(Boolean(data?.myMoveLocked));
        applyOpponentLocked(data?.opponentMoveLocked);
      } else {
        applyOpponentLocked(false);
      }
      const recentDel = getMostRecentDelivery(data);
      if (recentDel) {
        setLatestDelivery(recentDel);
      }
      if (data?.status === 'COMPLETED') {
        saveGuestMatchIfFinished(data);
        clearActiveMatch();
        navigate(`/match/${matchId}/result`);
      }
    } catch (err) {
      setError(err.message || 'Failed to load match.');
    } finally {
      setLoading(false);
    }
  }, [matchId, navigate, saveGuestMatchIfFinished, clearActiveMatch, applyOpponentLocked]);

  useEffect(() => {
    lastEventSeqRef.current = 0;
    refreshMatch();
  }, [matchId, refreshMatch]);

  // Browser back button & reload guard
  useEffect(() => {
    if (!match || match.status !== 'IN_PROGRESS') return undefined;
    window.history.pushState(null, '', window.location.href);
    const handlePopState = () => {
      window.history.pushState(null, '', window.location.href);
      pendingNavRef.current = null;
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

  // Multiplayer WebSocket (gameplay + chat + connection events + sequence ordering)
  useEffect(() => {
    if (!match?.roomCode || match?.matchMode !== 'MULTIPLAYER') return undefined;

    api.getRoomChat(match.roomCode).then((msgs) => {
      if (Array.isArray(msgs)) setChatMessages(msgs);
    }).catch(() => {});

    const applyResolvedDelivery = (event) => {
      if (event.delivery) {
        setLatestDelivery(event.delivery);
        setDeliveryKey((k) => k + 1);
        if (event.delivery.isWicket) {
          sound.playWicket();
          setScreenShake(true);
          setTimeout(() => setScreenShake(false), 550);
        } else if (event.delivery.runsScored >= 4) {
          sound.playBatHit();
        }
      }
      if (event.milestone) setLatestMilestone(event.milestone);
      const innNum = event.matchState?.currentInnings || matchRef.current?.currentInnings || 1;
      if (event.overSummary) showOverOnce(event.overSummary, innNum);
    };

    gameSocket.connect(
      match.roomCode,
      (event) => {
        if (event.type === 'ERROR') {
          setError(event.message || 'Move could not be processed.');
          setMoveLocked(false);
          setMyLockedNumber(null);
          setSubmitting(false);
          return;
        }

        // Monotonic sequence guard against out-of-order gameplay frames
        if (event.sequenceNumber != null && event.sequenceNumber > 0) {
          if (event.sequenceNumber < lastEventSeqRef.current) return;
          lastEventSeqRef.current = event.sequenceNumber;
        }

        if (event.type === 'PLAYER_CONNECTION') {
          const isConn = Boolean(event.extra?.connected);
          setDisconnectedMap((prev) => {
            const next = { ...prev };
            if (isConn) delete next[event.actorPlayerId];
            else next[event.actorPlayerId] = { name: event.sender || 'Opponent', graceSeconds: event.extra?.graceSeconds || 60 };
            return next;
          });
          setLatestAlertMessage(event.message);
          return;
        }

        if (event.type === 'MOVE_LOCKED') {
          if (event.actorPlayerId && event.actorPlayerId === myPlayerIdRef.current) {
            setMoveLocked(true);
          } else {
            applyOpponentLocked(true);
          }
          setLatestAlertMessage(event.message);
        } else if (event.type === 'DELIVERY_RESOLVED') {
          setMoveLocked(false);
          setMyLockedNumber(null);
          applyOpponentLocked(false);
          setSubmitting(false);
          setError('');
          applyResolvedDelivery(event);
          if (event.matchState) setMatch(event.matchState);
        } else if (event.type === 'INNINGS_TRANSITION') {
          sound.playCheer();
          setMoveLocked(false);
          setMyLockedNumber(null);
          applyOpponentLocked(false);
          setSubmitting(false);
          setError('');
          applyResolvedDelivery(event);
          setLatestAlertMessage(event.message);
          if (event.matchState) setMatch(event.matchState);
        } else if (event.type === 'MATCH_COMPLETED') {
          sound.playCheer();
          setMoveLocked(false);
          setMyLockedNumber(null);
          applyOpponentLocked(false);
          setSubmitting(false);
          applyResolvedDelivery(event);
          if (event.matchState) {
            setMatch(event.matchState);
            saveGuestMatchIfFinished(event.matchState);
          }
          clearActiveMatch();
          setTimeout(() => navigate(`/match/${matchId}/result`), 1800);
        } else if (event.type === 'EMOJI_REACTION') {
          if (event.sender && event.sender === myDisplayName) return;
          sound.playClick();
          const reaction = { id: Date.now() + Math.random(), emoji: event.emoji || '🔥', sender: event.sender || 'Opponent' };
          setActiveReactions((prev) => [...prev.slice(-3), reaction]);
          setLatestAlertMessage(`${reaction.sender}: ${reaction.emoji}`);
          setTimeout(() => setActiveReactions((prev) => prev.filter((r) => r.id !== reaction.id)), 3000);
        } else if (event.matchState) {
          setMatch(event.matchState);
        }
      },
      (isConnected, isReconnect) => {
        setConnected(isConnected);
        if (isConnected && isReconnect) {
          refreshMatch();
        }
      }
    );

    const unsubChat = gameSocket.subscribeChat(match.roomCode, (msg) => {
      if (msg?.messageType === 'ERROR') {
        setChatError(msg.error || 'Could not send message.');
        setTimeout(() => setChatError(''), 3000);
        return;
      }
      setChatMessages((prev) => {
        if (msg?.id && prev.some((m) => m.id === msg.id)) return prev;
        if (socialTabRef.current !== 'CHAT') setUnreadChat((u) => u + 1);
        return [...prev.slice(-99), msg];
      });
    });

    return () => {
      unsubChat();
      gameSocket.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match?.roomCode, match?.matchMode, matchId, navigate, saveGuestMatchIfFinished, clearActiveMatch]);

  // Continuous safety-net HTTP sync in multiplayer (keeps myMoveLocked, opponentLocked, deliveries & chat in sync)
  useEffect(() => {
    if (match?.matchMode !== 'MULTIPLAYER' || match?.status !== 'IN_PROGRESS') return undefined;
    const timer = setInterval(async () => {
      syncTickRef.current += 1;
      try {
        const prev = matchRef.current;
        const fresh = await api.getMatch(matchId);
        if (!fresh) return;
        const prevTotal = countTotalDeliveries(prev);
        const freshTotal = countTotalDeliveries(fresh);
        if (fresh.status === 'COMPLETED' || fresh.currentInnings !== prev?.currentInnings || freshTotal > prevTotal) {
          setMoveLocked(Boolean(fresh.myMoveLocked));
          if (!fresh.myMoveLocked) setMyLockedNumber(null);
          applyOpponentLocked(fresh.opponentMoveLocked);
          setSubmitting(false);
          setError('');
          setMatch(fresh);
          const recentDel = getMostRecentDelivery(fresh);
          if (recentDel) {
            setLatestDelivery(recentDel);
            setDeliveryKey((k) => k + 1);
          }
          if (fresh.latestMilestone) setLatestMilestone(fresh.latestMilestone);
          if (fresh.completedOver) showOverOnce(fresh.completedOver, fresh.currentInnings);
          if (fresh.status === 'COMPLETED') {
            saveGuestMatchIfFinished(fresh);
            clearActiveMatch();
            navigate(`/match/${matchId}/result`);
          }
        } else {
          setMoveLocked(Boolean(fresh.myMoveLocked));
          applyOpponentLocked(fresh.opponentMoveLocked);
        }
      } catch (_) {}

      if (match?.roomCode && syncTickRef.current % 2 === 0) {
        try {
          const msgs = await api.getRoomChat(match.roomCode);
          if (Array.isArray(msgs)) {
            setChatMessages((prev) => {
              const seen = new Set(prev.map((m) => m.id).filter(Boolean));
              const added = msgs.filter((m) => m.id && !seen.has(m.id));
              if (added.length === 0) return prev;
              if (socialTabRef.current !== 'CHAT') setUnreadChat((u) => u + added.length);
              return [...prev, ...added].slice(-100);
            });
          }
        } catch (_) {}
      }
    }, 1500);
    return () => clearInterval(timer);
  }, [match?.matchMode, match?.status, match?.roomCode, matchId, navigate, saveGuestMatchIfFinished, clearActiveMatch, showOverOnce, applyOpponentLocked]);

  const handleSendChat = async (text) => {
    if (!match?.roomCode) return;
    setChatError('');
    try {
      const msg = await api.sendRoomChat(match.roomCode, text);
      if (msg) {
        setChatMessages((prev) => {
          if (msg.id && prev.some((m) => m.id === msg.id)) return prev;
          return [...prev.slice(-99), msg];
        });
      }
    } catch (err) {
      setChatError(err.message || 'Could not send message right now.');
      setTimeout(() => setChatError(''), 3000);
    }
  };

  const handleSendEmoji = (emoji) => {
    if (match?.matchMode === 'MULTIPLAYER' && match?.roomCode) {
      gameSocket.sendEmoji(match.roomCode, emoji, myDisplayName);
    }
    const reaction = { id: Date.now() + Math.random(), emoji, sender: 'You' };
    setActiveReactions((prev) => [...prev.slice(-3), reaction]);
    setTimeout(() => setActiveReactions((prev) => prev.filter((r) => r.id !== reaction.id)), 2800);

    if (match?.matchMode === 'COMPUTER') {
      setTimeout(() => {
        const botEmojis = ['🔥', '👏', '😂', '🎯', '🚀', '⚡', '🤝', '👑'];
        const pick = botEmojis[Math.floor(Math.random() * botEmojis.length)];
        const botReaction = { id: Date.now() + Math.random(), emoji: pick, sender: 'Arena AI' };
        setActiveReactions((prev) => [...prev.slice(-3), botReaction]);
        setLatestAlertMessage(`Arena AI: ${pick}`);
        setTimeout(() => setActiveReactions((prev) => prev.filter((r) => r.id !== botReaction.id)), 2800);
      }, 600);
    }
  };

  const handleConfirmExit = async () => {
    setShowExitModal(false);
    sound.playClick();
    voice.leaveVoice();
    clearActiveMatch();

    if (match?.status === 'IN_PROGRESS') {
      try {
        const forfeited = await api.forfeitMatch(matchId);
        saveGuestMatchIfFinished(forfeited);
      } catch (err) {
        console.warn('Forfeit API warning:', err?.message);
      }
    }
    gameSocket.disconnect();

    if (typeof pendingNavRef.current === 'function') {
      const cb = pendingNavRef.current;
      pendingNavRef.current = null;
      cb();
    } else {
      navigate('/modes');
    }
  };

  const handleSelectNumber = async (selectedNumber) => {
    if (!match || match.status !== 'IN_PROGRESS' || submitting || moveLocked) return;
    setSubmitting(true);
    setError('');

    const currentInnings = match.innings?.find((i) => i.inningsNumber === match.currentInnings);
    const deliveryIndex = (currentInnings?.deliveries?.length || 0) + 1;

    if (match.matchMode === 'COMPUTER') {
      try {
        const res = await api.submitMove(matchId, selectedNumber, deliveryIndex);
        setLatestDelivery({
          deliveryNumber: res.deliveryNumber,
          batterNumber: res.batterNumber,
          opponentNumber: res.opponentNumber,
          runsScored: res.runsScored,
          isWicket: res.isWicket,
          commentary: res.commentary,
          createdAt: new Date().toISOString(),
        });
        setDeliveryKey((k) => k + 1);
        if (res.isWicket) {
          sound.playWicket();
          setScreenShake(true);
          setTimeout(() => setScreenShake(false), 550);
        } else if (res.runsScored >= 4) {
          sound.playBatHit();
        }
        if (res.matchState) {
          if (res.matchState.latestMilestone) setLatestMilestone(res.matchState.latestMilestone);
          if (res.matchState.completedOver) showOverOnce(res.matchState.completedOver, res.currentInnings);
          setMatch(res.matchState);
          if (res.matchState.status === 'COMPLETED') {
            saveGuestMatchIfFinished(res.matchState);
            clearActiveMatch();
            setTimeout(() => navigate(`/match/${matchId}/result`), 1800);
          }
        }
      } catch (err) {
        setError(err.message || 'Failed to submit move.');
      } finally {
        setSubmitting(false);
      }
    } else {
      setMoveLocked(true);
      setMyLockedNumber(selectedNumber);
      try {
        const prevTotal = countTotalDeliveries(matchRef.current || match);
        const res = await api.submitMove(matchId, selectedNumber, deliveryIndex);
        if (res?.matchState) {
          const fresh = res.matchState;
          const freshTotal = countTotalDeliveries(fresh);
          if (fresh.status === 'COMPLETED' || fresh.currentInnings !== match.currentInnings || freshTotal > prevTotal) {
            setMoveLocked(false);
            setMyLockedNumber(null);
            setOpponentLocked(false);
            setMatch(fresh);
            const recentDel = getMostRecentDelivery(fresh) || (res.deliveryNumber > 0 ? {
              deliveryNumber: res.deliveryNumber,
              batterNumber: res.batterNumber,
              opponentNumber: res.opponentNumber,
              runsScored: res.runsScored,
              isWicket: res.isWicket,
              commentary: res.commentary,
              createdAt: new Date().toISOString(),
            } : null);
            if (recentDel) {
              setLatestDelivery(recentDel);
              setDeliveryKey((k) => k + 1);
              if (recentDel.isWicket) {
                sound.playWicket();
                setScreenShake(true);
                setTimeout(() => setScreenShake(false), 550);
              } else if (recentDel.runsScored >= 4) {
                sound.playBatHit();
              }
            }
            if (fresh.latestMilestone) setLatestMilestone(fresh.latestMilestone);
            if (fresh.completedOver) showOverOnce(fresh.completedOver, fresh.currentInnings);
            if (fresh.status === 'COMPLETED') {
              saveGuestMatchIfFinished(fresh);
              clearActiveMatch();
              setTimeout(() => navigate(`/match/${matchId}/result`), 1800);
            }
          } else {
            // Still waiting for opponent's secret number
            setOpponentLocked(Boolean(fresh.opponentMoveLocked));
          }
        }
      } catch (err) {
        setError(err.message || 'Failed to submit move.');
        setMoveLocked(false);
        setMyLockedNumber(null);
      } finally {
        setSubmitting(false);
      }
    }
  };

  if (loading) return <CricketLoader message="Entering the live arena..." />;

  const currentInnings = match?.innings?.find((i) => i.inningsNumber === match?.currentInnings) || {};
  const deliveries = currentInnings?.deliveries || [];

  let effectiveRole = match?.userBattingOrBowling || 'BATTING';
  if (myPlayer && currentInnings) {
    if (currentInnings.battingPlayerId === myPlayer.id) effectiveRole = 'BATTING';
    else if (currentInnings.bowlingPlayerId === myPlayer.id) effectiveRole = 'BOWLING';
    else if (match?.matchMode === 'MULTIPLAYER') effectiveRole = 'SPECTATOR';
  }
  const isSpectator = match?.matchMode === 'MULTIPLAYER' && effectiveRole === 'SPECTATOR';
  const isMultiplayer = match?.matchMode === 'MULTIPLAYER';
  const currentScoreDesc = `${currentInnings.battingPlayerName || 'Batter'}: ${currentInnings.totalRuns || 0}/${currentInnings.wicketsLost || 0} (${currentInnings.oversNotation || '0.0'} ov)`;
  const formatLabel = match?.formatType === 'OVERS' ? `${match.oversLimit} OVERS` : `${match?.wicketsLimit || 10} WICKETS`;
  const smartHint = match?.smartNotifications?.[0]?.title || null;
  const disconnectedIds = Object.keys(disconnectedMap).map((k) => Number(k));
  const disconnectedBanner = Object.values(disconnectedMap)[0];

  return (
    <div className={`live-match-shell ${screenShake ? 'animate-screenShake' : ''}`}>
      <div className="max-w-[1440px] mx-auto px-2.5 sm:px-4 py-2 sm:py-2.5 space-y-2.5">
        {/* Compact Broadcast Match Info Bar */}
        <div className="glass-panel rounded-2xl px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-bold uppercase tracking-wider min-w-0">
            <span className="text-white">Match #{match?.id}</span>
            <span className="text-slate-500">|</span>
            <span className="text-[#00CFEA]">{isMultiplayer ? 'Friends Arena' : 'AI Arena'}</span>
            <span className="text-slate-500">|</span>
            <span className="text-[#FF7A1A]">{match?.currentInnings === 2 ? '2nd Innings' : '1st Innings'}</span>
            <span className="text-slate-500 hidden sm:inline">|</span>
            <span className="text-slate-300 hidden sm:inline">{formatLabel}</span>
            {isMultiplayer && (
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] ${
                connected ? 'bg-[#00CFEA]/15 border-[#00CFEA]/45 text-[#00CFEA]' : 'bg-[#FF7A1A]/15 border-[#FF7A1A]/50 text-[#FF9D42]'
              }`}>
                {connected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                <span>{match?.roomCode} · {connected ? 'LIVE' : 'SYNCING'}</span>
              </span>
            )}
            {!isMultiplayer && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#00CFEA]/15 border border-[#00CFEA]/40 text-[#00CFEA] text-[10px]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00CFEA] animate-pulse" />
                LIVE MATCH
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={refreshMatch}
              className="neu-btn flex items-center gap-1 px-2.5 py-1 rounded-xl text-slate-200 font-bold cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span className="hidden sm:inline">Sync</span>
            </button>
            {match?.status === 'IN_PROGRESS' && (
              <button
                type="button"
                onClick={() => { pendingNavRef.current = null; setShowExitModal(true); }}
                className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-400/55 text-red-200 font-bold cursor-pointer"
              >
                <AlertTriangle className="w-3 h-3 text-[#FF7A1A]" />
                <span>Exit Match</span>
              </button>
            )}
          </div>
        </div>

        {/* Opponent Disconnect Grace Banner */}
        {disconnectedBanner && (
          <div className="rounded-2xl px-3.5 py-2 bg-red-500/15 border border-red-400/50 text-red-200 text-xs font-semibold flex items-center gap-2">
            <UserX className="w-4 h-4 shrink-0" />
            <span>{disconnectedBanner.name} disconnected — waiting up to {disconnectedBanner.graceSeconds}s for reconnect.</span>
          </div>
        )}

        {/* Authoritative Smart Notifications (Last Ball of Innings / Over, Match Point) */}
        <LastBallBanner notifications={match?.smartNotifications} />

        {error && (
          <div className="p-2.5 rounded-2xl bg-red-500/15 border border-red-400/50 text-red-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Single-Screen Broadcast Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 sm:gap-3 items-start">
          {/* LEFT 8 COLS: Scoreboard -> Delivery Reveal (with Last 6 balls) -> 1–10 Keypad */}
          <div className="lg:col-span-8 space-y-2.5">
            <Scoreboard matchState={match} disconnectedPlayerIds={disconnectedIds} myPlayerId={myPlayerId} />

            <DeliveryReveal
              latestDelivery={latestDelivery}
              deliveries={deliveries}
              deliveryKey={deliveryKey}
              role={effectiveRole}
              isMultiplayer={isMultiplayer}
              moveLocked={moveLocked}
              myLockedNumber={myLockedNumber}
              opponentLocked={opponentLocked}
              submitting={submitting}
              myName={myPlayer?.playerName || myDisplayName}
              opponentName={oppPlayer?.playerName || 'Opponent'}
              battingPlayerName={currentInnings?.battingPlayerName}
              bowlingPlayerName={currentInnings?.bowlingPlayerName}
            />

            {isSpectator && (
              <div className="p-2 rounded-xl glass-panel border border-[#00CFEA]/40 text-[#00CFEA] text-xs text-center font-semibold">
                Spectator mode — watching live match feed.
              </div>
            )}

            <div className="live-match-sticky-pad">
              <Keypad
                onSelectNumber={handleSelectNumber}
                disabled={submitting || isSpectator || match?.status !== 'IN_PROGRESS'}
                locked={moveLocked}
                role={effectiveRole === 'SPECTATOR' ? 'BATTING' : effectiveRole}
                resetKey={`${currentInnings?.inningsNumber || 1}-${deliveries.length}`}
              />
            </div>
          </div>

          {/* RIGHT 4 COLS: Always-visible Live Commentary + Compact Social Dock */}
          <div className="lg:col-span-4 space-y-2.5">
            <CommentaryFeed
              deliveries={deliveries}
              events={match?.events}
              latestEventMessage={latestAlertMessage}
              smartHint={smartHint}
            />

            {/* Quick Reactions Bar */}
            <EmojiBar onSendEmoji={handleSendEmoji} disabled={match?.status !== 'IN_PROGRESS'} />

            {/* Compact Chat / Voice Dock */}
            <div className="glass-panel rounded-2xl p-2 space-y-2">
              <div className="flex items-center justify-between gap-1.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => {
                    const next = socialTab === 'CHAT' ? 'NONE' : 'CHAT';
                    setSocialTab(next);
                    if (next === 'CHAT') setUnreadChat(0);
                  }}
                  className={`flex-1 py-1.5 px-2.5 rounded-xl flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                    socialTab === 'CHAT'
                      ? 'bg-[#FF7A1A]/20 border-[#FF7A1A]/60 text-[#FF9D42]'
                      : 'border-white/10 text-slate-300 hover:text-white'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Chat</span>
                  {unreadChat > 0 && socialTab !== 'CHAT' && (
                    <span className="px-1.5 rounded-full text-[9px] bg-[#FF7A1A] text-white">{unreadChat}</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setSocialTab(socialTab === 'VOICE' ? 'NONE' : 'VOICE')}
                  className={`flex-1 py-1.5 px-2.5 rounded-xl flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                    socialTab === 'VOICE'
                      ? 'bg-[#00CFEA]/20 border-[#00CFEA]/60 text-[#00CFEA]'
                      : 'border-white/10 text-slate-300 hover:text-white'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>
                    {isMultiplayer && voice.joined
                      ? voice.connectionState === 'connected'
                        ? 'Voice · Connected'
                        : voice.connectionState === 'connecting'
                          ? 'Voice · Connecting'
                          : 'Voice · Active'
                      : 'Voice'}
                  </span>
                </button>
              </div>

              {socialTab === 'CHAT' && (
                isMultiplayer ? (
                  <LiveChatPanel
                    messages={chatMessages}
                    onSend={handleSendChat}
                    connected={connected}
                    myName={myDisplayName}
                    myUserId={user?.id ?? null}
                    collapsed={false}
                    onToggleCollapse={() => setSocialTab('NONE')}
                    unreadCount={unreadChat}
                    error={chatError}
                  />
                ) : (
                  <p className="text-[11px] text-slate-300 text-center py-2">
                    Live text chat is available in <strong>Friends Arena</strong> matches.
                  </p>
                )
              )}

              {socialTab === 'VOICE' && (
                isMultiplayer ? (
                  <VoiceChatPanel voice={voice} enabled={match?.voiceChatEnabled !== false} />
                ) : (
                  <p className="text-[11px] text-slate-300 text-center py-2">
                    Peer-to-peer WebRTC voice chat is available during live matches with friends.
                  </p>
                )
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Persistent hidden remote audio element so voice stays active across tab switches */}
      <audio ref={voice.remoteAudioRef} autoPlay playsInline className="hidden" />

      <FloatingEmojiOverlay reactions={activeReactions} />
      <WicketCelebration
        delivery={deliveryKey > 0 ? latestDelivery : null}
        matchId={match?.id}
        inningsNumber={match?.currentInnings || 1}
        batterName={currentInnings?.battingPlayerName || 'Batter'}
        bowlerName={currentInnings?.bowlingPlayerName || 'Bowler'}
        scoreText={currentScoreDesc}
      />
      <MilestoneCelebration milestone={latestMilestone} matchId={match?.id} />
      <OverCompletionAnimation overSummary={completedOver} onDismiss={() => setCompletedOver(null)} />
      <ExitMatchModal
        isOpen={showExitModal}
        onClose={() => { pendingNavRef.current = null; setShowExitModal(false); }}
        onConfirmExit={handleConfirmExit}
        currentScore={currentScoreDesc}
        opponentName={oppPlayer?.playerName}
      />
    </div>
  );
}
