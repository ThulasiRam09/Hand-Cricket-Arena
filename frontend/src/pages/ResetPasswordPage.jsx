import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { Lock, CheckCircle2, AlertCircle } from 'lucide-react';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
      setError('Password must include at least one letter and one number.');
      return;
    }
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    if (!token) { setError('Missing reset token. Please request a new reset email.'); return; }

    setLoading(true);
    try {
      await api.resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(err.message || 'Could not reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="glass-panel-glow rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#00CFEA]/20 border border-[#00CFEA]/45 flex items-center justify-center">
            <Lock className="w-7 h-7 text-[#00CFEA]" />
          </div>
          <h1 className="text-2xl font-display font-extrabold text-white">Reset Password</h1>
          <p className="text-xs text-slate-300">Create a strong new password (8+ chars, letters and numbers).</p>
        </div>

        {done ? (
          <div className="space-y-4 text-center">
            <div className="p-4 rounded-2xl bg-[#00CFEA]/15 border border-[#00CFEA]/45 text-xs text-slate-100 flex items-center gap-2 text-left">
              <CheckCircle2 className="w-5 h-5 text-[#00CFEA] shrink-0" />
              <span>Your password has been updated. You can now sign in with your new password.</span>
            </div>
            <Link to="/login" className="btn-primary-orange inline-block px-7 py-3 rounded-2xl text-sm font-extrabold">
              Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-red-500/15 border border-red-400/50 text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">New Password</label>
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="arena-input w-full px-4 py-3 rounded-2xl text-sm" placeholder="Minimum 8 characters" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">Confirm New Password</label>
              <input type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} className="arena-input w-full px-4 py-3 rounded-2xl text-sm" placeholder="Re-enter password" />
            </div>
            <button type="submit" disabled={loading} className="btn-primary-orange w-full py-3.5 rounded-2xl text-sm font-extrabold cursor-pointer disabled:opacity-60">
              {loading ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
