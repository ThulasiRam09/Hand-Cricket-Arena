import { useEffect, useRef, useState, useCallback } from 'react';
import { api } from '../services/api';
import { gameSocket } from '../services/websocket';

/**
 * Real WebRTC peer-to-peer voice chat hook.
 * Signaling (offer, answer, ICE candidates, mute/join/join-ack/leave) runs over Spring STOMP.
 * Audio flows directly peer-to-peer via RTCPeerConnection (never through REST or STOMP).
 */
export function useVoiceChat(roomCode, myPlayerId, myName, enabled = true, socketConnected = true) {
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
  const remoteStreamRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const audioCtxRef = useRef(null);
  const speakingTimerRef = useRef(null);
  const remoteSpeakingTimerRef = useRef(null);
  const joinRetryTimerRef = useRef(null);
  const unsubRef = useRef(null);
  const joinedRef = useRef(false);
  const myPlayerIdRef = useRef(myPlayerId);
  const pendingIceRef = useRef([]);
  const participantsRef = useRef([]);

  useEffect(() => {
    myPlayerIdRef.current = myPlayerId;
  }, [myPlayerId]);

  useEffect(() => {
    participantsRef.current = participants;
  }, [participants]);

  useEffect(() => {
    if (remoteAudioRef.current) {
      remoteAudioRef.current.volume = volume;
      if (remoteStreamRef.current && remoteAudioRef.current.srcObject !== remoteStreamRef.current) {
        remoteAudioRef.current.srcObject = remoteStreamRef.current;
        remoteAudioRef.current.play().catch(() => {});
      }
    }
  }, [volume, joined]);

  const flushPendingIce = useCallback(async (pc) => {
    if (!pc || !pc.remoteDescription || pendingIceRef.current.length === 0) return;
    const queued = [...pendingIceRef.current];
    pendingIceRef.current = [];
    for (const candidate of queued) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.warn('Queued ICE candidate skipped:', err?.message);
      }
    }
  }, []);

  const cleanupPeer = useCallback(() => {
    if (speakingTimerRef.current) {
      clearInterval(speakingTimerRef.current);
      speakingTimerRef.current = null;
    }
    if (remoteSpeakingTimerRef.current) {
      clearInterval(remoteSpeakingTimerRef.current);
      remoteSpeakingTimerRef.current = null;
    }
    if (joinRetryTimerRef.current) {
      clearTimeout(joinRetryTimerRef.current);
      joinRetryTimerRef.current = null;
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
    remoteStreamRef.current = null;
    pendingIceRef.current = [];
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
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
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
      } else {
        if (remoteSpeakingTimerRef.current) clearInterval(remoteSpeakingTimerRef.current);
        remoteSpeakingTimerRef.current = id;
      }
    } catch (_) {}
  }, []);

  const createPeerConnection = useCallback(async () => {
    if (pcRef.current) {
      try { pcRef.current.close(); } catch (_) {}
      pcRef.current = null;
    }
    let iceServers = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];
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
      if (remoteStream) {
        remoteStreamRef.current = remoteStream;
        if (remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = remoteStream;
          remoteAudioRef.current.volume = volume;
          remoteAudioRef.current.play().catch(() => {});
        }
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
  }, [roomCode, volume, setupSpeakingDetector]);

  const sendOfferToPeer = useCallback(async () => {
    let pc = pcRef.current;
    if (!pc) pc = await createPeerConnection();
    if (pc.signalingState !== 'stable') return;
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    gameSocket.sendVoiceSignal(roomCode, { type: 'offer', sdp: offer });
  }, [createPeerConnection, roomCode]);

  const handleSignal = useCallback(async (signal) => {
    if (!signal || !joinedRef.current) return;
    if (myPlayerIdRef.current && signal.senderPlayerId === myPlayerIdRef.current) return;

    const senderName = signal.senderName || 'Opponent';
    const addRemoteParticipant = () => {
      setParticipants((prev) => {
        const exists = prev.some((p) => p.id === signal.senderPlayerId);
        return exists ? prev : [...prev, { id: signal.senderPlayerId, name: senderName }];
      });
    };

    try {
      if (signal.type === 'join') {
        addRemoteParticipant();
        if (!pcRef.current) await createPeerConnection();
        const myId = myPlayerIdRef.current;
        if (myId && signal.senderPlayerId && Number(myId) > Number(signal.senderPlayerId)) {
          await sendOfferToPeer();
        } else {
          // Let the higher-ID peer create the offer so neither side deadlocks
          gameSocket.sendVoiceSignal(roomCode, { type: 'join-ack' });
        }
      } else if (signal.type === 'join-ack') {
        addRemoteParticipant();
        if (!pcRef.current) await createPeerConnection();
        const myId = myPlayerIdRef.current;
        if (
          myId &&
          signal.senderPlayerId &&
          Number(myId) > Number(signal.senderPlayerId) &&
          pcRef.current?.signalingState === 'stable' &&
          pcRef.current?.connectionState !== 'connected'
        ) {
          await sendOfferToPeer();
        }
      } else if (signal.type === 'offer') {
        addRemoteParticipant();
        if (!pcRef.current || pcRef.current.signalingState !== 'stable') {
          await createPeerConnection();
        }
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(signal.sdp));
        await flushPendingIce(pcRef.current);
        const answer = await pcRef.current.createAnswer();
        await pcRef.current.setLocalDescription(answer);
        gameSocket.sendVoiceSignal(roomCode, { type: 'answer', sdp: answer });
      } else if (signal.type === 'answer') {
        if (pcRef.current && pcRef.current.signalingState === 'have-local-offer') {
          await pcRef.current.setRemoteDescription(new RTCSessionDescription(signal.sdp));
          await flushPendingIce(pcRef.current);
        }
      } else if (signal.type === 'ice-candidate' && signal.candidate) {
        if (!pcRef.current || !pcRef.current.remoteDescription) {
          pendingIceRef.current.push(signal.candidate);
        } else {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(signal.candidate));
        }
      } else if (signal.type === 'mute-state') {
        setRemoteMuted(Boolean(signal.muted));
      } else if (signal.type === 'leave') {
        setParticipants((prev) => prev.filter((p) => p.id !== signal.senderPlayerId));
        setRemoteSpeaking(false);
        setConnectionState('disconnected');
        pendingIceRef.current = [];
        remoteStreamRef.current = null;
        if (pcRef.current) {
          try { pcRef.current.close(); } catch (_) {}
          pcRef.current = null;
        }
      }
    } catch (err) {
      console.warn('WebRTC signaling error:', err?.message);
    }
  }, [createPeerConnection, flushPendingIce, roomCode, sendOfferToPeer]);

  // Re-announce presence whenever STOMP connects/reconnects while in voice
  useEffect(() => {
    if (!joinedRef.current || !socketConnected || !roomCode) return;
    if (unsubRef.current) unsubRef.current();
    unsubRef.current = gameSocket.subscribeVoice(roomCode, handleSignal);
    gameSocket.sendVoiceSignal(roomCode, { type: 'join' });
  }, [socketConnected, roomCode, handleSignal]);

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

      if (joinRetryTimerRef.current) clearTimeout(joinRetryTimerRef.current);
      joinRetryTimerRef.current = setTimeout(() => {
        if (joinedRef.current && participantsRef.current.length < 2) {
          gameSocket.sendVoiceSignal(roomCode, { type: 'join' });
        }
      }, 1500);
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
