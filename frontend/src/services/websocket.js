// Shared WebSocket STOMP Client for Match Gameplay, Chat, WebRTC Signaling, and Notifications
import { Client } from '@stomp/stompjs';
import { getIdentityHeaders, getCurrentGuestPayload } from './api';

function resolveBrokerUrl() {
  const envWsUrl = (import.meta.env.VITE_WS_URL || '').trim();
  if (envWsUrl) {
    return envWsUrl.replace(/\/+$/, '').replace(/^https:\/\//i, 'wss://').replace(/^http:\/\//i, 'ws://');
  }
  const envApiUrl = (import.meta.env.VITE_API_URL || '').trim();
  if (envApiUrl && /^https?:\/\//i.test(envApiUrl)) {
    const base = envApiUrl.replace(/\/+$/, '').replace(/\/api$/i, '');
    return `${base.replace(/^https:\/\//i, 'wss://').replace(/^http:\/\//i, 'ws://')}/ws`;
  }
  const loc = window.location;
  const protocol = loc.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${loc.host}/ws`;
}

class GameSocketClient {
  constructor() {
    this.client = null;
    this.subscriptions = new Map();
    this.connected = false;
    this.currentRoom = null;
    this.onEventCallback = null;
    this.onStatusChange = null;
    this.chatCallback = null;
    this.voiceCallback = null;
  }

  connect(roomCode, onEventCallback, onConnectStatusChange) {
    const normalizedRoom = (roomCode || '').trim().toUpperCase();
    if (!normalizedRoom) return;

    this.onEventCallback = onEventCallback;
    this.onStatusChange = onConnectStatusChange;

    if (this.client && this.connected && this.currentRoom === normalizedRoom) {
      if (this.onStatusChange) this.onStatusChange(true);
      this._ensureRoomSub(normalizedRoom);
      return;
    }

    this.disconnect();
    this.currentRoom = normalizedRoom;
    this.onEventCallback = onEventCallback;
    this.onStatusChange = onConnectStatusChange;

    const connectHeaders = getIdentityHeaders();
    const brokerURL = resolveBrokerUrl();

    this.client = new Client({
      brokerURL,
      connectHeaders,
      debug: () => {},
      reconnectDelay: 2500,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: () => {
        const isReconnect = this._hasConnectedOnce === true;
        this._hasConnectedOnce = true;
        this.connected = true;
        this.subscriptions.clear();
        if (this.onStatusChange) this.onStatusChange(true, isReconnect);
        this._ensureRoomSub(normalizedRoom);
        if (this.chatCallback) this._ensureChatSub(normalizedRoom);
        if (this.voiceCallback) this._ensureVoiceSub(normalizedRoom);
      },
      onDisconnect: () => {
        this.connected = false;
        if (this.onStatusChange) this.onStatusChange(false);
      },
      onWebSocketClose: () => {
        this.connected = false;
        if (this.onStatusChange) this.onStatusChange(false);
      },
      onStompError: (frame) => {
        console.warn('STOMP protocol error:', frame?.headers?.['message']);
      },
      onWebSocketError: () => {
        this.connected = false;
        if (this.onStatusChange) this.onStatusChange(false);
      }
    });

    this.client.activate();
  }

  _ensureRoomSub(roomCode) {
    if (!this.client || !this.connected || this.subscriptions.has('match')) return;
    const sub = this.client.subscribe(`/topic/match/${roomCode}`, (message) => {
      try {
        const event = JSON.parse(message.body);
        if (this.onEventCallback) this.onEventCallback(event);
      } catch (e) {
        console.error('Failed to parse match STOMP message:', e);
      }
    });
    this.subscriptions.set('match', sub);
  }

  _ensureChatSub(roomCode) {
    if (!this.client || !this.connected || this.subscriptions.has('chat')) return;
    const sub = this.client.subscribe(`/topic/chat/${roomCode}`, (message) => {
      try {
        const msg = JSON.parse(message.body);
        if (this.chatCallback) this.chatCallback(msg);
      } catch (e) {
        console.error('Failed to parse chat message:', e);
      }
    });
    this.subscriptions.set('chat', sub);
  }

  _ensureVoiceSub(roomCode) {
    if (!this.client || !this.connected || this.subscriptions.has('voice')) return;
    const sub = this.client.subscribe(`/topic/voice/${roomCode}`, (message) => {
      try {
        const sig = JSON.parse(message.body);
        if (this.voiceCallback) this.voiceCallback(sig);
      } catch (e) {
        console.error('Failed to parse voice signal:', e);
      }
    });
    this.subscriptions.set('voice', sub);
  }

  subscribeChat(roomCode, callback) {
    this.chatCallback = callback;
    const normalized = (roomCode || this.currentRoom || '').trim().toUpperCase();
    if (this.connected && normalized) {
      this._ensureChatSub(normalized);
    }
    return () => {
      this.chatCallback = null;
      const sub = this.subscriptions.get('chat');
      if (sub) { try { sub.unsubscribe(); } catch (_) {} this.subscriptions.delete('chat'); }
    };
  }

  subscribeVoice(roomCode, callback) {
    this.voiceCallback = callback;
    const normalized = (roomCode || this.currentRoom || '').trim().toUpperCase();
    if (this.connected && normalized) {
      this._ensureVoiceSub(normalized);
    }
    return () => {
      this.voiceCallback = null;
      const sub = this.subscriptions.get('voice');
      if (sub) { try { sub.unsubscribe(); } catch (_) {} this.subscriptions.delete('voice'); }
    };
  }

  sendChatMessage(roomCode, content) {
    const normalized = (roomCode || '').trim().toUpperCase();
    if (!this.client || !this.connected) return false;
    const guest = getCurrentGuestPayload();
    this.client.publish({
      destination: `/app/chat/${normalized}`,
      body: JSON.stringify({ content, ...(guest.guestToken ? { guestToken: guest.guestToken } : {}) })
    });
    return true;
  }

  sendVoiceSignal(roomCode, signal) {
    const normalized = (roomCode || '').trim().toUpperCase();
    if (!this.client || !this.connected) return false;
    const guest = getCurrentGuestPayload();
    this.client.publish({
      destination: `/app/voice/${normalized}/signal`,
      body: JSON.stringify({ ...signal, ...(guest.guestToken ? { guestToken: guest.guestToken } : {}) })
    });
    return true;
  }

  sendMove(roomCode, number, clientDeliveryIndex = 1) {
    const normalizedRoom = (roomCode || '').trim().toUpperCase();
    if (!this.client || !this.connected) return false;
    const guest = getCurrentGuestPayload();
    this.client.publish({
      destination: `/app/match/${normalizedRoom}/move`,
      body: JSON.stringify({ number, clientDeliveryIndex, ...(guest.guestToken ? { guestToken: guest.guestToken } : {}) })
    });
    return true;
  }

  startMatch(roomCode, hostBatsFirst = true) {
    const normalizedRoom = (roomCode || '').trim().toUpperCase();
    if (!this.client || !this.connected) return false;
    this.client.publish({
      destination: `/app/match/${normalizedRoom}/start`,
      body: JSON.stringify({ hostBatsFirst })
    });
    return true;
  }

  sendEmoji(roomCode, emoji, sender = 'Player') {
    const normalizedRoom = (roomCode || '').trim().toUpperCase();
    if (!this.client || !this.connected) return false;
    this.client.publish({
      destination: `/app/match/${normalizedRoom}/emoji`,
      body: JSON.stringify({ emoji, sender })
    });
    return true;
  }

  disconnect() {
    this.subscriptions.forEach((sub) => {
      try { sub.unsubscribe(); } catch (_) {}
    });
    this.subscriptions.clear();
    if (this.client) {
      try { this.client.deactivate(); } catch (_) {}
      this.client = null;
    }
    this.connected = false;
    this.currentRoom = null;
    this.chatCallback = null;
    this.voiceCallback = null;
  }
}

export const gameSocket = new GameSocketClient();
