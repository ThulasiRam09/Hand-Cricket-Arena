import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';
import { guestStorage } from '../services/guestStorage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('hca_token'));
  const [isGuest, setIsGuest] = useState(localStorage.getItem('hca_is_guest') === 'true');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      if (token && !isGuest) {
        try {
          const profile = await api.getMe();
          setUser({ ...profile, isMultiDeviceSynced: true });
        } catch (err) {
          console.warn('Session expired or invalid token');
          logout();
        }
      } else if (isGuest) {
        const guestName = localStorage.getItem('hca_guest_name') || 'Guest Player';
        const deviceId = guestStorage.getDeviceId();
        setUser({ username: guestName, isGuest: true, deviceId, isMultiDeviceSynced: false });
      }
      setLoading(false);
    }
    loadUser();
  }, [token, isGuest]);

  const login = async (usernameOrEmail, password) => {
    const res = await api.login({ usernameOrEmail, password });
    localStorage.setItem('hca_token', res.token);
    localStorage.removeItem('hca_is_guest');
    localStorage.removeItem('hca_guest_name');
    setToken(res.token);
    setIsGuest(false);
    setUser({ id: res.userId, username: res.username, email: res.email, role: res.role, isMultiDeviceSynced: true });
    return res;
  };

  const register = async (username, email, password) => {
    const res = await api.register({ username, email, password });
    localStorage.setItem('hca_token', res.token);
    localStorage.removeItem('hca_is_guest');
    localStorage.removeItem('hca_guest_name');
    setToken(res.token);
    setIsGuest(false);
    setUser({ id: res.userId, username: res.username, email: res.email, role: res.role, isMultiDeviceSynced: true });
    return res;
  };

  const loginWithSocial = async (provider, email, name) => {
    const res = await api.socialLogin({ provider, email, name });
    localStorage.setItem('hca_token', res.token);
    localStorage.removeItem('hca_is_guest');
    localStorage.removeItem('hca_guest_name');
    setToken(res.token);
    setIsGuest(false);
    setUser({ id: res.userId, username: res.username, email: res.email, role: res.role, isMultiDeviceSynced: true });
    return res;
  };

  const continueAsGuest = (name = 'Guest Player') => {
    localStorage.removeItem('hca_token');
    localStorage.setItem('hca_is_guest', 'true');
    localStorage.setItem('hca_guest_name', name);
    const deviceId = guestStorage.getDeviceId();
    setToken(null);
    setIsGuest(true);
    setUser({ username: name, isGuest: true, deviceId, isMultiDeviceSynced: false });
  };

  const updateDisplayName = async (newName) => {
    const trimmed = (newName || '').trim();
    if (!trimmed) throw new Error('Name cannot be empty');

    if (isGuest) {
      guestStorage.setPlayerName(trimmed);
      setUser(prev => ({ ...prev, username: trimmed }));
      return { username: trimmed };
    } else {
      const updated = await api.updateUsername(trimmed);
      setUser(prev => ({ ...prev, username: updated.username }));
      return updated;
    }
  };

  const logout = () => {
    localStorage.removeItem('hca_token');
    localStorage.removeItem('hca_is_guest');
    localStorage.removeItem('hca_guest_name');
    setToken(null);
    setIsGuest(false);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      isAuthenticated: !!token && !isGuest,
      isGuest,
      loading,
      login,
      register,
      loginWithSocial,
      continueAsGuest,
      updateDisplayName,
      logout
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
