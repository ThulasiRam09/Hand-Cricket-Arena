import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api, getSavedMatchPlayerId } from '../services/api';
import { gameSocket } from '../services/websocket';
import { useAuth } from '../context/AuthContext';
import { sound } from '../utils/sound';
import confetti from 'canvas-confetti';
import { Trophy, RotateCcw, Home, ChevronDown, ChevronUp, Share2, Check, Flame, BrainCircuit, Clock } from 'lucide-react';

const VICTORY_BADGES = {
  LAST_BALL_WIN: { label: 'Last-Ball Thriller!', color: 'from-[#FF7A1A] to-red-500' },
  CHASE_WIN: { label: 'Successful Chase!', color: 'from-[#00CFEA] to-[#FF7A1A]' },
  WICKETS_WIN: { label: 'Victory By Wickets', color: 'from-[#00CFEA] to-[#00AFC8]' },
  RUNS_WIN: { label: 'Victory By Runs', color: 'from-[#FF7A1A] to-[#FF9D42]' },
  TIE: { label: 'Epic Match Tie!', color: 'from-[#00CFEA] via-white to-[#FF7A1A]' },
  SINGLE_INNINGS: { label: 'Innings Complete', color: 'from-[#00CFEA] to-[#FF7A1A]' },
  FORFEIT_WIN: { label: 'Victory By Forfeit', color: 'from-[#FF7A1A] to-[#F05A00]' },
};

