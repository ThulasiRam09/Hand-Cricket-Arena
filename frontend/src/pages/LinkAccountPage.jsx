import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Link2, AlertCircle } from 'lucide-react';

export default function LinkAccountPage() {
  const [params] = useSearchParams();
  const linkToken = params.get('linkToken') || '';
  const provider = params.get('provider') || 'OAuth Provider';
  const email = params.get('email') || '';
  const { completeOAuthLogin } = useAuth();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLink = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const authRes = await api.linkOAuthAccount({ linkToken, provider, password });
      completeOAuthLogin(authRes);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not link account.');
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="glass-panel-glow rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl gradient-orange-cyan flex items-center justify-center keep-white">
            <Link2 className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-display font-extrabold text-white">Link {provider} Account</h1>
          <p className="text-xs text-slate-300">
            An account already exists for <strong className="text-[#00CFEA]">{email}</strong>. Enter your existing password to securely link {provider}.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-500/15 border border-red-400/50 text-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLink} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">Existing Password</label>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="arena-input w-full px-4 py-3 rounded-2xl text-sm" placeholder="Enter your HandCricket Arena password" />
          </div>
          <button type="submit" disabled={loading || !linkToken} className="btn-primary-orange w-full py-3.5 rounded-2xl text-sm font-extrabold cursor-pointer disabled:opacity-60">
            {loading ? 'Linking...' : `Verify & Link ${provider}`}
          </button>
        </form>

        <div className="text-center">
          <Link to="/login" className="text-xs font-bold text-[#00CFEA] hover:underline">Cancel and return to Login</Link>
        </div>
      </div>
    </div>
  );
}
