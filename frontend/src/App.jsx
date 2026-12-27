import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import Navbar from './components/Navbar';
import LiquidBlobs from './components/LiquidBlobs';
import CricketLoader from './components/CricketLoader';
import ProtectedRoute from './components/ProtectedRoute';
import PublicOnlyRoute from './components/PublicOnlyRoute';
import { useTheme } from './context/ThemeContext';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import OAuthCallbackPage from './pages/OAuthCallbackPage';
import LinkAccountPage from './pages/LinkAccountPage';
import RulesPage from './pages/RulesPage';

const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const AIArenaPage = lazy(() => import('./pages/AIArenaPage'));
const AIInsightsPage = lazy(() => import('./pages/AIInsightsPage'));
const FriendsArenaPage = lazy(() => import('./pages/FriendsArenaPage'));
const JoinRoomPage = lazy(() => import('./pages/JoinRoomPage'));
const MatchSetupPage = lazy(() => import('./pages/MatchSetupPage'));
const WaitingRoomPage = lazy(() => import('./pages/WaitingRoomPage'));
const LiveMatchPage = lazy(() => import('./pages/LiveMatchPage'));
const MatchResultPage = lazy(() => import('./pages/MatchResultPage'));
const GameModeSelectPage = lazy(() => import('./pages/GameModeSelectPage'));
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage'));
const MatchHistoryPage = lazy(() => import('./pages/MatchHistoryPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

export default function App() {
  const { reducedMotion } = useTheme();

  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>
      <div className="min-h-screen flex flex-col justify-between relative">
        <LiquidBlobs subtle />
        <Navbar />

        <main className="flex-1">
          <Suspense fallback={<CricketLoader />}>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/rules" element={<RulesPage />} />
              <Route path="/leaderboard" element={<LeaderboardPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/auth/oauth2/callback" element={<OAuthCallbackPage />} />
              <Route path="/auth/link-account" element={<LinkAccountPage />} />

              {/* Public-Only Routes (redirect signed-in users to /dashboard) */}
              <Route path="/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
              <Route path="/register" element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />

              {/* Protected Routes */}
              <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
              <Route path="/ai-arena" element={<ProtectedRoute allowGuest><AIArenaPage /></ProtectedRoute>} />
              <Route path="/ai-insights" element={<ProtectedRoute><AIInsightsPage /></ProtectedRoute>} />
              <Route path="/friends" element={<ProtectedRoute><FriendsArenaPage /></ProtectedRoute>} />
              <Route path="/rooms/create" element={<ProtectedRoute allowGuest><MatchSetupPage /></ProtectedRoute>} />
              <Route path="/rooms/join" element={<ProtectedRoute allowGuest><JoinRoomPage /></ProtectedRoute>} />
              <Route path="/modes" element={<ProtectedRoute allowGuest><GameModeSelectPage /></ProtectedRoute>} />
              <Route path="/setup" element={<ProtectedRoute allowGuest><MatchSetupPage /></ProtectedRoute>} />
              <Route path="/room/:roomCode" element={<ProtectedRoute allowGuest><WaitingRoomPage /></ProtectedRoute>} />
              <Route path="/match/:matchId" element={<ProtectedRoute allowGuest><LiveMatchPage /></ProtectedRoute>} />
              <Route path="/match/:matchId/result" element={<ProtectedRoute allowGuest><MatchResultPage /></ProtectedRoute>} />
              <Route path="/history" element={<ProtectedRoute allowGuest><MatchHistoryPage /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute allowGuest><ProfilePage /></ProtectedRoute>} />
              <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>

        <footer className="glass-panel border-t border-[#00CFEA]/20 py-7 px-4 text-center text-xs text-slate-400">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-lg">🏏</span>
              <span className="font-display font-extrabold text-sm gradient-text-arena">HandCricket Arena</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-5 font-semibold text-slate-300">
              <Link to="/ai-arena" className="hover:text-[#FF7A1A] transition">AI Arena</Link>
              <Link to="/friends" className="hover:text-[#00CFEA] transition">Friends</Link>
              <Link to="/leaderboard" className="hover:text-[#FF7A1A] transition">Leaderboard</Link>
              <Link to="/rules" className="hover:text-[#00CFEA] transition">Rules</Link>
            </div>
            <div className="text-slate-400">Every Number Has a Story. Every Match Is a Battle.</div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
