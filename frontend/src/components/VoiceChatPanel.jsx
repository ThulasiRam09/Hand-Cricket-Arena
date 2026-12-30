import React from 'react';
import { Mic, MicOff, PhoneCall, PhoneOff, Volume2, Radio, AlertTriangle } from 'lucide-react';

export default function VoiceChatPanel({ voice, enabled = true }) {
  if (!enabled) {
    return (
      <div className="glass-panel rounded-3xl p-4 text-center text-xs text-slate-400">
        Voice chat is disabled for this room. You can still use live text chat!
      </div>
    );
  }

  const {
    joined,
    muted,
    volume,
    setVolume,
    permissionStatus,
    connectionState,
    error,
    localSpeaking,
    remoteSpeaking,
    remoteMuted,
    participants,
    turnConfigured,
    joinVoice,
    leaveVoice,
    toggleMute,
  } = voice;

  const statusColor =
    connectionState === 'connected' ? 'text-[#00CFEA] bg-[#17212B]/80 border-[#00CFEA]/40'
      : connectionState === 'connecting' ? 'text-amber-300 bg-amber-950/60 border-amber-400/40'
        : connectionState === 'failed' ? 'text-red-300 bg-red-950/60 border-red-400/40'
          : 'text-slate-300 bg-white/5 border-white/10';

  return (
    <div className="glass-panel rounded-3xl p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Radio className={`w-4 h-4 ${joined ? 'text-[#00CFEA] animate-pulse' : 'text-cyan-400'}`} />
          <span className="text-xs font-bold uppercase tracking-wider text-white">Voice Chat (WebRTC)</span>
        </div>
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${statusColor}`}>
          {connectionState}
        </span>
      </div>

      {error && (
        <div className="p-2.5 rounded-xl bg-red-950/50 border border-red-500/40 text-red-200 text-[11px] flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {permissionStatus === 'denied' && (
        <p className="text-[11px] text-amber-300">
          Mic permission blocked in browser settings. Text chat remains fully available.
        </p>
      )}

      {!joined ? (
        <div className="text-center space-y-3 py-2">
          <p className="text-xs text-slate-300">
            Talk directly with your opponent using peer-to-peer WebRTC audio. Audio is never stored or routed through REST.
          </p>
          <button
            type="button"
            onClick={joinVoice}
            className="w-full py-3 rounded-2xl font-bold text-xs bg-gradient-to-r from-[#FF7A1A] to-[#F05A00] text-slate-950 shadow-lg flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition cursor-pointer"
          >
            <PhoneCall className="w-4 h-4" />
            <span>Join Voice Chat</span>
          </button>
          <div className="text-[10px] text-slate-400">
            ICE: STUN active {turnConfigured ? '+ TURN relay enabled' : '(configure TURN env vars for strict NATs)'}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Active Participants with Speaking Pulse */}
          {participants.length < 2 && (
            <div className="rounded-xl px-3 py-2 bg-[#00CFEA]/10 border border-[#00CFEA]/30 text-[11px] text-[#00CFEA] text-center font-semibold animate-pulse">
              Waiting for your friend to click Join Voice...
            </div>
          )}
          <div className="space-y-2">
            {participants.map((p) => {
              const speaking = p.isSelf ? localSpeaking && !muted : remoteSpeaking && !remoteMuted;
              const isMuted = p.isSelf ? muted : remoteMuted;
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between px-3 py-2 rounded-2xl border transition ${
                    speaking
                      ? 'bg-[#00CFEA]/20 border-[#00CFEA] shadow-[0_0_16px_rgba(163,230,53,0.35)]'
                      : 'neu-inset border-white/5'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-2.5 h-2.5 rounded-full ${speaking ? 'bg-[#00CFEA] animate-ping' : isMuted ? 'bg-red-400' : 'bg-[#00CFEA]'}`} />
                    <span className="text-xs font-semibold text-white truncate">
                      {p.isSelf ? `${p.name} (You)` : p.name}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold uppercase text-slate-300">
                    {isMuted ? 'Muted' : speaking ? 'Speaking' : 'Listening'}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Neumorphic Mic / Leave Controls */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={toggleMute}
              className={`neu-btn py-2.5 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                muted ? 'text-red-400 border-red-400/50' : 'text-[#00CFEA]'
              }`}
            >
              {muted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              <span>{muted ? 'Unmute Mic' : 'Mute Mic'}</span>
            </button>

            <button
              type="button"
              onClick={leaveVoice}
              className="neu-btn py-2.5 rounded-2xl text-xs font-bold text-red-300 flex items-center justify-center gap-1.5 hover:border-red-400 cursor-pointer"
            >
              <PhoneOff className="w-4 h-4" />
              <span>Leave Voice</span>
            </button>
          </div>

          {/* Volume Slider */}
          <div className="flex items-center gap-2.5">
            <Volume2 className="w-4 h-4 text-cyan-400 shrink-0" />
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="flex-1 accent-[#FF7A1A] cursor-pointer"
              aria-label="Voice chat volume"
            />
            <span className="text-[10px] font-scoreboard text-slate-300 w-8 text-right">{Math.round(volume * 100)}%</span>
          </div>
        </div>
      )}
    </div>
  );
}
