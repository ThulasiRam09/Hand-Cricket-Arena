// WebSocket STOMP Client for Real-time Multiplayer Matches
import { Client } from '@stomp/stompjs';

class GameSocketClient {
  constructor() {
    this.client = null;
    this.subscription = null;
    this.connected = false;
    this.currentRoom = null;
  }

  connect(roomCode, onEventCallback, onConnectStatusChange) {
    if (this.client && this.connected && this.currentRoom === roomCode) {
      return;
    }

    this.disconnect();
    this.currentRoom = roomCode;

    const token = typeof window !== 'undefined' ? localStorage.getItem('hca_token') : null;
    const connectHeaders = token ? { Authorization: `Bearer ${token}` } : {};

    // Support VITE_WS_URL for production deployment (e.g., wss://handcricket-arena-backend.onrender.com/ws)
    let brokerURL;
    const envWsUrl = import.meta.env.VITE_WS_URL;
    if (envWsUrl) {
      // Convert https:// to wss:// and http:// to ws://
      brokerURL = envWsUrl.replace(/^https:\/\//, 'wss://').replace(/^http:\/\//, 'ws://');
    } else {
      // Dev mode: connect to same host
      const loc = window.location;
      const protocol = loc.protocol === 'https:' ? 'wss:' : 'ws:';
      brokerURL = `${protocol}//${loc.host}/ws`;
    }

    this.client = new Client({
      brokerURL,
      connectHeaders,
      debug: () => {},
      reconnectDelay: 3000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      onConnect: () => {
        this.connected = true;
        if (onConnectStatusChange) onConnectStatusChange(true);

        // Subscribe to room topic
        this.subscription = this.client.subscribe(`/topic/match/${roomCode}`, (message) => {
          try {
            const event = JSON.parse(message.body);
            if (onEventCallback) onEventCallback(event);
          } catch (e) {
            console.error('Failed to parse STOMP message:', e);
          }
        });
      },
      onDisconnect: () => {
        this.connected = false;
        if (onConnectStatusChange) onConnectStatusChange(false);
      },
      onStompError: (frame) => {
        console.warn('STOMP protocol error:', frame?.headers?.['message']);
      }
    });

    this.client.activate();
  }

  sendMove(roomCode, number, clientDeliveryIndex = 1) {
    if (!this.client || !this.connected) {
      console.warn('Cannot send move: WebSocket is not connected');
      return false;
    }

    this.client.publish({
      destination: `/app/match/${roomCode}/move`,
      body: JSON.stringify({ number, clientDeliveryIndex })
    });
    return true;
  }

  startMatch(roomCode) {
    if (!this.client || !this.connected) return;
    this.client.publish({
      destination: `/app/match/${roomCode}/start`,
      body: JSON.stringify({})
    });
  }

  sendEmoji(roomCode, emoji, sender = 'Player') {
    if (!this.client || !this.connected) return false;
    this.client.publish({
      destination: `/app/match/${roomCode}/emoji`,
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
