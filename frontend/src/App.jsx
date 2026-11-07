import React from 'react';
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import Navbar from './components/Navbar';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import GameModeSelectPage from './pages/GameModeSelectPage';
import MatchSetupPage from './pages/MatchSetupPage';
import WaitingRoomPage from './pages/WaitingRoomPage';
import LiveMatchPage from './pages/LiveMatchPage';
import MatchResultPage from './pages/MatchResultPage';
import LeaderboardPage from './pages/LeaderboardPage';
import MatchHistoryPage from './pages/MatchHistoryPage';
import ProfilePage from './pages/ProfilePage';
import RulesPage from './pages/RulesPage';

export default function App() {
  return (
    <div className="min-h-screen flex flex-col justify-between selection:bg-blue-600 selection:text-white">
      <Navbar />

      <main className="flex-1">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/modes" element={<GameModeSelectPage />} />
          <Route path="/setup" element={<MatchSetupPage />} />
          <Route path="/room/:roomCode" element={<WaitingRoomPage />} />
          <Route path="/match/:matchId" element={<LiveMatchPage />} />
          <Route path="/match/:matchId/result" element={<MatchResultPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/history" element={<MatchHistoryPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/rules" element={<RulesPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Stadium Footer */}
      <footer className="glass-panel border-t border-blue-900/60 py-8 px-4 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <span className="text-xl">🏏</span>
            <span className="font-display uppercase tracking-wider text-base font-bold bg-gradient-to-r from-sky-400 to-orange-400 bg-clip-text text-transparent">
              HandCricket Arena
            </span>
          </div>

          <div className="flex items-center space-x-6 text-slate-300">
            <Link to="/modes" className="hover:text-sky-400 transition">Play Match</Link>
            <Link to="/leaderboard" className="hover:text-amber-400 transition">Leaderboard</Link>
            <Link to="/history" className="hover:text-sky-400 transition">History & Records</Link>
            <Link to="/rules" className="hover:text-orange-400 transition">Rulebook</Link>
          </div>

          <div className="text-slate-500">
            Full-Stack Spring Boot 3 & React Platform • Multi-Device Cloud Sync & Device-Only Guest Support.
          </div>
        </div>
      </footer>
    </div>
  );
}
