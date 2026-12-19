// REST API Client for HandCricket Arena
import { guestStorage } from './guestStorage';

// In dev mode, Vite proxy sends /api → localhost:9090
// In production (Vercel/Netlify), set VITE_API_URL to the backend URL (e.g., https://handcricket-arena-backend.onrender.com/api)
const RAW_API_BASE = (import.meta.env.VITE_API_URL || '/api').trim();
const API_BASE = RAW_API_BASE.replace(/\/+$/, '');

const MATCH_PLAYER_MAP_KEY = 'hca_match_player_ids';

export function getSavedMatchPlayerId(matchId) {
  try {
    const raw = localStorage.getItem(MATCH_PLAYER_MAP_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw);
    return map[String(matchId)] ?? null;
  } catch (_) {
    return null;
  }
}

export function saveMatchPlayerId(matchId, matchPlayerId) {
  if (!matchId || !matchPlayerId) return;
  try {
    const raw = localStorage.getItem(MATCH_PLAYER_MAP_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[String(matchId)] = matchPlayerId;
    localStorage.setItem(MATCH_PLAYER_MAP_KEY, JSON.stringify(map));
  } catch (_) {}
}

export function getIdentityHeaders() {
  const token = localStorage.getItem('hca_token');
  const isGuest = localStorage.getItem('hca_is_guest') === 'true';
  if (token && !isGuest) {
    return { 'Authorization': `Bearer ${token}` };
  }
  return { 'X-Guest-Id': guestStorage.getDeviceId() };
}

export function getCurrentGuestPayload() {
  const token = localStorage.getItem('hca_token');
  const isGuest = localStorage.getItem('hca_is_guest') === 'true';
  if (token && !isGuest) {
    return {};
  }
  return {
    guestToken: guestStorage.getDeviceId(),
    playerName: localStorage.getItem('hca_guest_name') || guestStorage.getPlayerName() || 'Guest Player'
  };
}

function getAuthHeader() {
  return getIdentityHeaders();
}

async function request(endpoint, options = {}) {
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${API_BASE}${normalizedEndpoint}`;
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
    console.error(`API Error on ${normalizedEndpoint}:`, err);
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
  createMatch: (data) => request('/matches', {
    method: 'POST',
    body: JSON.stringify({ ...getCurrentGuestPayload(), ...data })
  }),
  getMatch: (id) => request(`/matches/${id}`),
  getMatchByCode: (code) => request(`/matches/code/${encodeURIComponent((code || '').trim().toUpperCase())}`),
  joinMatch: (data) => request('/matches/join', {
    method: 'POST',
    body: JSON.stringify({
      ...getCurrentGuestPayload(),
      ...data,
      roomCode: (data.roomCode || '').trim().toUpperCase()
    })
  }),
  startMatch: (id, hostBatsFirst = true) => request(`/matches/${id}/start?hostBatsFirst=${hostBatsFirst}`, { method: 'POST' }),
  forfeitMatch: (id) => request(`/matches/${id}/forfeit`, { method: 'POST' }),
  submitMove: (id, number, clientDeliveryIndex) => {
    const guest = getCurrentGuestPayload();
    return request(`/matches/${id}/move`, {
      method: 'POST',
      body: JSON.stringify({ number, clientDeliveryIndex, ...(guest.guestToken ? { guestToken: guest.guestToken } : {}) })
    });
  },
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
