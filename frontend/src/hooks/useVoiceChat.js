import { useEffect, useRef, useState, useCallback } from 'react';
import { api } from '../services/api';
import { gameSocket } from '../services/websocket';

/**
 * Real WebRTC peer-to-peer voice chat hook.
 * Signaling (offer, answer, ICE candidates, mute/join/leave) runs over Spring STOMP.
 * Audio flows directly peer-to-peer via RTCPeerConnection (never through REST or STOMP).
 */
export function useVoiceChat(roomCode, myPlayerId, myName, enabled = true) {
  const [joined, setJoined] = useState(false);
  const [muted, setMuted] = useState(false);
  const [micEnabled, setMicEnabled] = useState(true);
  const [volume, setVolume] = useState(0.9);
  const [permissionStatus, setPermissionStatus] = useState('prompt'); // prompt | granted | denied | unsupported
  const [connectionState, setConnectionState] = useState('idle'); // idle | connecting | connected | disconnected | failed
  const [error, setError] = useState('');
  const [localSpeaking, setLocalSpeaking] = useState(false);
  const [remoteSpeaking, setRemoteSpeaking] = useState(false);
  const [remoteMuted, setRemoteMuted] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [turnConfigured, setTurnConfigured] = useState(false);

  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const audioCtxRef = useRef(null);
  const speakingTimerRef = useRef(null);
  const unsubRef = useRef(null);
  const joinedRef = useRef(false);
  const myPlayerIdRef = useRef(myPlayerId);

  useEffect(() => {
    myPlayerIdRef.current = myPlayerId;
  }, [myPlayerId]);

  useEffect(() => {
    if (remoteAudioRef.current) {
      remoteAudioRef.current.volume = volume;
    }
  }, [volume]);

  const cleanupPeer = useCallback(() => {
    if (speakingTimerRef.current) {
      clearInterval(speakingTimerRef.current);
      speakingTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      try { audioCtxRef.current.close(); } catch (_) {}
      audioCtxRef.current = null;
    }
    if (pcRef.current) {
      try { pcRef.current.close(); } catch (_) {}
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null;
    }
    setLocalSpeaking(false);
    setRemoteSpeaking(false);
    setConnectionState('idle');
    setParticipants([]);
  }, []);

  const setupSpeakingDetector = useCallback((stream, isLocal) => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const id = setInterval(() => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;
        const speaking = avg > 16;
        if (isLocal) setLocalSpeaking(speaking);
        else setRemoteSpeaking(speaking);
      }, 140);

      if (isLocal) {
        if (speakingTimerRef.current) clearInterval(speakingTimerRef.current);
        speakingTimerRef.current = id;
      }
    } catch (_) {}
  }, []);

  const createPeerConnection = useCallback(async () => {
    let iceServers = [{ urls: 'stun:stun.l.google.com:19302' }];
    try {
      const cfg = await api.getIceServers();
      if (Array.isArray(cfg?.iceServers) && cfg.iceServers.length > 0) {
        iceServers = cfg.iceServers;
      }
      setTurnConfigured(Boolean(cfg?.turnConfigured));
    } catch (_) {}

    const pc = new RTCPeerConnection({ iceServers });

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current);
      });
    }

    pc.onicecandidate = (evt) => {
      if (evt.candidate && roomCode) {
        gameSocket.sendVoiceSignal(roomCode, {
          type: 'ice-candidate',
          candidate: evt.candidate.toJSON ? evt.candidate.toJSON() : evt.candidate,
        });
      }
    };

    pc.ontrack = (evt) => {
      const [remoteStream] = evt.streams;
      if (remoteAudioRef.current && remoteStream) {
        remoteAudioRef.current.srcObject = remoteStream;
        remoteAudioRef.current.play().catch(() => {});
        setupSpeakingDetector(remoteStream, false);
      }
    };

    pc.onconnectionstatechange = () => {
      const st = pc.connectionState;
      if (st === 'connected') setConnectionState('connected');
      else if (st === 'connecting') setConnectionState('connecting');
      else if (st === 'disconnected') setConnectionState('disconnected');
      else if (st === 'failed') {
        setConnectionState('failed');
        try { pc.restartIce(); } catch (_) {}
      }
    };

    pcRef.current = pc;
    return pc;
  }, [roomCode, setupSpeakingDetector]);

  const handleSignal = useCallback(async (signal) => {
    if (!signal || !joinedRef.current) return;
    if (myPlayerIdRef.current && signal.senderPlayerId === myPlayerIdRef.current) return;

    const senderName = signal.senderName || 'Opponent';

    try {
      if (signal.type === 'join') {
        setParticipants((prev) => {
          const exists = prev.some((p) => p.id === signal.senderPlayerId);
          return exists ? prev : [...prev, { id: signal.senderPlayerId, name: senderName }];
        });
        if (!pcRef.current) await createPeerConnection();
        // Deterministic glare prevention: higher playerId creates offer on join
        if (!myPlayerIdRef.current || myPlayerIdRef.current > signal.senderPlayerId) {
          const offer = await pcRef.current.createOffer();
          await pcRef.current.setLocalDescription(offer);
          gameSocket.sendVoiceSignal(roomCode, { type: 'offer', sdp: offer });
        }
      } else if (signal.type === 'offer') {
        if (!pcRef.current) await createPeerConnection();
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(signal.sdp));
        const answer = await pcRef.current.createAnswer();
        await pcRef.current.setLocalDescription(answer);
        gameSocket.sendVoiceSignal(roomCode, { type: 'answer', sdp: answer });
        setParticipants((prev) => {
          const exists = prev.some((p) => p.id === signal.senderPlayerId);
          return exists ? prev : [...prev, { id: signal.senderPlayerId, name: senderName }];
        });
      } else if (signal.type === 'answer' && pcRef.current) {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(signal.sdp));
      } else if (signal.type === 'ice-candidate' && pcRef.current && signal.candidate) {
        await pcRef.current.addIceCandidate(new RTCIceCandidate(signal.candidate));
      } else if (signal.type === 'mute-state') {
        setRemoteMuted(Boolean(signal.muted));
      } else if (signal.type === 'leave') {
        setParticipants((prev) => prev.filter((p) => p.id !== signal.senderPlayerId));
        setRemoteSpeaking(false);
        setConnectionState('disconnected');
        if (pcRef.current) {
          try { pcRef.current.close(); } catch (_) {}
          pcRef.current = null;
        }
      }
    } catch (err) {
      console.warn('WebRTC signaling error:', err?.message);
    }
  }, [createPeerConnection, roomCode]);

  const joinVoice = useCallback(async () => {
    if (!enabled || !roomCode) return;
    if (!navigator?.mediaDevices?.getUserMedia || typeof RTCPeerConnection === 'undefined') {
      setPermissionStatus('unsupported');
      setError('Your browser does not support WebRTC voice chat.');
      return;
    }

    setError('');
    setConnectionState('connecting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });
      localStreamRef.current = stream;
      setPermissionStatus('granted');
      setupSpeakingDetector(stream, true);

      if (unsubRef.current) unsubRef.current();
      unsubRef.current = gameSocket.subscribeVoice(roomCode, handleSignal);

      await createPeerConnection();
      joinedRef.current = true;
      setJoined(true);
      setMuted(false);
      setMicEnabled(true);
      setParticipants([{ id: myPlayerIdRef.current || 'me', name: myName || 'You', isSelf: true }]);

      gameSocket.sendVoiceSignal(roomCode, { type: 'join' });
    } catch (err) {
      setPermissionStatus('denied');
      setConnectionState('failed');
      setError(err?.name === 'NotAllowedError'
        ? 'Microphone permission denied. Enable mic access in your browser to use voice chat.'
        : 'Could not start microphone: ' + (err?.message || 'Unknown error'));
    }
  }, [enabled, roomCode, myName, handleSignal, createPeerConnection, setupSpeakingDetector]);

  const leaveVoice = useCallback(() => {
    if (joinedRef.current && roomCode) {
      gameSocket.sendVoiceSignal(roomCode, { type: 'leave' });
    }
    if (unsubRef.current) {
      unsubRef.current();
      unsubRef.current = null;
    }
    joinedRef.current = false;
    setJoined(false);
    cleanupPeer();
  }, [roomCode, cleanupPeer]);

  const toggleMute = useCallback(() => {
    if (!localStreamRef.current) return;
    const nextMuted = !muted;
    localStreamRef.current.getAudioTracks().forEach((t) => { t.enabled = !nextMuted; });
    setMuted(nextMuted);
    if (roomCode) gameSocket.sendVoiceSignal(roomCode, { type: 'mute-state', muted: nextMuted });
  }, [muted, roomCode]);

  const toggleMicEnabled = useCallback(() => {
    if (!localStreamRef.current) return;
    const next = !micEnabled;
    localStreamRef.current.getAudioTracks().forEach((t) => { t.enabled = next; });
    setMicEnabled(next);
    setMuted(!next);
    if (roomCode) gameSocket.sendVoiceSignal(roomCode, { type: 'mute-state', muted: !next });
  }, [micEnabled, roomCode]);

  useEffect(() => {
    return () => {
      if (joinedRef.current && roomCode) {
        gameSocket.sendVoiceSignal(roomCode, { type: 'leave' });
      }
      if (unsubRef.current) unsubRef.current();
      joinedRef.current = false;
      cleanupPeer();
    };
  }, [roomCode, cleanupPeer]);

  return {
    joined,
    muted,
    micEnabled,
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
    remoteAudioRef,
    joinVoice,
    leaveVoice,
    toggleMute,
    toggleMicEnabled,
  };
}
