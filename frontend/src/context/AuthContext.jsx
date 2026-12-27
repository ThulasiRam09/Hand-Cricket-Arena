import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import { guestStorage } from '../services/guestStorage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('hca_token'));
  const [isGuest, setIsGuest] = useState(() => localStorage.getItem('hca_is_guest') === 'true');
  const [authStatus, setAuthStatus] = useState(() => {
    const savedToken = localStorage.getItem('hca_token');
    const savedGuest = localStorage.getItem('hca_is_guest') === 'true';
    return savedToken && !savedGuest ? 'loading' : 'unauthenticated';
  });
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState('');

  const clearLocalAuth = useCallback(() => {
    localStorage.removeItem('hca_token');
    localStorage.removeItem('hca_is_guest');
    localStorage.removeItem('hca_guest_name');
    setToken(null);
    setIsGuest(false);
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      const savedToken = localStorage.getItem('hca_token');
      const savedGuest = localStorage.getItem('hca_is_guest') === 'true';
      if (savedToken && !savedGuest) {
        setAuthStatus('loading');
        try {
          const profile = await api.getUserMe();
          if (!active) return;
          setUser({ ...profile, isMultiDeviceSynced: true });
          setToken(savedToken);
          setIsGuest(false);
          setAuthStatus('authenticated');
        } catch (err) {
          if (!active) return;
          clearLocalAuth();
          setSessionExpiredMessage('Your session expired. Please sign in again.');
          setAuthStatus('unauthenticated');
        }
      } else if (savedGuest) {
        const guestName = localStorage.getItem('hca_guest_name') || 'Guest Player';
        setUser({ username: guestName, displayName: guestName, isGuest: true, deviceId: guestStorage.getDeviceId(), isMultiDeviceSynced: false });
        setAuthStatus('unauthenticated');
      } else {
        setAuthStatus('unauthenticated');
      }
    }
    restoreSession();
    return () => { active = false; };
  }, [clearLocalAuth]);

  const applyAuthenticatedSession = useCallback((authRes) => {
    localStorage.setItem('hca_token', authRes.token);
    localStorage.removeItem('hca_is_guest');
    localStorage.removeItem('hca_guest_name');
    setSessionExpiredMessage('');
    setToken(authRes.token);
    setIsGuest(false);
    setUser({
      id: authRes.userId,
      username: authRes.username,
      displayName: authRes.username,
      email: authRes.email,
      role: authRes.role,
      emailVerified: authRes.emailVerified,
      isMultiDeviceSynced: true,
    });
    setAuthStatus('authenticated');

    // Hydrate full profile in background (displayName, avatarUrl, emailNotificationsEnabled, etc.)
    const issuedToken = authRes.token;
    api.getUserMe()
      .then((profile) => {
        if (profile && localStorage.getItem('hca_token') === issuedToken) {
          setUser((prev) => (prev ? { ...prev, ...profile, isMultiDeviceSynced: true } : prev));
        }
      })
      .catch(() => {});
  }, []);

  const login = async (usernameOrEmail, password) => {
    const res = await api.login({ usernameOrEmail, password });
    applyAuthenticatedSession(res);
    return res;
  };

  const completeOAuthLogin = useCallback((authRes) => {
    applyAuthenticatedSession(authRes);
  }, [applyAuthenticatedSession]);

  const register = async (username, email, password, fullName) => {
    const res = await api.register({ username, email, password, ...(fullName ? { fullName } : {}) });
    if (res?.token && !res?.requiresVerification) {
      applyAuthenticatedSession(res);
    }
    return res;
  };

  const continueAsGuest = (name = 'Guest Player') => {
    localStorage.removeItem('hca_token');
    localStorage.setItem('hca_is_guest', 'true');
    localStorage.setItem('hca_guest_name', name);
    setToken(null);
    setIsGuest(true);
    setUser({ username: name, displayName: name, isGuest: true, deviceId: guestStorage.getDeviceId(), isMultiDeviceSynced: false });
    setAuthStatus('unauthenticated');
  };

  const updateDisplayName = async (newName) => {
    const trimmed = (newName || '').trim();
    if (!trimmed) throw new Error('Name cannot be empty');
    if (isGuest) {
      guestStorage.setPlayerName(trimmed);
      setUser((prev) => ({ ...prev, username: trimmed, displayName: trimmed }));
      return { username: trimmed };
    }
    const updated = await api.updateUserMe({ displayName: trimmed });
    setUser((prev) => ({ ...prev, ...updated }));
    return updated;
  };

  const logout = () => {
    if (token && !isGuest) {
      api.logout().catch(() => {});
    }
    clearLocalAuth();
    setSessionExpiredMessage('');
    setAuthStatus('unauthenticated');
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      authStatus,
      loading: authStatus === 'loading',
      isAuthenticated: authStatus === 'authenticated' && !!token && !isGuest,
      isGuest,
      sessionExpiredMessage,
      clearSessionExpiredMessage: () => setSessionExpiredMessage(''),
      login,
      completeOAuthLogin,
      register,
      continueAsGuest,
      updateDisplayName,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
