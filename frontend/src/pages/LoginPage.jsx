import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, getBackendOrigin, resolveOAuthAuthorizationUrl, navigateToExternalUrl } from '../services/api';
import { sound } from '../utils/sound';
import { LogIn, AlertCircle, CheckCircle2, Mail } from 'lucide-react';

function getOAuthErrorMessage(code) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const redirectUri = `${getBackendOrigin()}/login/oauth2/code/google`;
  const messages = {
    state_expired: `Your Google sign-in session expired or cookies were blocked. Start and finish sign-in on ${origin} and try again.`,
    access_denied: 'Google denied access. If your Google OAuth app is in Testing mode, add your Gmail under Test Users in Google Cloud Console.',
    invalid_client: 'Google rejected the Client ID or Client Secret. Check GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET (no extra quotes/spaces) and restart the backend.',
    redirect_mismatch: `Google OAuth redirect mismatch. Confirm ${redirectUri} is in Authorised redirect URIs in Google Cloud Console.`,
    token_error: 'Google token exchange or verification failed. Check the backend terminal log and verify GOOGLE_CLIENT_SECRET.',
    oauth_failed: 'OAuth sign-in was cancelled or failed. Please try again.',
    unverified_email: 'Your provider email is not verified. Verify it with Google or use email/password sign-in.',
    missing_identity: 'The authentication provider did not return required email/identity claims.',
    invalid_response: 'Unexpected response from the authentication provider.',
  };
  return messages[code] || 'Sign-in failed. Please try again.';
}

export default function LoginPage() {
  const { login, sessionExpiredMessage, clearSessionExpiredMessage } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [providers, setProviders] = useState(null);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [showResend, setShowResend] = useState(false);

  useEffect(() => {
    const oauthErr = params.get('oauthError');
    if (oauthErr) setError(getOAuthErrorMessage(oauthErr));
    if (params.get('reason') === 'friends_auth_required') {
      setNotice('Sign in with Google or Email to play in Friends Arena. Guest accounts are limited to AI Arena.');
    }
    api.getOAuthProviders().then((p) => { if (p) setProviders(p); }).catch(() => {});
  }, [params]);

  const handleOAuth = async (key) => {
    if (oauthLoading) return;
    sound.playClick();
    setError('');
    setOauthLoading(true);
    const result = await resolveOAuthAuthorizationUrl(key, providers);
    if (result.providers) setProviders(result.providers);
    if (!result.ok) {
      setError(result.error);
      setOauthLoading(false);
      return;
    }
    navigateToExternalUrl(result.url);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    sound.playClick();
    setError('');
    setNotice('');
    setShowResend(false);
    clearSessionExpiredMessage();
    setLoading(true);
    try {
      await login(usernameOrEmail, password);
      sound.playCheer();
      const next = params.get('next');
      navigate(next && next.startsWith('/') ? next : '/dashboard', { replace: true });
    } catch (err) {
      const msg = err.message || 'Login failed. Please check your credentials.';
      setError(msg);
      if (msg.toLowerCase().includes('verify')) setShowResend(true);
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!usernameOrEmail.includes('@')) {
      setError('Enter your registered email address in the field above to resend the verification link.');
      return;
    }
    try {
      const res = await api.resendVerification(usernameOrEmail.trim());
      setNotice(res?.message || 'Verification email sent if account is unverified.');
      setShowResend(false);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-10 sm:py-16">
      <div className="glass-panel-glow rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl gradient-orange-cyan flex items-center justify-center text-3xl shadow-lg keep-white">
            🏏
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white">Welcome Back</h1>
          <p className="text-xs text-slate-300">Sign in to continue your HandCricket Arena journey</p>
        </div>

        {(sessionExpiredMessage || error) && (
          <div className="p-3 rounded-2xl bg-red-500/15 border border-red-400/50 text-red-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error || sessionExpiredMessage}</span>
          </div>
        )}

        {notice && (
          <div className="p-3 rounded-2xl bg-[#00CFEA]/15 border border-[#00CFEA]/45 text-xs text-slate-100 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#00CFEA] shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {showResend && (
          <button type="button" onClick={handleResendVerification} className="w-full py-2.5 rounded-xl neu-btn text-xs font-bold text-[#00CFEA] flex items-center justify-center gap-1.5 cursor-pointer">
            <Mail className="w-3.5 h-3.5" /> Resend Verification Email
          </button>
        )}

        {/* Real OAuth 2.0 / OIDC Providers */}
        <div className="space-y-2.5">
          <button
            type="button"
            disabled={oauthLoading}
            onClick={() => handleOAuth('google')}
            className="w-full py-2.5 px-4 rounded-2xl neu-btn text-xs font-bold text-white flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg>
            <span>{oauthLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
          </button>
        </div>

        <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          <div className="flex-1 h-px bg-white/10" />
          <span>Or Email</span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">Username or Email</label>
            <input
              type="text"
              required
              value={usernameOrEmail}
              onChange={(e) => setUsernameOrEmail(e.target.value)}
              placeholder="player@arena.com"
              className="arena-input w-full px-4 py-3 rounded-2xl text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Password</label>
              <Link to="/forgot-password" className="text-[11px] font-bold text-[#00CFEA] hover:underline">Forgot password?</Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="arena-input w-full px-4 py-3 rounded-2xl text-sm"
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary-orange w-full py-3.5 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60">
            <LogIn className="w-4 h-4" />
            <span>{loading ? 'Signing In...' : 'Sign In'}</span>
          </button>
        </form>

        <p className="text-xs text-slate-400 text-center pt-1">
          New to HandCricket Arena?{' '}
          <Link to="/register" className="text-[#FF7A1A] font-bold hover:underline">Create an Account →</Link>
        </p>
      </div>
    </div>
  );
}