function formatDuration(startIso, endIso) {
  if (!startIso || !endIso) return null;
  const secs = Math.max(1, Math.round((new Date(endIso) - new Date(startIso)) / 1000));
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export default function MatchResultPage() {
  const { matchId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [scorecard, setScorecard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showFullScorecard, setShowFullScorecard] = useState(true);
  const [copiedShare, setCopiedShare] = useState(false);
  const [rematchState, setRematchState] = useState({ status: 'IDLE', requesterName: '', message: '' });

  useEffect(() => {
    let active = true;
    api.getScorecard(matchId)
      .then((data) => {
        if (!active) return;
        setScorecard(data);
        sound.playCheer();
        try {
          const reduced = document.documentElement.classList.contains('reduce-motion');
          if (!reduced) {
            confetti({
              particleCount: 110,
              spread: 85,
              colors: ['#FF7A1A', '#00CFEA', '#FFFFFF', '#FF9D42'],
              origin: { y: 0.55 },
            });
          }
        } catch (_) {}
      })
      .catch((err) => console.error('Failed to load scorecard:', err))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [matchId]);

  // Listen for live rematch offers/responses in multiplayer
  useEffect(() => {
    if (!scorecard?.roomCode || scorecard?.matchMode !== 'MULTIPLAYER') return undefined;
    const savedId = getSavedMatchPlayerId(scorecard.matchId);
    const myId = savedId || (user?.id && scorecard.players?.find((p) => p.userId === user.id)?.id);

    gameSocket.connect(scorecard.roomCode, (event) => {
      if (event.type === 'REMATCH_OFFERED') {
        if (event.actorPlayerId && myId && event.actorPlayerId === myId) {
          setRematchState({ status: 'SENT', requesterName: 'You', message: 'Waiting for opponent to accept...' });
        } else {
          setRematchState({
            status: 'INCOMING',
            requesterName: event.extra?.requesterName || 'Opponent',
            message: event.message || 'Opponent requested a rematch!',
          });
        }
      } else if (event.type === 'REMATCH_ACCEPTED' && event.extra?.newRoomCode) {
        sound.playCheer();
        navigate(`/room/${event.extra.newRoomCode}`);
      } else if (event.type === 'REMATCH_DECLINED') {
        setRematchState({ status: 'DECLINED', requesterName: '', message: event.message || 'Rematch declined.' });
      }
    });
    return () => gameSocket.disconnect();
  }, [scorecard?.roomCode, scorecard?.matchMode, scorecard?.matchId, scorecard?.players, user?.id, navigate]);

  const handleRequestRematch = async () => {
    sound.playClick();
    try {
      const res = await api.requestRematch(matchId);
      if (res?.status === 'ACCEPTED' && res.newRoomCode) {
        navigate(`/room/${res.newRoomCode}`);
      } else {
        setRematchState({ status: 'SENT', requesterName: 'You', message: 'Rematch request sent! Waiting for opponent...' });
      }
    } catch (err) {
      setRematchState({ status: 'DECLINED', requesterName: '', message: err.message || 'Could not request rematch.' });
    }
  };

  const handleRespondRematch = async (accept) => {
    sound.playClick();
    try {
      const res = await api.respondRematch(matchId, accept);
      if (accept && res?.newRoomCode) navigate(`/room/${res.newRoomCode}`);
      else setRematchState({ status: 'DECLINED', requesterName: '', message: 'You declined the rematch.' });
    } catch (_) {}
  };

  const handleShareResult = () => {
    if (!scorecard) return;
    sound.playClick();
    const text = `HandCricket Arena Match #${scorecard.matchId}: ${scorecard.resultSummary || 'Match Complete!'}`;
    navigator.clipboard.writeText(`${text} — ${window.location.href}`).then(() => {
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    }).catch(() => {});
  };

  if (loading) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="animate-spin text-3xl mb-3">🏏</div>
        <p className="text-sm text-slate-300">Calculating final scorecard...</p>
      </div>
    );
  }

  const {
    winnerName,
    resultSummary,
    victoryType,
    matchMode,
    aiDifficulty,
    startedAt,
    completedAt,
    players = [],
    innings = [],
    milestones = [],
  } = scorecard || {};

  const winningPlayer = players.find((p) => p.result === 'WON');
  const effectiveWinner = winnerName || winningPlayer?.playerName;
  const isTied = victoryType === 'TIE' || resultSummary?.toLowerCase().includes('tied');
  const badge = VICTORY_BADGES[victoryType] || VICTORY_BADGES.RUNS_WIN;
  const duration = formatDuration(startedAt, completedAt);
  const inn1 = innings.find((i) => i.inningsNumber === 1);
  const inn2 = innings.find((i) => i.inningsNumber === 2);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 sm:py-12 space-y-6">
      {/* Victory Celebration Card */}
      <div className="glass-panel-glow rounded-3xl p-6 sm:p-9 text-center relative overflow-hidden">
        <div className="absolute top-0 left-1/4 w-64 h-32 bg-[#00CFEA]/18 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-56 h-28 bg-[#FF7A1A]/18 rounded-full blur-3xl pointer-events-none" />

        <div className="relative space-y-3">
          <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-3xl gradient-orange-cyan flex items-center justify-center text-4xl shadow-xl mx-auto keep-white">
            {isTied ? '🤝' : '🏆'}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className={`px-3 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-gradient-to-r ${badge.color} text-white`}>
              {badge.label}
            </span>
            {duration && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/10 text-slate-200">
                <Clock className="w-3 h-3 text-[#00CFEA]" /> {duration}
              </span>
            )}
          </div>

          <h1 className="text-3xl sm:text-5xl font-display font-extrabold text-white">
            {!isTied && effectiveWinner ? (
              <span className="gradient-text-arena">{effectiveWinner} Wins!</span>
            ) : (
              <span className="text-[#00CFEA]">Match Tied!</span>
            )}
          </h1>

          <p className="text-sm sm:text-base text-slate-200 font-semibold max-w-xl mx-auto">
            {resultSummary || 'Epic hand cricket clash concluded.'}
          </p>

          {/* Rematch Notification Bar for Friends */}
          {matchMode === 'MULTIPLAYER' && rematchState.status === 'INCOMING' && (
            <div className="max-w-md mx-auto p-3.5 rounded-2xl bg-[#FF7A1A]/18 border border-[#FF7A1A]/60 space-y-2.5">
              <div className="text-xs font-bold text-white">{rematchState.message}</div>
              <div className="flex justify-center gap-2">
                <button type="button" onClick={() => handleRespondRematch(true)} className="btn-primary-orange px-4 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer">
                  Accept Rematch
                </button>
                <button type="button" onClick={() => handleRespondRematch(false)} className="neu-btn px-4 py-1.5 rounded-xl text-xs font-bold text-slate-300 cursor-pointer">
                  Decline
                </button>
              </div>
            </div>
          )}
          {matchMode === 'MULTIPLAYER' && (rematchState.status === 'SENT' || rematchState.status === 'DECLINED') && (
            <p className="text-xs font-bold text-[#00CFEA]">{rematchState.message}</p>
          )}

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-3">
            {matchMode === 'MULTIPLAYER' ? (
              <button
                type="button"
                onClick={handleRequestRematch}
                disabled={rematchState.status === 'SENT'}
                className="btn-primary-orange px-6 py-2.5 rounded-2xl font-extrabold text-sm flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{rematchState.status === 'SENT' ? 'Rematch Sent...' : 'Request Rematch'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => { sound.playClick(); navigate('/ai-arena'); }}
                className="btn-primary-orange px-6 py-2.5 rounded-2xl font-extrabold text-sm flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Play Again</span>
              </button>
            )}

            {matchMode === 'COMPUTER' && (
              <Link
                to="/ai-insights"
                onClick={() => sound.playClick()}
                className="btn-secondary-cyan px-5 py-2.5 rounded-2xl font-extrabold text-sm flex items-center gap-2"
              >
                <BrainCircuit className="w-4 h-4" />
                <span>AI Insights{aiDifficulty ? ` (${aiDifficulty})` : ''}</span>
              </Link>
            )}

            <button
              type="button"
              onClick={handleShareResult}
              className="neu-btn px-5 py-2.5 rounded-2xl font-bold text-sm text-[#00CFEA] flex items-center gap-2 cursor-pointer"
            >
              {copiedShare ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              <span>{copiedShare ? 'Copied!' : 'Share'}</span>
            </button>

            <Link
              to="/leaderboard"
              className="neu-btn px-5 py-2.5 rounded-2xl font-bold text-sm text-white flex items-center gap-2"
            >
              <Trophy className="w-4 h-4 text-[#FF7A1A]" />
              <span>Ranks</span>
            </Link>

            <Link
              to="/dashboard"
              className="neu-btn px-5 py-2.5 rounded-2xl font-bold text-sm text-slate-300 hover:text-white flex items-center gap-2"
            >
              <Home className="w-4 h-4" />
              <span>Dashboard</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Milestones Achieved */}
      {milestones.length > 0 && (
        <div className="glass-panel rounded-2xl p-4 sm:p-5">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#FF7A1A] mb-3 flex items-center gap-1.5">
            <Flame className="w-4 h-4" /> Milestones Achieved
          </div>
          <div className="flex flex-wrap gap-2.5">
            {milestones.map((m) => (
              <div key={m.id || `${m.inningsNumber}-${m.milestoneRuns}`} className="neu-inset rounded-xl px-3.5 py-2 border border-[#FF7A1A]/35 text-xs">
                <span className="font-scoreboard text-lg font-extrabold text-[#FF7A1A] mr-2">{m.milestoneRuns}</span>
                <span className="font-bold text-white">{m.playerName}</span>
                <span className="text-slate-400 ml-1.5">({m.ballsAtMilestone} balls)</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Innings Comparison Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[
          { inn: inn1, label: '1st Innings', border: 'border-[#00CFEA]/35', scoreColor: 'text-[#00CFEA]' },
          { inn: inn2, label: '2nd Innings (Chase)', border: 'border-[#FF7A1A]/35', scoreColor: 'text-[#FF7A1A]' },
        ].filter(({ inn }) => Boolean(inn)).map(({ inn, label, border, scoreColor }) => (
          <div key={label} className={`glass-panel rounded-2xl p-5 border ${border}`}>
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5 mb-3">
              <span className={`text-xs font-bold uppercase tracking-wider ${scoreColor}`}>{label}</span>
              <span className="text-xs font-scoreboard text-slate-400">Overs: {inn.oversNotation || '0.0'}</span>
            </div>
            <div className="text-base font-bold text-white mb-1">{inn.battingPlayerName}</div>
            <div className="font-scoreboard text-4xl font-extrabold mb-2">
              <span className={scoreColor}>{inn.totalRuns || 0}</span>
              <span className="text-slate-500 text-2xl"> / </span>
              <span className="text-white">{inn.wicketsLost || 0}</span>
            </div>
            <div className="text-xs text-slate-400">
              {inn.inningsNumber === 2 && inn.targetRuns
                ? <>Target <strong className="text-[#FF7A1A]">{inn.targetRuns}</strong> ({inn.ballsFaced || 0} balls)</>
                : <>Bowled by <strong className="text-white">{inn.bowlingPlayerName}</strong> ({inn.ballsFaced || 0} balls)</>}
            </div>
          </div>
        ))}
      </div>

      {/* Full Ball-by-Ball Scorecard */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowFullScorecard((v) => !v)}
          className="w-full p-4 flex items-center justify-between text-xs sm:text-sm font-extrabold uppercase tracking-wider text-white hover:bg-white/5 transition cursor-pointer"
        >
          <span>Complete Ball-by-Ball Scorecard</span>
          {showFullScorecard ? <ChevronUp className="w-5 h-5 text-[#00CFEA]" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
        </button>

        {showFullScorecard && (
          <div className="p-4 pt-0 space-y-5">
            {[inn1, inn2].filter(Boolean).map((inn, idx) => (
              <div key={idx} className="border-t border-white/10 pt-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#00CFEA] mb-2">
                  Innings {inn.inningsNumber}: {inn.battingPlayerName} ({inn.totalRuns}/{inn.wicketsLost} in {inn.oversNotation} ov)
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/10 text-slate-400 font-semibold uppercase tracking-wider">
                        <th className="py-2 px-3">Ball #</th>
                        <th className="py-2 px-3">Batter</th>
                        <th className="py-2 px-3">Bowler</th>
                        <th className="py-2 px-3">Outcome</th>
                        <th className="py-2 px-3">Commentary</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {inn.deliveries?.map((d, dIdx) => (
                        <tr key={dIdx} className={d.isWicket ? 'bg-red-500/10' : 'hover:bg-white/5'}>
                          <td className="py-2 px-3 font-scoreboard font-bold text-[#00CFEA]">#{d.deliveryNumber}</td>
                          <td className="py-2 px-3 font-scoreboard font-bold text-[#FF7A1A]">{d.batterNumber}</td>
                          <td className="py-2 px-3 font-scoreboard font-bold text-[#00CFEA]">{d.opponentNumber}</td>
                          <td className="py-2 px-3">
                            {d.isWicket ? (
                              <span className="px-2 py-0.5 rounded font-bold bg-red-500/25 text-red-200 border border-red-400/50">WICKET</span>
                            ) : (
                              <span className={`font-scoreboard font-bold ${d.runsScored >= 6 ? 'text-[#FF7A1A]' : 'text-[#00CFEA]'}`}>
                                {d.runsScored} {d.runsScored === 1 ? 'run' : 'runs'}
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-slate-300">{d.commentary}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
