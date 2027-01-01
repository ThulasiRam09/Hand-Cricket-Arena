import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockUseAuth = vi.fn();
const mockGetMyStatistics = vi.fn();
const mockGetHistory = vi.fn();
const mockGetLeaderboard = vi.fn();
const mockGetScorecard = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('../services/api', () => ({
  api: {
    getMyStatistics: (...args) => mockGetMyStatistics(...args),
    getHistory: (...args) => mockGetHistory(...args),
    getLeaderboard: (...args) => mockGetLeaderboard(...args),
    getScorecard: (...args) => mockGetScorecard(...args),
  },
}));

vi.mock('../components/CricketLottie', () => ({
  default: () => <div data-testid="cricket-lottie-mock" />,
}));

vi.mock('../utils/sound', () => ({
  sound: { playClick: vi.fn() },
}));

import ArenaHub from '../components/hub/ArenaHub';

describe('ArenaHub Immersive Cricket Gaming Hub', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetLeaderboard.mockResolvedValue([]);
    mockGetMyStatistics.mockResolvedValue(null);
    mockGetHistory.mockResolvedValue([]);
    mockGetScorecard.mockResolvedValue(null);
  });

  it('renders full hub section hierarchy and honest empty/preview states for unauthenticated visitors', async () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: false, isGuest: false, user: null });

    render(
      <MemoryRouter>
        <ArenaHub />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(mockGetLeaderboard).toHaveBeenCalled();
    });
    expect(screen.getByText(/GOOD TO SEE YOU,/i)).toBeInTheDocument();
    expect(screen.getByText('ENTER THE ARENA')).toBeInTheDocument();
    expect(screen.getByText(/Scoreboard Preview · No Active Match/i)).toBeInTheDocument();
    expect(screen.getByText('CHOOSE YOUR BATTLE')).toBeInTheDocument();
    expect(screen.getByText('Challenge the AI')).toBeInTheDocument();
    expect(screen.getByText('Battle Your Friends')).toBeInTheDocument();
    expect(screen.getByText('YOUR PERFORMANCE')).toBeInTheDocument();
    expect(screen.getByText('RECENT BATTLES')).toBeInTheDocument();
    expect(screen.getByText('TOP PLAYERS')).toBeInTheDocument();
    expect(screen.getByText('01')).toBeInTheDocument();
    expect(screen.getByText('05')).toBeInTheDocument();
    expect(screen.getByText(/No battles recorded yet/i)).toBeInTheDocument();
  });

  it('redirects unauthenticated visitors to login when clicking PLAY WITH FRIENDS', () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: false, isGuest: false, user: null });

    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<ArenaHub />} />
          <Route path="/login" element={<div>Login Friends Auth Required</div>} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText('Battle Your Friends'));
    expect(screen.getByText('Login Friends Auth Required')).toBeInTheDocument();
  });

  it('renders real backend statistics, latest scorecard, recent battles, and leaderboard for authenticated player', async () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isGuest: false,
      user: { id: 1, username: 'virat_pro', displayName: 'Virat Pro' },
    });

    mockGetMyStatistics.mockResolvedValue({
      displayName: 'Virat Pro',
      matchesPlayed: 12,
      matchesWon: 9,
      matchesLost: 3,
      winPercentage: 75,
      highestScore: 104,
      currentWinStreak: 4,
      favoriteMode: 'AI Arena',
    });

    mockGetHistory.mockResolvedValue([
      {
        matchId: 55,
        opponentName: 'Arena AI (Expert)',
        matchMode: 'COMPUTER',
        result: 'WON',
        userScore: 84,
        userWickets: 2,
        userOvers: '4.2',
        opponentScore: 80,
        opponentWickets: 5,
        resultSummary: 'Virat Pro won by 8 wickets!',
        status: 'COMPLETED',
        createdAt: '2027-01-01T10:00:00Z',
      },
    ]);

    mockGetScorecard.mockResolvedValue({
      innings: [
        { inningsNumber: 1, totalRuns: 80, wicketsLost: 5, deliveries: [] },
        {
          inningsNumber: 2,
          totalRuns: 84,
          wicketsLost: 2,
          deliveries: [
            { deliveryNumber: 1, runsScored: 6, isWicket: false },
            { deliveryNumber: 2, runsScored: 4, isWicket: false },
          ],
        },
      ],
    });

    mockGetLeaderboard.mockResolvedValue([
      { userId: 7, rank: 1, username: 'dhoni_finisher', displayName: 'MS Dhoni', matchesWon: 25, winPercentage: 83 },
      { userId: 1, rank: 2, username: 'virat_pro', displayName: 'Virat Pro', matchesWon: 9, winPercentage: 75 },
    ]);

    render(
      <MemoryRouter>
        <ArenaHub />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Last Innings · Verified Result/i)).toBeInTheDocument();
    });

    expect(screen.getAllByText('12').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('104')).toBeInTheDocument();
    expect(screen.getByText('MS Dhoni')).toBeInTheDocument();
    expect(screen.getByText('25 Wins')).toBeInTheDocument();
    expect(screen.getByText(/Virat Pro won by 8 wickets!/i)).toBeInTheDocument();
  });
});
