import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, resolveOAuthAuthorizationUrl, navigateToExternalUrl } from '../services/api';
import { sound } from '../utils/sound';
import { UserPlus, AlertCircle, CheckCircle2, Mail } from 'lucide-react';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [pendingVerify, setPendingVerify] = useState(false);
  const [providers, setProviders] = useState(null);
  const [oauthLoading, setOauthLoading] = useState(false);

  useEffect(() => {
    api.getOAuthProviders().then((p) => { if (p) setProviders(p); }).catch(() => {});
  }, []);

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
    if (username.trim().length < 3) { setError('Username must be at least 3 characters.'); return; }
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
      setError('Password must include at least one letter and one number.');
      return;
    }
    if (password !== confirmPassword) { setError('Passwords do not match.'); return; }

    setLoading(true);
    try {
      const res = await register(username.trim(), email.trim(), password, fullName.trim());
      sound.playCheer();
      if (res?.requiresVerification) {
        setPendingVerify(true);
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  if (pendingVerify) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="glass-panel-glow rounded-3xl p-8 text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#00CFEA]/20 border border-[#00CFEA]/45 flex items-center justify-center">
            <Mail className="w-8 h-8 text-[#00CFEA]" />
          </div>
          <h1 className="text-2xl font-display font-extrabold text-white">Verify Your Email</h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            We sent a verification link to <strong className="text-[#FF7A1A]">{email}</strong>. Click the link in your inbox to activate your account and sign in.
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <Link to="/login" className="btn-primary-orange py-3 rounded-2xl text-sm font-extrabold">Go to Sign In</Link>
            <button type="button" onClick={() => api.resendVerification(email.trim()).catch(() => {})} className="neu-btn py-2.5 rounded-2xl text-xs font-bold text-[#00CFEA] cursor-pointer">
              Resend Verification Email
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10 sm:py-14">
      <div className="glass-panel-glow rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl gradient-orange-cyan flex items-center justify-center text-3xl shadow-lg keep-white">
            🏆
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white">Create Arena Account</h1>
          <p className="text-xs text-slate-300">Every Number Has a Story. Every Match Is a Battle.</p>
        </div>

        {error && (
          <div className="p-3 rounded-2xl bg-red-500/15 border border-red-400/50 text-red-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-2.5">
          <button type="button" disabled={oauthLoading} onClick={() => handleOAuth('google')} className="w-full py-2.5 px-4 rounded-2xl neu-btn text-xs font-bold text-white flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60">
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
          <span>Or with Email</span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">Full Name</label>
            <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Virat Sharma" className="arena-input w-full px-4 py-2.5 rounded-2xl text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">Username</label>
            <input type="text" required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="virat_strike" className="arena-input w-full px-4 py-2.5 rounded-2xl text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">Email Address</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="player@arena.com" className="arena-input w-full px-4 py-2.5 rounded-2xl text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">Password</label>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="8+ chars, letter & number" className="arena-input w-full px-4 py-2.5 rounded-2xl text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">Confirm Password</label>
            <input type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter password" className="arena-input w-full px-4 py-2.5 rounded-2xl text-sm" />
          </div>
          <button type="submit" disabled={loading} className="btn-primary-orange w-full py-3.5 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60">
            <UserPlus className="w-4 h-4" />
            <span>{loading ? 'Creating Account...' : 'Create Account'}</span>
          </button>
        </form>

        <div className="flex items-center gap-2 text-[11px] text-slate-400 justify-center">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#00CFEA]" />
          <span>Already have an account?</span>
          <Link to="/login" className="text-[#FF7A1A] font-bold hover:underline">Sign In →</Link>
        </div>
      </div>
    </div>
  );
}
