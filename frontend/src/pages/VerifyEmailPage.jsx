import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { CheckCircle2, AlertCircle, Mail } from 'lucide-react';
import CricketLottie from '../components/CricketLottie';

// Deduplicates single-use email verification token calls across React 18 StrictMode double-mounts.
const inFlightVerifications = new Map();

function verifyEmailOnce(token) {
  if (!inFlightVerifications.has(token)) {
    const promise = api.verifyEmail(token).then(
      (res) => {
        setTimeout(() => inFlightVerifications.delete(token), 5000);
        return res;
      },
      (err) => {
        inFlightVerifications.delete(token);
        throw err;
      }
    );
    inFlightVerifications.set(token, promise);
  }
  return inFlightVerifications.get(token);
}

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [status, setStatus] = useState(token ? 'verifying' : 'missing'); // verifying | success | error | missing
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) return;
    let active = true;
    verifyEmailOnce(token)
      .then((res) => {
        if (!active) return;
        setStatus('success');
        setMessage(res?.message || 'Email verified successfully! Your account is now active.');
      })
      .catch((err) => {
        if (!active) return;
        setStatus('error');
        setMessage(err.message || 'Verification link is invalid or expired.');
      });
    return () => { active = false; };
  }, [token]);

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="glass-panel-glow rounded-3xl p-8 text-center space-y-5">
        {status === 'verifying' && (
          <>
            <CricketLottie name="ball" className="w-16 h-16 mx-auto" />
            <h1 className="text-2xl font-display font-extrabold text-white">Verifying Your Email...</h1>
            <p className="text-xs text-slate-300">Just a moment while we activate your HandCricket Arena pass.</p>
          </>
        )}
        {status === 'success' && (
          <>
            <CheckCircle2 className="w-14 h-14 text-[#00CFEA] mx-auto" />
            <h1 className="text-2xl font-display font-extrabold text-white">Email Verified!</h1>
            <p className="text-sm text-slate-300">{message}</p>
            <Link to="/login" className="btn-primary-orange inline-block px-7 py-3 rounded-2xl text-sm font-extrabold">
              Sign In to Arena
            </Link>
          </>
        )}
        {(status === 'error' || status === 'missing') && (
          <>
            {status === 'missing' ? <Mail className="w-14 h-14 text-[#FF7A1A] mx-auto" /> : <AlertCircle className="w-14 h-14 text-red-400 mx-auto" />}
            <h1 className="text-2xl font-display font-extrabold text-white">
              {status === 'missing' ? 'Check Your Inbox' : 'Verification Failed'}
            </h1>
            <p className="text-xs text-slate-300">
              {status === 'missing'
                ? 'Open the verification link we sent to your email address to activate your account.'
                : message}
            </p>
            <Link to="/login" className="neu-btn inline-block px-6 py-2.5 rounded-2xl text-xs font-bold text-[#00CFEA]">
              Back to Sign In
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
