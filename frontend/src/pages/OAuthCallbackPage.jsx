import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import CricketLottie from '../components/CricketLottie';

// Deduplicates single-use OAuth code exchanges across React 18 StrictMode double-mounts.
const inFlightOAuthExchanges = new Map();

function exchangeOnce(code) {
  if (!inFlightOAuthExchanges.has(code)) {
    const promise = api.exchangeOAuthCode(code).then(
      (res) => {
        // Keep resolved entry briefly so StrictMode remounts reuse it without re-hitting backend.
        setTimeout(() => inFlightOAuthExchanges.delete(code), 5000);
        return res;
      },
      (err) => {
        inFlightOAuthExchanges.delete(code);
        throw err;
      }
    );
    inFlightOAuthExchanges.set(code, promise);
  }
  return inFlightOAuthExchanges.get(code);
}

export default function OAuthCallbackPage() {
  const [params] = useSearchParams();
  const code = params.get('code') || '';
  const { completeOAuthLogin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!code) {
      navigate('/login?oauthError=state_expired', { replace: true });
      return;
    }
    let active = true;
    exchangeOnce(code)
      .then((authRes) => {
        if (!active) return;
        completeOAuthLogin(authRes);
        navigate('/dashboard', { replace: true });
      })
      .catch(() => {
        if (!active) return;
        navigate('/login?oauthError=state_expired', { replace: true });
      });
    return () => { active = false; };
  }, [code, completeOAuthLogin, navigate]);

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="glass-panel-glow rounded-3xl p-8 text-center space-y-4">
        <CricketLottie name="ball" className="w-16 h-16 mx-auto" />
        <h1 className="text-xl font-display font-bold text-white">Completing Secure Sign-In...</h1>
        <p className="text-xs text-slate-300">Connecting your HandCricket Arena session.</p>
      </div>
    </div>
  );
}
