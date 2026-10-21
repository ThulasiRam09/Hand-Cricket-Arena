import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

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
          setUser(profile);
        } catch (err) {
          console.warn('Session expired or invalid token');
          logout();
        }
      } else if (isGuest) {
        const guestName = localStorage.getItem('hca_guest_name') || 'Guest Player';
        setUser({ username: guestName, isGuest: true });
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
    setUser({ id: res.userId, username: res.username, email: res.email, role: res.role });
    return res;
  };

  const register = async (username, email, password) => {
    const res = await api.register({ username, email, password });
    localStorage.setItem('hca_token', res.token);
    localStorage.removeItem('hca_is_guest');
    localStorage.removeItem('hca_guest_name');
    setToken(res.token);
    setIsGuest(false);
    setUser({ id: res.userId, username: res.username, email: res.email, role: res.role });
    return res;
  };

  const continueAsGuest = (name = 'Guest Player') => {
    localStorage.removeItem('hca_token');
    localStorage.setItem('hca_is_guest', 'true');
    localStorage.setItem('hca_guest_name', name);
    setToken(null);
    setIsGuest(true);
    setUser({ username: name, isGuest: true });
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
      continueAsGuest,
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
