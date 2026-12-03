import { io, Socket } from 'socket.io-client';
import { SOCKET_SERVER_URL } from './config';

export type SocketStatus = 'CONNECTING' | 'CONNECTED' | 'DISCONNECTED';

class SocketService {
  public socket: Socket | null = null;
  private isConnected = false;
  private status: SocketStatus = 'CONNECTING';
  private statusListeners: ((status: SocketStatus) => void)[] = [];

  connect(): Socket {
    if (!this.socket) {
      console.log('[Socket] Connecting to real-time engine at:', SOCKET_SERVER_URL);
      this.setStatus('CONNECTING');
      this.socket = io(SOCKET_SERVER_URL, {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        timeout: 10000
      });

      this.socket.on('connect', () => {
        this.isConnected = true;
        this.setStatus('CONNECTED');
        console.log('[Socket] Connected successfully with ID:', this.socket?.id);
      });

      this.socket.on('disconnect', (reason) => {
        this.isConnected = false;
        this.setStatus('DISCONNECTED');
        console.log('[Socket] Disconnected:', reason);
      });

      this.socket.on('connect_error', (error) => {
        this.isConnected = false;
        this.setStatus('DISCONNECTED');
        console.warn('[Socket] Connection attempt warning:', error.message);
      });
    }

    return this.socket;
  }

  private setStatus(next: SocketStatus) {
    this.status = next;
    this.statusListeners.forEach(cb => cb(next));
  }

  getStatus(): SocketStatus {
    return this.socket?.connected ? 'CONNECTED' : this.status;
  }

  isSocketConnected(): boolean {
    return Boolean(this.socket?.connected || this.isConnected);
  }

  subscribeStatus(listener: (status: SocketStatus) => void): () => void {
    this.statusListeners.push(listener);
    listener(this.getStatus());
    return () => {
      this.statusListeners = this.statusListeners.filter(l => l !== listener);
    };
  }

  getSocket(): Socket {
    if (!this.socket) {
      return this.connect();
    }
    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }
}

export const socketService = new SocketService();
export const socket = socketService.getSocket();
