import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import CricketLoader from './CricketLoader';

export default function ProtectedRoute({ children, allowGuest = false }) {
  const { isAuthenticated, isGuest, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <CricketLoader message="Restoring your session..." />;
  }

  if (!isAuthenticated && !(allowGuest && isGuest)) {
    const next = encodeURIComponent(location.pathname + location.search);
    const reason = !allowGuest && isGuest ? '&reason=friends_auth_required' : '';
    return <Navigate to={`/login?next=${next}${reason}`} replace />;
  }

  return children;
}
