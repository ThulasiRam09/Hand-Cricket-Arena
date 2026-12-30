// REST API Client for HandCricket Arena
import { guestStorage } from './guestStorage';

const RAW_API_BASE = (import.meta.env.VITE_API_URL || '/api').trim();
const API_BASE = RAW_API_BASE.replace(/\/+$/, '');
const MATCH_PLAYER_MAP_KEY = 'hca_match_player_ids';

export function getBackendOrigin() {
  if (/^https?:\/\//i.test(RAW_API_BASE)) {
    return RAW_API_BASE.replace(/\/+$/, '').replace(/\/api$/i, '');
  }
  if (import.meta.env.DEV) {
    return (import.meta.env.VITE_BACKEND_ORIGIN || 'http://localhost:9090').replace(/\/+$/, '');
  }
  return typeof window !== 'undefined' ? window.location.origin : '';
}

export function navigateToExternalUrl(url) {
  window.location.assign(url);
}

export async function resolveOAuthAuthorizationUrl(providerKey = 'google', cachedProviders = null) {
  const fallbackPath = `/oauth2/authorization/${providerKey}`;
  let providers = cachedProviders;

  if (!providers) {
    try {
      providers = await api.getOAuthProviders();
    } catch (_) {
      providers = null;
    }
  }

  if (providers && providers[providerKey] && providers[providerKey].configured === false) {
    return {
      ok: false,
      configured: false,
      providers,
      error: 'Google OAuth is not configured on this server yet. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend environment variables (see README).',
    };
  }

  const authPath = providers?.[providerKey]?.authorizationUrl || fallbackPath;
  return {
    ok: true,
    configured: true,
    providers,
    url: `${getBackendOrigin()}${authPath}`,
  };
}

export function getSavedMatchPlayerId(matchId) {
  try {
    const raw = localStorage.getItem(MATCH_PLAYER_MAP_KEY);
    if (!raw) return null;
    return JSON.parse(raw)[String(matchId)] ?? null;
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
    return { Authorization: `Bearer ${token}` };
  }
  return { 'X-Guest-Id': guestStorage.getDeviceId() };
}

export function getCurrentGuestPayload() {
  const token = localStorage.getItem('hca_token');
  const isGuest = localStorage.getItem('hca_is_guest') === 'true';
  if (token && !isGuest) return {};
  return {
    guestToken: guestStorage.getDeviceId(),
    playerName: localStorage.getItem('hca_guest_name') || guestStorage.getPlayerName() || 'Guest Player'
  };
}

async function request(endpoint, options = {}) {
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${API_BASE}${normalizedEndpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...getIdentityHeaders(),
    ...options.headers,
  };

  const res = await fetch(url, { ...options, headers });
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
}

