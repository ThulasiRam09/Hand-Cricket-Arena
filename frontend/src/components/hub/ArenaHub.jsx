import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { guestStorage } from '../../services/guestStorage';
import { sound } from '../../utils/sound';
import WelcomeStrip from './WelcomeStrip';
import MatchArena from './MatchArena';
import MatchCentre from './MatchCentre';
import GameModeCard from './GameModeCard';
import PlayerStatistics from './PlayerStatistics';
import RecentMatches from './RecentMatches';
import LeaderboardPreview from './LeaderboardPreview';
import HowToPlaySteps from './HowToPlaySteps';

function computePlayerLevel(matchesPlayed = 0, matchesWon = 0) {
  const totalXp = matchesPlayed * 20 + matchesWon * 40;
  const level = 1 + Math.floor(totalXp / 100);
  const xpProgress = totalXp % 100;
  return { level, xpProgress };
}

export default function ArenaHub({ showPhaseAnalytics = false }) {
  const { user, isAuthenticated, isGuest } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [recentMatches, setRecentMatches] = useState([]);
  const [latestScorecard, setLatestScorecard] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loadingStats, setLoadingStats] = useState(false);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(true);

  useEffect(() => {
    let active = true;
    setLoadingLeaderboard(true);
    api.getLeaderboard(0, 5, 'WINS')
      .then((lb) => {
        if (active) setLeaderboard(Array.isArray(lb) ? lb : []);
      })
      .catch(() => {
        if (active) setLeaderboard([]);
      })
      .finally(() => {
        if (active) setLoadingLeaderboard(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (isAuthenticated) {
      setLoadingStats(true);
      Promise.all([
        api.getMyStatistics().catch(() => null),
        api.getHistory(0, 5).catch(() => []),
      ])
        .then(async ([s, h]) => {
          if (!active) return;
          const matches = Array.isArray(h) ? h : [];
          setStats(s);
          setRecentMatches(matches);
          const firstCompleted = matches.find((m) => m.status !== 'IN_PROGRESS' && m.matchId);
          if (firstCompleted) {
            try {
              const sc = await api.getScorecard(firstCompleted.matchId);
              if (active) setLatestScorecard(sc);
            } catch (_) {
              if (active) setLatestScorecard(null);
            }
          } else {
            setLatestScorecard(null);
          }
        })
        .finally(() => {
          if (active) setLoadingStats(false);
        });
    } else if (isGuest) {
      setStats(guestStorage.getStats());
      setRecentMatches(guestStorage.getMatches().slice(0, 5));
      setLatestScorecard(null);
      setLoadingStats(false);
    } else {
      setStats(null);
      setRecentMatches([]);
      setLatestScorecard(null);
      setLoadingStats(false);
    }
    return () => { active = false; };
  }, [isAuthenticated, isGuest]);

  const handlePlayAI = () => {
    sound.playClick();
    navigate('/ai-arena');
  };

  const handlePlayFriends = () => {
    sound.playClick();
    if (!isAuthenticated) {
      navigate('/login?next=%2Ffriends&reason=friends_auth_required');
      return;
    }
    navigate('/friends');
  };

  const s = stats || {};
  const playerName = isAuthenticated
    ? (s.displayName || user?.displayName || user?.username || 'Champion')
    : isGuest
      ? (guestStorage.getPlayerName() || 'Guest Batter')
      : 'Challenger';

  const matchesPlayed = Number(s.matchesPlayed || 0);
  const matchesWon = Number(s.matchesWon || 0);
  const matchesLost = Number(s.matchesLost || 0);
  const winRate = Number(s.winPercentage || 0);
  const highestScore = Number(s.highestScore || 0);
  const streak = Number(s.currentWinStreak || 0);
  const { level, xpProgress } = computePlayerLevel(matchesPlayed, matchesWon);

  const activeMatch = recentMatches.find((m) => m.status === 'IN_PROGRESS') || null;
  const latestCompletedMatch = recentMatches.find((m) => m.status !== 'IN_PROGRESS') || null;

  const phases = isAuthenticated && Array.isArray(s.phaseBreakdown) && s.phaseBreakdown.some((p) => p.balls > 0)
    ? s.phaseBreakdown
    : null;
  const maxRR = phases ? Math.max(6, ...phases.map((p) => p.runRate || 0)) : 6;

  return (
    <div className="arena-hub-container">
      <div className="arena-grid">
        {/* 2. Player Welcome Strip */}
        <div className="hub-welcome-col">
          <WelcomeStrip
            playerName={playerName}
            avatarUrl={isAuthenticated ? (s.avatarUrl || user?.avatarUrl) : null}
            isAuthenticated={isAuthenticated}
            isGuest={isGuest}
            level={level}
            matchesPlayed={matchesPlayed}
            winRate={winRate}
            streak={streak}
          />
        </div>

        {/* 3. Main Match Arena (8 cols) + Match Centre (4 cols) */}
        <div className="arena-section-block">
          <div className="hub-section-heading">
            <div>
              <span className="hub-eyebrow">Live Hub</span>
              <h2 className="hub-title">ENTER THE ARENA</h2>
              <p className="hub-subtitle">Every number has a story. Every match is a battle.</p>
            </div>
          </div>

          <div className="hub-section-row">
            <div className="hub-arena-main">
              <MatchArena
                activeMatch={activeMatch}
                latestMatch={latestCompletedMatch}
                latestScorecard={latestScorecard}
                loading={loadingStats}
                onStartAI={handlePlayAI}
              />
            </div>

            <div className="hub-arena-centre">
              <MatchCentre
                isAuthenticated={isAuthenticated}
                isGuest={isGuest}
                activeMatch={activeMatch}
                latestMatch={latestCompletedMatch}
                level={level}
                xpProgress={xpProgress}
                favoriteMode={s.favoriteMode || 'AI Arena'}
              />
            </div>
          </div>
        </div>

        {/* 4. Play Mode Selection (6 + 6 cols) */}
        <div className="arena-section-block">
          <div className="hub-section-heading">
            <div>
              <span className="hub-eyebrow">Primary Battle Modes</span>
              <h2 className="hub-title">CHOOSE YOUR BATTLE</h2>
            </div>
          </div>

          <div className="hub-section-row">
            <div className="hub-mode-card">
              <GameModeCard
                variant="ai"
                badge="Orange · Adaptive Engine"
                title="Challenge the AI"
                description="Face an adaptive opponent that learns from your playing patterns."
                features={['Adaptive AI', 'Personalised difficulty', 'Match history']}
                ctaLabel="PLAY AGAINST AI"
                onSelect={handlePlayAI}
              />
            </div>

            <div className="hub-mode-card">
              <GameModeCard
                variant="friends"
                badge="Cyan · Real-Time Rooms"
                title="Battle Your Friends"
                description="Create private rooms and compete in real-time."
                features={['Private rooms', 'Live multiplayer', 'Text and voice chat']}
                ctaLabel="PLAY WITH FRIENDS"
                onSelect={handlePlayFriends}
              />
            </div>
          </div>
        </div>

        {/* 5. Player Statistics (4 × 3 cols) */}
        <div className="arena-section-block">
          <PlayerStatistics
            matchesPlayed={matchesPlayed}
            matchesWon={matchesWon}
            winRate={winRate}
            highestScore={highestScore}
            matchesLost={matchesLost}
            streak={streak}
            loading={loadingStats}
            isAuthenticated={isAuthenticated}
            isGuest={isGuest}
          />
        </div>

        {/* Optional Phase-Wise Run Rate Analytics (only on /dashboard when player has real data) */}
        {showPhaseAnalytics && phases && (
          <div className="hub-analytics-col hub-panel p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#00C8D8]">
                Run Rate By Phase
              </h3>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Powerplay · Middle · Death
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {phases.map((p) => (
                <div key={p.phase} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-slate-200">{p.phase}</span>
                    <span className="font-scoreboard text-[#FF8A1D]">
                      RR {p.runRate} <span className="text-slate-400 text-[10px] font-sans">({p.runs}r/{p.balls}b)</span>
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#0D171C] border border-[#29404B] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.max(p.runs > 0 ? 6 : 0, (p.runRate / maxRR) * 100))}%`,
                        background: p.color || '#00C8D8',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 6. Recent Matches (7 cols) + 7. Leaderboard Preview (5 cols) */}
        <div className="arena-section-block">
          <div className="hub-section-row">
            <div className="hub-recent-col">
              <RecentMatches
                matches={recentMatches}
                loading={loadingStats}
                isAuthenticated={isAuthenticated}
                isGuest={isGuest}
                onPlayNow={handlePlayAI}
              />
            </div>

            <div className="hub-leaderboard-col">
              <LeaderboardPreview
                players={leaderboard}
                loading={loadingLeaderboard}
              />
            </div>
          </div>
        </div>

        {/* 8. How to Play Compact Tutorial (Full width) */}
        <div className="hub-tutorial-col">
          <HowToPlaySteps />
        </div>
      </div>
    </div>
  );
}
