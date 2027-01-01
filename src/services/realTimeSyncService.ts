/**
 * Real-Time Message Synchronization Bus
 * Provides instant multi-terminal, cross-tab, and cross-channel event synchronization
 * using BroadcastChannel with localStorage storage-event fallback.
 */

import { ChatMessage, TypingStatusInfo, UserRole } from '../types';

export type RealTimeEventType =
  | 'MSG_SEND'
  | 'MSG_STATUS_UPDATE'
  | 'MSG_DELETE'
  | 'MSG_REACTION'
  | 'TYPING_START'
  | 'TYPING_STOP'
  | 'CALL_EVENT'
  | 'PRESENCE_SYNC'
  | 'QUEUE_SYNC_SIGNAL';

export interface RealTimePayload {
  type: RealTimeEventType;
  senderTerminalId: string;
  timestamp: number;
  data: any;
}

export type RealTimeListener = (payload: RealTimePayload) => void;

class RealTimeSyncService {
  private channel: BroadcastChannel | null = null;
  private listeners: Set<RealTimeListener> = new Set();
  private terminalId: string;
  private isSupported: boolean = false;

  constructor() {
    this.terminalId = `term_${Math.random().toString(36).substring(2, 9)}_${Date.now()}`;

    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        this.channel = new BroadcastChannel('m2_hotel_realtime_msg_bus');
        this.channel.onmessage = (event: MessageEvent<RealTimePayload>) => {
          if (event.data && event.data.senderTerminalId !== this.terminalId) {
            this.notifyListeners(event.data);
          }
        };
        this.isSupported = true;
      } catch (e) {
        console.warn('BroadcastChannel not available, using storage fallback', e);
      }
    }

    // Storage fallback for cross-tab sync
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (event) => {
        if (event.key === 'm2_realtime_bus_event' && event.newValue) {
          try {
            const payload: RealTimePayload = JSON.parse(event.newValue);
            if (payload.senderTerminalId !== this.terminalId) {
              this.notifyListeners(payload);
            }
          } catch (err) {
            // Ignore parse errors
          }
        }
      });
    }
  }

  public getTerminalId(): string {
    return this.terminalId;
  }

  public isChannelActive(): boolean {
    return true;
  }

  /**
   * Subscribe to real-time events across terminals
   */
  public subscribe(listener: RealTimeListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(payload: RealTimePayload) {
    this.listeners.forEach((listener) => {
      try {
        listener(payload);
      } catch (err) {
        console.error('Error in real-time listener:', err);
      }
    });
  }

  /**
   * Broadcast an event to all connected terminals/tabs
   */
  public broadcast(type: RealTimeEventType, data: any) {
    const payload: RealTimePayload = {
      type,
      senderTerminalId: this.terminalId,
      timestamp: Date.now(),
      data
    };

    // 1. Send via BroadcastChannel
    if (this.channel) {
      try {
        this.channel.postMessage(payload);
      } catch (e) {
        // Fallback below
      }
    }

    // 2. Send via LocalStorage event for cross-tab reliability
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('m2_realtime_bus_event', JSON.stringify(payload));
      } catch (e) {
        // LocalStorage quota or privacy fallback
      }
    }
  }

  /**
   * Broadcast a new message
   */
  public broadcastMessage(message: ChatMessage) {
    this.broadcast('MSG_SEND', message);
  }

  /**
   * Broadcast message status update (sent -> delivered -> read)
   */
  public broadcastStatusUpdate(messageId: string, status: 'sent' | 'delivered' | 'read', read: boolean = true) {
    this.broadcast('MSG_STATUS_UPDATE', { messageId, status, read });
  }

  /**
   * Broadcast message deletion
   */
  public broadcastDeleteMessage(messageId: string, forEveryone: boolean) {
    this.broadcast('MSG_DELETE', { messageId, forEveryone });
  }

  /**
   * Broadcast message reaction
   */
  public broadcastReaction(messageId: string, emoji: string, userName: string) {
    this.broadcast('MSG_REACTION', { messageId, emoji, userName });
  }

  /**
   * Broadcast live typing start
   */
  public broadcastTypingStart(info: {
    channelKey: string;
    senderName: string;
    senderRole: UserRole | string;
    avatar?: string;
    channel?: string;
    branch?: string;
  }) {
    this.broadcast('TYPING_START', info);
  }

  /**
   * Broadcast live typing stop
   */
  public broadcastTypingStop(channelKey: string) {
    this.broadcast('TYPING_STOP', { channelKey });
  }

  /**
   * Broadcast call action
   */
  public broadcastCallEvent(eventData: {
    type: 'incoming' | 'accepted' | 'declined' | 'ended';
    callId: string;
    callerName: string;
    callerRole: string;
    targetRole: string;
    isVideo: boolean;
    branch?: string;
  }) {
    this.broadcast('CALL_EVENT', eventData);
  }
}

export const realTimeSync = new RealTimeSyncService();
