// WebSocket STOMP Client for Real-time Multiplayer Matches
import { Client } from '@stomp/stompjs';
import { getIdentityHeaders, getCurrentGuestPayload } from './api';

function resolveBrokerUrl() {
  const envWsUrl = (import.meta.env.VITE_WS_URL || '').trim();
  if (envWsUrl) {
    return envWsUrl
      .replace(/\/+$/, '')
      .replace(/^https:\/\//i, 'wss://')
      .replace(/^http:\/\//i, 'ws://');
  }

  // Crucial production fallback: derive WebSocket URL from VITE_API_URL if VITE_WS_URL wasn't set
  const envApiUrl = (import.meta.env.VITE_API_URL || '').trim();
  if (envApiUrl && /^https?:\/\//i.test(envApiUrl)) {
    const base = envApiUrl
      .replace(/\/+$/, '')
      .replace(/\/api$/i, '');
    return `${base.replace(/^https:\/\//i, 'wss://').replace(/^http:\/\//i, 'ws://')}/ws`;
  }

  // Dev mode (Vite proxy) or same-origin Nginx deployment
  const loc = window.location;
  const protocol = loc.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${loc.host}/ws`;
}

class GameSocketClient {
  constructor() {
    this.client = null;
    this.subscription = null;
    this.connected = false;
    this.currentRoom = null;
    this.onEventCallback = null;
    this.onStatusChange = null;
  }

  connect(roomCode, onEventCallback, onConnectStatusChange) {
    const normalizedRoom = (roomCode || '').trim().toUpperCase();
    if (!normalizedRoom) return;

    this.onEventCallback = onEventCallback;
    this.onStatusChange = onConnectStatusChange;

    if (this.client && this.connected && this.currentRoom === normalizedRoom) {
      if (this.onStatusChange) this.onStatusChange(true);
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
        this.connected = true;
        if (this.onStatusChange) this.onStatusChange(true);

        // Subscribe to room topic
        this.subscription = this.client.subscribe(`/topic/match/${normalizedRoom}`, (message) => {
          try {
            const event = JSON.parse(message.body);
            if (this.onEventCallback) this.onEventCallback(event);
          } catch (e) {
            console.error('Failed to parse STOMP message:', e);
          }
        });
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

  sendMove(roomCode, number, clientDeliveryIndex = 1) {
    const normalizedRoom = (roomCode || '').trim().toUpperCase();
    if (!this.client || !this.connected) {
      console.warn('Cannot send move: WebSocket is not connected');
      return false;
    }

    const guest = getCurrentGuestPayload();
    this.client.publish({
      destination: `/app/match/${normalizedRoom}/move`,
      body: JSON.stringify({
        number,
        clientDeliveryIndex,
        ...(guest.guestToken ? { guestToken: guest.guestToken } : {})
      })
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
    if (this.subscription) {
      try { this.subscription.unsubscribe(); } catch (_) {}
      this.subscription = null;
    }
    if (this.client) {
      try { this.client.deactivate(); } catch (_) {}
      this.client = null;
    }
    this.connected = false;
    this.currentRoom = null;
  }
}

export const gameSocket = new GameSocketClient();
