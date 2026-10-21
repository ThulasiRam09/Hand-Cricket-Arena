import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { gameSocket } from '../services/websocket';
import { sound } from '../utils/sound';
import Scoreboard from '../components/Scoreboard';
import Keypad from '../components/Keypad';
import BallTimeline from '../components/BallTimeline';
import CommentaryFeed from '../components/CommentaryFeed';
import { AlertCircle, Wifi, WifiOff, Swords, RefreshCw, Trophy } from 'lucide-react';

export default function LiveMatchPage() {
  const { matchId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [moveLocked, setMoveLocked] = useState(false);
  const [opponentLocked, setOpponentLocked] = useState(false);
  const [connected, setConnected] = useState(false);
  const [latestDelivery, setLatestDelivery] = useState(null);
  const [latestAlertMessage, setLatestAlertMessage] = useState('');

  // Load match from REST API
  const refreshMatch = useCallback(async () => {
    try {
      const data = await api.getMatch(matchId);
      setMatch(data);

      if (data.status === 'COMPLETED') {
        navigate(`/match/${matchId}/result`);
      }
    } catch (err) {
      setError(err.message || 'Failed to load match.');
    } finally {
      setLoading(false);
    }
  }, [matchId, navigate]);

  useEffect(() => {
    refreshMatch();
  }, [refreshMatch]);

  // Connect WebSocket if multiplayer
  useEffect(() => {
    if (!match?.roomCode || match?.matchMode !== 'MULTIPLAYER') return;

    gameSocket.connect(
      match.roomCode,
      (event) => {
        if (event.type === 'MOVE_LOCKED') {
          setOpponentLocked(true);
          setLatestAlertMessage(event.message);
        } else if (event.type === 'DELIVERY_RESOLVED') {
          setMoveLocked(false);
          setOpponentLocked(false);
          setSubmitting(false);

          if (event.delivery) {
            setLatestDelivery(event.delivery);
            if (event.delivery.isWicket) {
              sound.playWicket();
            } else {
              sound.playBatHit(event.delivery.runsScored);
            }
          }
          if (event.matchState) {
            setMatch(event.matchState);
          }
        } else if (event.type === 'INNINGS_TRANSITION') {
          sound.playCheer();
          setMoveLocked(false);
          setOpponentLocked(false);
          setSubmitting(false);
          setLatestAlertMessage(event.message);
          if (event.matchState) {
            setMatch(event.matchState);
          }
        } else if (event.type === 'MATCH_COMPLETED') {
          sound.playCheer();
          setMoveLocked(false);
          setOpponentLocked(false);
          setSubmitting(false);
          if (event.matchState) {
            setMatch(event.matchState);
          }
          setTimeout(() => {
            navigate(`/match/${matchId}/result`);
          }, 1800);
        } else if (event.matchState) {
          setMatch(event.matchState);
        }
      },
      (isConnected) => setConnected(isConnected)
    );

    return () => {
      gameSocket.disconnect();
    };
  }, [match?.roomCode, match?.matchMode, matchId, navigate]);

  const handleSelectNumber = async (selectedNumber) => {
    if (!match || match.status !== 'IN_PROGRESS' || submitting || moveLocked) return;

    setSubmitting(true);
    setError('');

    if (match.matchMode === 'COMPUTER') {
      try {
        const currentInnings = match.innings?.find(i => i.inningsNumber === match.currentInnings);
        const deliveryIndex = (currentInnings?.deliveries?.length || 0) + 1;

        const res = await api.submitMove(matchId, selectedNumber, deliveryIndex);

        // Sound effect
        if (res.isWicket) {
          sound.playWicket();
        } else {
          sound.playBatHit(res.runsScored);
        }

        setLatestDelivery({
          deliveryNumber: res.deliveryNumber,
          batterNumber: res.batterNumber,
          opponentNumber: res.opponentNumber,
          runsScored: res.runsScored,
          isWicket: res.isWicket,
          commentary: res.commentary
        });

        if (res.matchState) {
          setMatch(res.matchState);
          if (res.matchCompleted) {
            sound.playCheer();
            setTimeout(() => {
              navigate(`/match/${matchId}/result`);
            }, 1800);
          }
        }
      } catch (err) {
        setError(err.message || 'Failed to submit move.');
      } finally {
        setSubmitting(false);
      }
    } else {
      // Multiplayer move
      setMoveLocked(true);
      const currentInnings = match.innings?.find(i => i.inningsNumber === match.currentInnings);
      const deliveryIndex = (currentInnings?.deliveries?.length || 0) + 1;
      const sent = gameSocket.sendMove(match.roomCode, selectedNumber, deliveryIndex);
      if (!sent) {
        setError('Failed to send move over WebSocket. Reconnecting...');
        setMoveLocked(false);
        setSubmitting(false);
      }
    }
  };

  if (loading) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="animate-spin text-4xl mb-3">🏏</div>
        <p className="text-sm font-semibold text-slate-300">Loading HandCricket Arena Turf...</p>
      </div>
    );
  }

  const currentInnings = match?.innings?.find(i => i.inningsNumber === match?.currentInnings) || {};
  const deliveries = currentInnings.deliveries || [];

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8">
      {/* Top Connection Bar */}
      <div className="flex items-center justify-between mb-4 text-xs font-semibold">
        <div className="flex items-center space-x-2">
          {match?.matchMode === 'MULTIPLAYER' ? (
            connected ? (
              <span className="flex items-center space-x-1 text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded-full border border-emerald-700/50">
                <Wifi className="w-3.5 h-3.5" />
                <span>Room: {match?.roomCode} (Live Sync)</span>
              </span>
            ) : (
              <span className="flex items-center space-x-1 text-amber-400 bg-amber-950/80 px-2.5 py-1 rounded-full border border-amber-700/50">
                <WifiOff className="w-3.5 h-3.5" />
                <span>Connecting...</span>
              </span>
            )
          ) : (
            <span className="text-emerald-300 bg-emerald-950/80 px-2.5 py-1 rounded-full border border-emerald-700/50">
              Single Player vs Computer AI
            </span>
          )}
        </div>

        <button
          onClick={refreshMatch}
          className="flex items-center space-x-1 text-slate-300 hover:text-white px-2.5 py-1 rounded-lg hover:bg-emerald-800/40 transition"
          title="Refresh match state"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-950/60 border border-red-800/60 text-red-200 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Primary Scoreboard Component */}
      <Scoreboard matchState={match} />

      {/* Main Pitch & Action Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Pitch Outcome & Keypad */}
        <div className="lg:col-span-2 space-y-6">
          {/* Pitch Action Box */}
          <div className="glass-panel-glow rounded-3xl p-6 text-center relative overflow-hidden border border-emerald-500/30">
            {/* Visual Pitch Texture */}
            <div className="absolute inset-0 bg-gradient-to-b from-emerald-950/40 to-emerald-900/10 pointer-events-none" />

            <div className="relative z-10">
              {latestDelivery ? (
                <div>
                  <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-3 bg-emerald-950 border border-emerald-700/60 text-emerald-300">
                    Ball {latestDelivery.deliveryNumber} Outcome
                  </div>

                  <div className="flex items-center justify-center space-x-6 my-2">
                    <div className="text-center">
                      <div className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Batter</div>
                      <div className="w-14 h-14 rounded-2xl bg-emerald-950/80 border border-emerald-500/50 flex items-center justify-center font-scoreboard text-2xl font-bold text-white shadow-lg mx-auto mt-1">
                        {latestDelivery.batterNumber}
                      </div>
                    </div>

                    <div className="font-scoreboard text-3xl font-bold text-slate-500">VS</div>

                    <div className="text-center">
                      <div className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Bowler</div>
                      <div className="w-14 h-14 rounded-2xl bg-emerald-950/80 border border-emerald-500/50 flex items-center justify-center font-scoreboard text-2xl font-bold text-white shadow-lg mx-auto mt-1">
                        {latestDelivery.opponentNumber}
                      </div>
                    </div>
                  </div>

                  {latestDelivery.isWicket ? (
                    <div className="mt-4 inline-block px-6 py-2 rounded-2xl bg-red-600/30 border border-red-500/60 text-red-300 font-display text-2xl uppercase tracking-wider font-bold animate-bounce-short">
                      🚨 WICKET! OUT! 🚨
                    </div>
                  ) : (
                    <div className="mt-4 inline-block px-6 py-2 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-scoreboard text-2xl font-bold">
                      +{latestDelivery.runsScored} {latestDelivery.runsScored === 1 ? 'Run' : 'Runs'}!
                    </div>
                  )}

                  <p className="text-xs text-slate-300 mt-3 font-medium">
                    {latestDelivery.commentary}
                  </p>
                </div>
              ) : (
                <div className="py-6">
                  <div className="text-4xl mb-3">🏏</div>
                  <h3 className="text-xl font-display uppercase tracking-wider text-white font-bold">
                    Ready For Delivery
                  </h3>
                  <p className="text-xs text-slate-300 max-w-sm mx-auto mt-1">
                    Select any number from 1 to 10 on the keypad below or press keyboard keys 1-9 (0 for 10).
                  </p>
                </div>
              )}

              {/* Secret Move Multi-player Indicator */}
              {match?.matchMode === 'MULTIPLAYER' && (
                <div className="mt-4 pt-4 border-t border-emerald-800/40 flex justify-center items-center space-x-4 text-xs font-semibold">
                  <div className="flex items-center space-x-1.5">
                    <span className={`w-2.5 h-2.5 rounded-full ${moveLocked ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'}`} />
                    <span className={moveLocked ? 'text-emerald-300' : 'text-slate-400'}>
                      {moveLocked ? 'Your Number Locked' : 'Waiting for your pick'}
                    </span>
                  </div>

                  <div className="flex items-center space-x-1.5">
                    <span className={`w-2.5 h-2.5 rounded-full ${opponentLocked ? 'bg-amber-400 animate-pulse' : 'bg-slate-600'}`} />
                    <span className={opponentLocked ? 'text-amber-300' : 'text-slate-400'}>
                      {opponentLocked ? 'Opponent Locked In!' : 'Opponent Thinking...'}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Number Keypad */}
          <Keypad
            onSelectNumber={handleSelectNumber}
            disabled={submitting || match?.status !== 'IN_PROGRESS'}
            locked={moveLocked}
            role={match?.userBattingOrBowling || 'BATTING'}
          />

          {/* Over Deliveries Timeline */}
          <BallTimeline deliveries={deliveries} />
        </div>

        {/* Right 1 Column: Commentary Stream */}
        <div>
          <CommentaryFeed
            deliveries={deliveries}
            latestEventMessage={latestAlertMessage}
          />

          {/* Quick Match Rules Card */}
          <div className="glass-panel rounded-2xl p-4 mt-6 text-xs space-y-2">
            <div className="font-bold uppercase tracking-wider text-emerald-400 mb-1">
              Field Strategy Tips:
            </div>
            <p className="text-slate-300 leading-relaxed">
              • High numbers (6, 10) yield massive runs quickly, but opponents anticipate them on boundary balls.
            </p>
            <p className="text-slate-300 leading-relaxed">
              • Mix low runs (1, 2, 3) to keep the scorecard ticking and dodge dismissal traps!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
