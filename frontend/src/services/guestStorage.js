// Guest device-only local storage manager for HandCricket Arena
// Stores match records, career stats, and match history strictly on this device

const GUEST_DEVICE_ID_KEY = 'hca_guest_device_id';
const GUEST_STATS_KEY = 'hca_guest_stats';
const GUEST_MATCHES_KEY = 'hca_guest_matches';

function getOrCreateDeviceId() {
  let id = localStorage.getItem(GUEST_DEVICE_ID_KEY);
  if (!id) {
    id = 'guest-dev-' + Math.random().toString(36).substring(2, 10) + '-' + Date.now().toString(36);
    localStorage.setItem(GUEST_DEVICE_ID_KEY, id);
  }
  return id;
}

const defaultStats = {
  matchesPlayed: 0,
  matchesWon: 0,
  matchesLost: 0,
  matchesTied: 0,
  highestScore: 0,
  totalRuns: 0,
  ballsFaced: 0,
  fifties: 0,
  centuries: 0,
  daddyHundreds: 0, // 150+
  doubleCenturies: 0, // 200+
  ducks: 0, // dismissed for 0
};

export const guestStorage = {
  getDeviceId() {
    return getOrCreateDeviceId();
  },

  getStats() {
    try {
      const raw = localStorage.getItem(GUEST_STATS_KEY);
      if (!raw) return { ...defaultStats, deviceId: getOrCreateDeviceId() };
      const parsed = JSON.parse(raw);
      const stats = { ...defaultStats, ...parsed, deviceId: getOrCreateDeviceId() };
      stats.winPercentage = stats.matchesPlayed > 0
        ? Math.round((stats.matchesWon / stats.matchesPlayed) * 1000) / 10
        : 0;
      stats.strikeRate = stats.ballsFaced > 0
        ? Math.round((stats.totalRuns / stats.ballsFaced) * 1000) / 10
        : 0;
      return stats;
    } catch (_) {
      return { ...defaultStats, deviceId: getOrCreateDeviceId() };
    }
  },

  recordMatch({
    opponentName,
    userScore,
    userWickets,
    userOvers,
    userBallsFaced = 0,
    oppScore,
    oppWickets,
    oppOvers,
    result, // 'WON', 'LOST', 'TIED'
    resultSummary,
    formatType,
    oversLimit,
    wicketsLimit,
    matchId
  }) {
    const stats = this.getStats();
    stats.matchesPlayed += 1;
    if (result === 'WON') stats.matchesWon += 1;
    else if (result === 'LOST') stats.matchesLost += 1;
    else stats.matchesTied += 1;

    stats.totalRuns += (userScore || 0);
    stats.ballsFaced += (userBallsFaced || 0);

    if ((userScore || 0) > stats.highestScore) {
      stats.highestScore = userScore;
    }

    // Milestones
    if (userScore >= 200) stats.doubleCenturies += 1;
    else if (userScore >= 150) stats.daddyHundreds += 1;
    else if (userScore >= 100) stats.centuries += 1;
    else if (userScore >= 50) stats.fifties += 1;

    // Duck out: if dismissed (userWickets > 0) with 0 runs
    if (userWickets > 0 && userScore === 0) {
      stats.ducks += 1;
    }

    try {
      localStorage.setItem(GUEST_STATS_KEY, JSON.stringify(stats));

      const matches = this.getMatches();
      const newMatch = {
        matchId: matchId || Date.now(),
        opponentName: opponentName || 'Computer AI',
        userScore: userScore || 0,
        userWickets: userWickets || 0,
        userOvers: userOvers || '0.0',
        opponentScore: oppScore || 0,
        opponentWickets: oppWickets || 0,
        opponentOvers: oppOvers || '0.0',
        result: result || 'TIED',
        resultSummary: resultSummary || 'Match Concluded',
        formatType: formatType || 'OVERS',
        oversLimit: oversLimit || 5,
        wicketsLimit: wicketsLimit || 10,
        createdAt: new Date().toISOString(),
        isGuestMatch: true
      };
      matches.unshift(newMatch);
      localStorage.setItem(GUEST_MATCHES_KEY, JSON.stringify(matches.slice(0, 50)));
    } catch (e) {
      console.warn('Could not save guest match:', e);
    }

    return stats;
  },

  getMatches() {
    try {
      const raw = localStorage.getItem(GUEST_MATCHES_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  },

  clearData() {
    localStorage.removeItem(GUEST_STATS_KEY);
    localStorage.removeItem(GUEST_MATCHES_KEY);
  },

  getPlayerName() {
    return localStorage.getItem('hca_guest_name') || 'Guest Batter';
  },

  setPlayerName(name) {
    if (name && name.trim()) {
      localStorage.setItem('hca_guest_name', name.trim());
    }
  }
};
