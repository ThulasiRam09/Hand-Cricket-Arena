// WebSocket STOMP Client for Real-time Multiplayer Matches
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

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

    const token = localStorage.getItem('hca_token');
    const connectHeaders = token ? { Authorization: `Bearer ${token}` } : {};

    // Use relative endpoint so Vite proxy forwards /ws to backend, or direct hostname
    const socketFactory = () => new SockJS('/ws');

    this.client = new Client({
      webSocketFactory: socketFactory,
      connectHeaders,
      debug: (str) => {
        // console.debug('[STOMP]', str);
      },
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
        console.error('STOMP protocol error:', frame.headers['message']);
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
