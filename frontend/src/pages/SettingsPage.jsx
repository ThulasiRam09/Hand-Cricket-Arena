import React, { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { api, resolveOAuthAuthorizationUrl, navigateToExternalUrl } from '../services/api';
import { sound } from '../utils/sound';
import { Sun, Moon, Volume2, Sparkles, Mic, CheckCircle2, AlertTriangle, Link2, Bell, Unlink } from 'lucide-react';

export default function SettingsPage() {
  const { theme, setTheme, reducedMotion, setReducedMotion } = useTheme();
  const { isAuthenticated, user } = useAuth();
  const [muted, setMuted] = useState(sound.isSoundMuted());
  const [micTest, setMicTest] = useState({ status: 'idle', message: '' });
  const [linked, setLinked] = useState({ hasPassword: true, emailVerified: false, providers: [] });
  const [providerStatus, setProviderStatus] = useState(null);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [emailNotifs, setEmailNotifs] = useState(user?.emailNotificationsEnabled !== false);
  const [accountMsg, setAccountMsg] = useState({ type: '', text: '' });
  const [emailStatus, setEmailStatus] = useState(null);
  const [testingEmail, setTestingEmail] = useState(false);

  const loadAccountSettings = () => {
    if (!isAuthenticated) return;
    api.getLinkedAccounts().then((d) => { if (d) setLinked(d); }).catch(() => {});
    api.getOAuthProviders().then((p) => { if (p) setProviderStatus(p); }).catch(() => {});
    api.getEmailStatus().then((s) => { if (s) setEmailStatus(s); }).catch(() => {});
  };

  const handleSendTestEmail = async () => {
    setTestingEmail(true);
    setAccountMsg({ type: '', text: '' });
    try {
      const res = await api.sendTestEmail();
      if (res?.sent) {
        setAccountMsg({ type: 'ok', text: `Test email delivered to ${res.recipient} via ${res.provider?.toUpperCase()}!` });
      } else {
        setAccountMsg({
          type: 'err',
          text: `Email test ${res?.status || 'FAILED'} (${res?.provider?.toUpperCase() || 'UNKNOWN'}): ${res?.errorMessage || 'Check email provider settings in Render.'}`,
        });
      }
      api.getEmailStatus().then((s) => { if (s) setEmailStatus(s); }).catch(() => {});
    } catch (err) {
      setAccountMsg({ type: 'err', text: err.message || 'Could not send test email.' });
    } finally {
      setTestingEmail(false);
    }
  };

  useEffect(() => {
    loadAccountSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  const handleTheme = (next) => {
    sound.playClick();
    setTheme(next);
    if (isAuthenticated) api.updateUserMe({ preferredTheme: next.toUpperCase() }).catch(() => {});
  };

  const handleEmailNotifs = async () => {
    const next = !emailNotifs;
    setEmailNotifs(next);
    try {
      await api.updateUserMe({ emailNotificationsEnabled: next });
      setAccountMsg({ type: 'ok', text: `Email notifications ${next ? 'enabled' : 'disabled'}.` });
    } catch (err) {
      setEmailNotifs(!next);
      setAccountMsg({ type: 'err', text: err.message });
    }
  };

  const handleUnlink = async (provider) => {
    setAccountMsg({ type: '', text: '' });
    try {
      await api.unlinkOAuthAccount(provider);
      setAccountMsg({ type: 'ok', text: `${provider} account unlinked.` });
      loadAccountSettings();
    } catch (err) {
      setAccountMsg({ type: 'err', text: err.message });
    }
  };

  const handleLink = async (key) => {
    if (oauthLoading) return;
    setAccountMsg({ type: '', text: '' });
    setOauthLoading(true);
    const result = await resolveOAuthAuthorizationUrl(key, providerStatus);
    if (result.providers) setProviderStatus(result.providers);
    if (!result.ok) {
      setAccountMsg({ type: 'err', text: result.error });
      setOauthLoading(false);
      return;
    }
    navigateToExternalUrl(result.url);
  };

  const handleTestMic = async () => {
    if (!navigator?.mediaDevices?.getUserMedia) {
      setMicTest({ status: 'error', message: 'Browser does not support microphone access.' });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setMicTest({ status: 'ok', message: 'Microphone access granted and ready for WebRTC voice chat!' });
    } catch (_) {
      setMicTest({ status: 'error', message: 'Microphone permission denied. Check browser site settings.' });
    }
  };

  const hasGoogle = linked.providers.some((p) => p.provider === 'GOOGLE');

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <div>
        <h1 className="text-3xl font-display font-extrabold text-white">Settings</h1>
        <p className="text-xs sm:text-sm text-slate-300 mt-1">Manage theme, connected sign-in providers, email alerts, audio, and accessibility.</p>
      </div>

      {accountMsg.text && (
        <div className={`p-3 rounded-2xl text-xs font-semibold border ${accountMsg.type === 'err' ? 'bg-red-500/15 border-red-400/50 text-red-300' : 'bg-[#00CFEA]/15 border-[#00CFEA]/45 text-slate-100'}`}>
          {accountMsg.text}
        </div>
      )}

      {/* Theme Switcher */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#FF7A1A]">Appearance Theme</h2>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleTheme('dark')}
            className={`p-4 rounded-2xl border flex items-center justify-center gap-2 font-bold text-sm cursor-pointer transition ${
              theme === 'dark' ? 'bg-[#00CFEA]/20 border-[#00CFEA] text-[#00CFEA]' : 'neu-btn text-slate-300'
            }`}
          >
            <Moon className="w-4 h-4" />
            <span>Dark Arena</span>
          </button>
          <button
            type="button"
            onClick={() => handleTheme('light')}
            className={`p-4 rounded-2xl border flex items-center justify-center gap-2 font-bold text-sm cursor-pointer transition ${
              theme === 'light' ? 'bg-[#FF7A1A]/15 border-[#FF7A1A] text-[#F05A00]' : 'neu-btn text-slate-300'
            }`}
          >
            <Sun className="w-4 h-4" />
            <span>Light Arena</span>
          </button>
        </div>
      </div>

      {/* Connected Sign-In Providers */}
      {isAuthenticated && (
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#00CFEA] flex items-center gap-1.5">
              <Link2 className="w-4 h-4" />
              <span>Connected Sign-In Providers</span>
            </h2>
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${linked.emailVerified ? 'bg-[#00CFEA]/20 text-[#00CFEA]' : 'bg-[#FF7A1A]/20 text-[#FF7A1A]'}`}>
              {linked.emailVerified ? 'Email Verified' : 'Unverified'}
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between p-3 rounded-2xl neu-inset">
              <div>
                <div className="font-bold text-white">Email & Password</div>
                <div className="text-[11px] text-slate-400">{user?.email}</div>
              </div>
              <span className="font-bold text-[#00CFEA]">{linked.hasPassword ? 'Active' : 'Not set'}</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-2xl neu-inset">
              <div>
                <div className="font-bold text-white">Google</div>
                <div className="text-[11px] text-slate-400">{hasGoogle ? 'Connected via OpenID Connect' : 'Not connected'}</div>
              </div>
              {hasGoogle ? (
                <button type="button" onClick={() => handleUnlink('GOOGLE')} className="neu-btn px-3 py-1.5 rounded-xl font-bold text-red-400 flex items-center gap-1 cursor-pointer">
                  <Unlink className="w-3.5 h-3.5" /> Unlink
                </button>
              ) : (
                <button type="button" disabled={oauthLoading} onClick={() => handleLink('google')} className="neu-btn px-3 py-1.5 rounded-xl font-bold text-[#00CFEA] cursor-pointer disabled:opacity-60">
                  {oauthLoading ? 'Connecting...' : 'Connect'}
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-3 border-t border-white/10">
            <div className="flex items-center gap-3">
              <Bell className="w-5 h-5 text-[#FF7A1A]" />
              <div>
                <div className="text-sm font-bold text-white">Email Notifications</div>
                <div className="text-[11px] text-slate-400">Receive emails for sign-ins, friend requests, and match invitations.</div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleEmailNotifs}
              className={`neu-btn px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${emailNotifs ? 'text-[#00CFEA]' : 'text-slate-400'}`}
            >
              {emailNotifs ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="rounded-2xl p-3.5 neu-inset space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-bold text-white">Email Delivery Diagnostics</div>
                <div className="text-[11px] text-slate-400">
                  Provider: <strong className="text-[#00CFEA] uppercase">{emailStatus?.provider || 'loading...'}</strong>
                  {emailStatus?.from && <> · From: <span className="text-slate-300">{emailStatus.from}</span></>}
                </div>
              </div>
              <button
                type="button"
                disabled={testingEmail}
                onClick={handleSendTestEmail}
                className="neu-btn px-3.5 py-1.5 rounded-xl font-bold text-[#FF9D42] cursor-pointer disabled:opacity-60"
              >
                {testingEmail ? 'Sending...' : 'Send Test Email'}
              </button>
            </div>
            {emailStatus?.recentEvents?.[0] && (
              <div className="text-[11px] text-slate-400 pt-1 border-t border-white/10">
                Latest: <strong className="text-white">{emailStatus.recentEvents[0].templateType}</strong>
                {' · '}
                <strong className={emailStatus.recentEvents[0].status === 'SENT' ? 'text-[#00CFEA]' : 'text-red-400'}>
                  {emailStatus.recentEvents[0].status}
                </strong>
                {emailStatus.recentEvents[0].errorMessage && (
                  <span className="block text-red-300 mt-0.5 break-words">{emailStatus.recentEvents[0].errorMessage}</span>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Audio & Motion */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#FF7A1A]">Audio & Accessibility</h2>

        <div className="flex items-center justify-between gap-4 py-2 border-b border-white/10">
          <div className="flex items-center gap-3">
            <Volume2 className="w-5 h-5 text-[#00CFEA]" />
            <div>
              <div className="text-sm font-bold text-white">Game Sound Effects</div>
              <div className="text-[11px] text-slate-400">Clicks, wickets, boundaries, and crowd cheers.</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const nowMuted = sound.toggleMute();
              setMuted(nowMuted);
              if (!nowMuted) sound.playClick();
            }}
            className={`neu-btn px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${!muted ? 'text-[#00CFEA]' : 'text-red-400'}`}
          >
            {!muted ? 'ON' : 'MUTED'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 py-2">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-[#FF7A1A]" />
            <div>
              <div className="text-sm font-bold text-white">Reduced Motion</div>
              <div className="text-[11px] text-slate-400">Minimize animations, liquid blobs, and Lottie loops.</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setReducedMotion(!reducedMotion)}
            className={`neu-btn px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${reducedMotion ? 'text-[#00CFEA]' : 'text-slate-300'}`}
          >
            {reducedMotion ? 'ENABLED' : 'OFF'}
          </button>
        </div>
      </div>

      {/* Microphone Check */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Mic className="w-5 h-5 text-[#FF7A1A]" />
            <div>
              <div className="text-sm font-bold text-white">Voice Chat Microphone Test</div>
              <div className="text-[11px] text-slate-400">Verify browser permissions before joining a friend match.</div>
            </div>
          </div>
          <button type="button" onClick={handleTestMic} className="neu-btn px-4 py-2 rounded-xl text-xs font-bold text-[#00CFEA] cursor-pointer">
            Test Mic
          </button>
        </div>
        {micTest.status !== 'idle' && (
          <div className={`p-3 rounded-xl text-xs flex items-center gap-2 ${micTest.status === 'ok' ? 'bg-[#00CFEA]/15 border border-[#00CFEA]/45 text-slate-100' : 'bg-red-500/15 border border-red-400/50 text-red-300'}`}>
            {micTest.status === 'ok' ? <CheckCircle2 className="w-4 h-4 text-[#00CFEA] shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
            <span>{micTest.message}</span>
          </div>
        )}
      </div>
    </div>
  );
}
