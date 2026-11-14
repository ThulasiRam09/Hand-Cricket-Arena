// REST API Client for HandCricket Arena

// In dev mode, Vite proxy sends /api → localhost:8080
// In production (Vercel/Netlify), set VITE_API_URL to the backend URL (e.g., https://handcricket-arena-backend.onrender.com/api)
const API_BASE = import.meta.env.VITE_API_URL || '/api';

function getAuthHeader() {
  const token = localStorage.getItem('hca_token');
  return token ? { 'Authorization': `Bearer ${token}` } : {};
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeader(),
    ...options.headers,
  };

  const config = {
    ...options,
    headers,
  };

  try {
    const res = await fetch(url, config);
    if (!res.ok) {
      let errorMsg = `Request failed: ${res.statusText}`;
      try {
        const errorData = await res.json();
        errorMsg = errorData.message || errorData.error || errorMsg;
      } catch (_) {}
      throw new Error(errorMsg);
    }
    if (res.status === 204) return null;
    return await res.json();
  } catch (err) {
    console.error(`API Error on ${endpoint}:`, err);
    throw err;
  }
}

export const api = {
  // Authentication
  register: (data) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data) => request('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  socialLogin: (data) => request('/auth/social', { method: 'POST', body: JSON.stringify(data) }),
  getMe: () => request('/auth/me'),

  // Matches
  getFormats: () => request('/matches/formats'),
  createMatch: (data) => request('/matches', { method: 'POST', body: JSON.stringify(data) }),
  getMatch: (id) => request(`/matches/${id}`),
  getMatchByCode: (code) => request(`/matches/code/${code}`),
  joinMatch: (data) => request('/matches/join', { method: 'POST', body: JSON.stringify(data) }),
  startMatch: (id, hostBatsFirst = true) => request(`/matches/${id}/start?hostBatsFirst=${hostBatsFirst}`, { method: 'POST' }),
  submitMove: (id, number, clientDeliveryIndex) => request(`/matches/${id}/move`, {
    method: 'POST',
    body: JSON.stringify({ number, clientDeliveryIndex })
  }),
  getScorecard: (id) => request(`/matches/${id}/scorecard`),
  getHistory: (page = 0, size = 10) => request(`/matches/history?page=${page}&size=${size}`),

  // Players & Leaderboard
  getProfile: () => request('/players/me'),
  updateUsername: (username) => request('/players/me/username', {
    method: 'PUT',
    body: JSON.stringify({ username })
  }),
  getMyMatches: (page = 0, size = 10) => request(`/players/me/matches?page=${page}&size=${size}`),
  getLeaderboard: (page = 0, size = 20) => request(`/leaderboard?page=${page}&size=${size}`),
};
