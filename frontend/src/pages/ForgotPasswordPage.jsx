import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { Mail, CheckCircle2, AlertCircle, ArrowLeft } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.forgotPassword(email.trim());
      setDone(true);
    } catch (err) {
      setError(err.message || 'Could not process request. Try again later.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="glass-panel-glow rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FF7A1A]/20 border border-[#FF7A1A]/45 flex items-center justify-center">
            <Mail className="w-7 h-7 text-[#FF7A1A]" />
          </div>
          <h1 className="text-2xl font-display font-extrabold text-white">Forgot Password</h1>
          <p className="text-xs text-slate-300">Enter your email address and we will send a time-limited reset link.</p>
        </div>

        {done ? (
          <div className="p-4 rounded-2xl bg-[#00CFEA]/15 border border-[#00CFEA]/45 text-xs text-slate-100 flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-[#00CFEA] shrink-0" />
            <span>If that email is registered, a password reset link has been dispatched. It expires in 30 minutes.</span>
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
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="arena-input w-full px-4 py-3 rounded-2xl text-sm"
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary-orange w-full py-3.5 rounded-2xl text-sm font-extrabold cursor-pointer disabled:opacity-60">
              {loading ? 'Sending Reset Link...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <div className="text-center pt-2">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#00CFEA] hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