export const api = {
  // Auth
  register: (data) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data) => request('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  refreshToken: () => request('/auth/refresh', { method: 'POST' }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  getMe: () => request('/auth/me'),

  // Real OAuth 2.0 / OIDC (Google)
  getOAuthProviders: () => request('/auth/providers'),
  exchangeOAuthCode: (code) => request(`/auth/oauth2/success?code=${encodeURIComponent(code)}`),
  linkOAuthAccount: (data) => request('/auth/oauth2/link', { method: 'POST', body: JSON.stringify(data) }),
  getLinkedAccounts: () => request('/auth/linked-accounts'),
  unlinkOAuthAccount: (provider) => request(`/auth/linked-accounts/${encodeURIComponent(provider)}`, { method: 'DELETE' }),
  getEmailStatus: () => request('/auth/email-status'),
  sendTestEmail: () => request('/auth/email-test', { method: 'POST' }),

  // Transactional Email Flows
  verifyEmail: (token) => request('/email/verify', { method: 'POST', body: JSON.stringify({ token }) }),
  resendVerification: (email) => request('/email/resend-verification', { method: 'POST', body: JSON.stringify({ email }) }),
  forgotPassword: (email) => request('/email/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (token, newPassword) => request('/email/reset-password', { method: 'POST', body: JSON.stringify({ token, newPassword }) }),

  // Notifications
  getNotifications: () => request('/notifications'),
  markNotificationRead: (id) => request(`/notifications/${id}/read`, { method: 'POST' }),
  markAllNotificationsRead: () => request('/notifications/read-all', { method: 'POST' }),

  // Users
  getUserMe: () => request('/users/me'),
  updateUserMe: (data) => request('/users/me', { method: 'PUT', body: JSON.stringify(data) }),
  searchUsers: (username) => request(`/users/search?username=${encodeURIComponent(username || '')}`),
  getPublicProfile: (id) => request(`/users/${id}/profile`),

  // Friends
  getFriends: () => request('/friends'),
  getFriendRequests: () => request('/friends/requests'),
  sendFriendRequest: (data) => request('/friends/requests', { method: 'POST', body: JSON.stringify(data) }),
  acceptFriendRequest: (id) => request(`/friends/requests/${id}/accept`, { method: 'POST' }),
  rejectFriendRequest: (id) => request(`/friends/requests/${id}/reject`, { method: 'POST' }),
  removeFriend: (friendId) => request(`/friends/${friendId}`, { method: 'DELETE' }),

  // Rooms & Invitations
  createRoom: (data) => request('/rooms', { method: 'POST', body: JSON.stringify({ ...getCurrentGuestPayload(), ...data }) }),
  joinRoom: (data) => request('/rooms/join', {
    method: 'POST',
    body: JSON.stringify({ ...getCurrentGuestPayload(), ...data, roomCode: (data.roomCode || '').trim().toUpperCase() })
  }),
  getRoom: (code) => request(`/rooms/${encodeURIComponent((code || '').trim().toUpperCase())}`),
  toggleRoomReady: (code, ready = true) => request(`/rooms/${encodeURIComponent((code || '').trim().toUpperCase())}/ready`, {
    method: 'POST', body: JSON.stringify({ ready })
  }),
  startRoom: (code, hostBatsFirst = true) => request(`/rooms/${encodeURIComponent((code || '').trim().toUpperCase())}/start?hostBatsFirst=${hostBatsFirst}`, { method: 'POST' }),
  performToss: (code) => request(`/rooms/${encodeURIComponent((code || '').trim().toUpperCase())}/toss`, { method: 'POST' }),
  submitTossDecision: (code, decision) => request(`/rooms/${encodeURIComponent((code || '').trim().toUpperCase())}/toss/decision`, {
    method: 'POST', body: JSON.stringify({ decision })
  }),
  leaveRoom: (code) => request(`/rooms/${encodeURIComponent((code || '').trim().toUpperCase())}/leave`, { method: 'POST' }),
  getRoomChat: (code) => request(`/rooms/${encodeURIComponent((code || '').trim().toUpperCase())}/chat`),
  sendRoomChat: (code, content) => {
    const guest = getCurrentGuestPayload();
    return request(`/rooms/${encodeURIComponent((code || '').trim().toUpperCase())}/chat`, {
      method: 'POST',
      body: JSON.stringify({ content, ...(guest.guestToken ? { guestToken: guest.guestToken } : {}) })
    });
  },
  inviteFriendToRoom: (code, friendId) => request(`/rooms/${encodeURIComponent((code || '').trim().toUpperCase())}/invite`, {
    method: 'POST', body: JSON.stringify({ friendId })
  }),
  getInvitations: () => request('/rooms/invitations'),
  respondInvitation: (id, accept) => request(`/rooms/invitations/${id}/respond`, {
    method: 'POST', body: JSON.stringify({ accept })
  }),

  // Matches
  getFormats: () => request('/matches/formats'),
  createMatch: (data) => request('/matches', { method: 'POST', body: JSON.stringify({ ...getCurrentGuestPayload(), ...data }) }),
  getMatch: (id) => request(`/matches/${id}`),
  getMatchByCode: (code) => request(`/matches/code/${encodeURIComponent((code || '').trim().toUpperCase())}`),
  joinMatch: (data) => request('/matches/join', {
    method: 'POST',
    body: JSON.stringify({ ...getCurrentGuestPayload(), ...data, roomCode: (data.roomCode || '').trim().toUpperCase() })
  }),
  startMatch: (id, hostBatsFirst = true) => request(`/matches/${id}/start?hostBatsFirst=${hostBatsFirst}`, { method: 'POST' }),
  forfeitMatch: (id) => request(`/matches/${id}/forfeit`, { method: 'POST' }),
  requestRematch: (id) => request(`/matches/${id}/rematch/request`, { method: 'POST' }),
  respondRematch: (id, accept) => request(`/matches/${id}/rematch/respond`, {
    method: 'POST', body: JSON.stringify({ accept })
  }),
  submitMove: (id, number, clientDeliveryIndex) => {
    const guest = getCurrentGuestPayload();
    return request(`/matches/${id}/move`, {
      method: 'POST',
      body: JSON.stringify({ number, clientDeliveryIndex, ...(guest.guestToken ? { guestToken: guest.guestToken } : {}) })
    });
  },
  getScorecard: (id) => request(`/matches/${id}/scorecard`),
  getHistory: (page = 0, size = 10, filters = {}) => {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    if (filters.mode && filters.mode !== 'ALL') params.set('mode', filters.mode);
    if (filters.result && filters.result !== 'ALL') params.set('result', filters.result);
    if (filters.format && filters.format !== 'ALL') params.set('format', filters.format);
    if (filters.from) params.set('from', filters.from);
    if (filters.to) params.set('to', filters.to);
    return request(`/matches/history?${params.toString()}`);
  },

  // AI
  getAIDifficulties: () => request('/ai/difficulty'),
  getAIProfile: () => request('/ai/profile'),
  getAIInsights: () => request('/ai/insights'),
  getAIStatistics: () => request('/ai/statistics'),

  // Statistics, Achievements & Leaderboard
  getMyStatistics: () => request('/statistics/me'),
  getAchievements: () => request('/achievements'),
  getProfile: () => request('/players/me'),
  updateUsername: (username) => request('/players/me/username', { method: 'PUT', body: JSON.stringify({ username }) }),
  getMyMatches: (page = 0, size = 10, filters = {}) => api.getHistory(page, size, filters),
  getLeaderboard: (page = 0, size = 20, category = 'WINS') =>
    request(`/leaderboard?page=${page}&size=${size}&category=${encodeURIComponent(category)}`),

  // WebRTC Voice ICE servers (STUN/TURN from backend env)
  getIceServers: () => request('/voice/ice-servers'),
};
