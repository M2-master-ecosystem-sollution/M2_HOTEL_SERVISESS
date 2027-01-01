/**
 * M2 Invisible Offline-First Engine
 *
 * Internal background-only persistence, queueing, retry, deduplication,
 * conflict-metadata, and cross-tab sync coordinator.
 *
 * Zero UI exposure: all operations execute silently behind existing
 * application services and preserve authentication, authorization,
 * and strict per-hotel tenant isolation.
 */

import { loadStoredArray, saveStoredValue } from '../utils/safeStorage';
import { realTimeSync } from './realTimeSyncService';

export type OfflineOpType =
  | 'room_upsert'
  | 'service_upsert'
  | 'schedule_upsert'
  | 'record_create'
  | 'workspace_upsert';

export type OfflineOpStatus = 'pending' | 'syncing' | 'parked';

export type OfflineDispatchResult =
  | 'synced'
  | 'retry'
  | 'parked_auth'
  | 'parked_permanent'
  | 'conflict_resolved';

export interface OfflineQueuedOperation<T = Record<string, unknown>> {
  id: string;
  idempotencyKey: string;
  opType: OfflineOpType;
  hotelId: string;
  entityId: string;
  payload: T;
  baseUpdatedAt: number;
  createdAt: number;
  updatedAt: number;
  attempts: number;
  nextRetryAt: number;
  status: OfflineOpStatus;
  lastErrorCode?: string;
  actorRole?: string;
  actorId?: string;
}

export interface OfflineSyncHandlers {
  isOnline: () => boolean;
  canExecute: (op: OfflineQueuedOperation) => boolean;
  execute: (op: OfflineQueuedOperation) => Promise<OfflineDispatchResult>;
  onServerAck?: (op: OfflineQueuedOperation, ackTimestamp: number) => void;
}

interface SnapshotRecord<T = unknown> {
  key: string;
  data: T;
  updatedAt: number;
}

interface DraftRecord<T = unknown> {
  key: string;
  data: T;
  updatedAt: number;
}

interface StoredLock {
  ownerId: string;
  expiresAt: number;
}

const DB_NAME = 'm2_offline_engine_v1';
const DB_VERSION = 1;
const STORE_QUEUE = 'queue';
const STORE_SNAPSHOTS = 'snapshots';
const STORE_DRAFTS = 'drafts';
const STORE_META = 'meta';

const LS_QUEUE_KEY = 'm2_offline_queue_v1';
const LS_DRAFTS_KEY = 'm2_offline_drafts_v1';
const LS_LOCK_KEY = 'm2_offline_sync_lock_v1';
const LS_ACK_KEY = 'm2_offline_ack_registry_v1';

const MAX_QUEUE_ITEMS = 500;
const MAX_ACK_ENTRIES = 250;
const MAX_RETRY_ATTEMPTS = 12;
const BASE_RETRY_MS = 2000;
const MAX_RETRY_MS = 5 * 60 * 1000;
const LOCK_TTL_MS = 15000;
const MAX_SNAPSHOT_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_DRAFT_AGE_MS = 14 * 24 * 60 * 60 * 1000;

const SENSITIVE_KEY_PATTERNS = [
  /password/i,
  /passwd/i,
  /secret/i,
  /token/i,
  /apikey/i,
  /api_key/i,
  /credential/i,
  /authorization/i,
  /^pin$/i,
  /pinhash/i,
  /^bvn$/i,
  /^nin$/i,
  /accountnumber/i,
  /account_number/i,
  /cvv/i,
  /cardnumber/i,
];

function isSensitiveKey(key: string): boolean {
  return SENSITIVE_KEY_PATTERNS.some((pattern) => pattern.test(key));
}

/**
 * Deeply strips sensitive fields before writing any queued operation or draft
 * to local persistence. Prevents credentials, tokens, or banking identifiers
 * from resting in IndexedDB or localStorage queues.
 */
export function sanitizePayload<T>(value: T, depth = 0): T {
  if (depth > 8 || value === null || value === undefined) return value;
  if (typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => sanitizePayload(item, depth + 1)) as unknown as T;
  }
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (isSensitiveKey(k)) continue;
    if (typeof v === 'function' || v === undefined) continue;
    // Drop oversized inline base64 blobs from queued sync payloads (kept in local state/cache only)
    if (typeof v === 'string' && v.startsWith('data:') && v.length > 250000) continue;
    clean[k] = sanitizePayload(v, depth + 1);
  }
  return clean as T;
}

/**
 * Computes exponential backoff with light jitter to avoid thundering herds.
 */
export function computeBackoffDelay(attempts: number): number {
  const safeAttempt = Math.max(0, Math.min(attempts, 10));
  const raw = Math.min(MAX_RETRY_MS, BASE_RETRY_MS * Math.pow(2, safeAttempt));
  const jitter = Math.round(raw * 0.15 * Math.random());
  return raw + jitter;
}

/**
 * Deterministic idempotency fingerprint used to deduplicate creates and
 * coalesce repeated offline updates to the same entity inside a hotel tenant.
 */
export function buildIdempotencyKey(
  opType: OfflineOpType,
  hotelId: string,
  entityId: string
): string {
  const safeHotel = (hotelId || 'default_hotel').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  const safeEntity = (entityId || 'entity').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 96);
  return `${opType}:${safeHotel}:${safeEntity}`;
}

export function classifySyncError(error: unknown): 'retry' | 'auth' | 'permanent' {
  const msg = error instanceof Error ? error.message : String(error ?? '');
  const lower = msg.toLowerCase();
  if (
    lower.includes('permission-denied') ||
    lower.includes('permission_denied') ||
    lower.includes('insufficient permissions') ||
    lower.includes('unauthenticated') ||
    lower.includes('auth/')
  ) {
    return 'auth';
  }
  if (
    lower.includes('invalid-argument') ||
    lower.includes('failed-precondition') ||
    lower.includes('not-found')
  ) {
    return 'permanent';
  }
  return 'retry';
}

class OfflineFirstEngine {
  private dbPromise: Promise<IDBDatabase | null> | null = null;
  private queue: OfflineQueuedOperation[] = [];
  private ackRegistry: string[] = [];
  private hydrated = false;
  private hydratePromise: Promise<void> | null = null;
  private handlers: OfflineSyncHandlers | null = null;
  private flushing = false;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private listenersAttached = false;
  private unsubscribeBus: (() => void) | null = null;
  private readonly ownerId = `tab_${Math.random().toString(36).slice(2, 9)}_${Date.now()}`;

  private openDatabase(): Promise<IDBDatabase | null> {
    if (this.dbPromise) return this.dbPromise;
    if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
      this.dbPromise = Promise.resolve(null);
      return this.dbPromise;
    }

    this.dbPromise = new Promise<IDBDatabase | null>((resolve) => {
      try {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains(STORE_QUEUE)) {
            const store = db.createObjectStore(STORE_QUEUE, { keyPath: 'id' });
            store.createIndex('by_hotel', 'hotelId', { unique: false });
            store.createIndex('by_idempotency', 'idempotencyKey', { unique: false });
          }
          if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) {
            db.createObjectStore(STORE_SNAPSHOTS, { keyPath: 'key' });
          }
          if (!db.objectStoreNames.contains(STORE_DRAFTS)) {
            db.createObjectStore(STORE_DRAFTS, { keyPath: 'key' });
          }
          if (!db.objectStoreNames.contains(STORE_META)) {
            db.createObjectStore(STORE_META, { keyPath: 'key' });
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => resolve(null);
        request.onblocked = () => resolve(null);
      } catch {
        resolve(null);
      }
    });

    return this.dbPromise;
  }

  private async ensureHydrated(): Promise<void> {
    if (this.hydrated) return;
    if (this.hydratePromise) return this.hydratePromise;

    this.hydratePromise = (async () => {
      const db = await this.openDatabase();
      let loadedQueue: OfflineQueuedOperation[] = [];

      if (db) {
        loadedQueue = await new Promise<OfflineQueuedOperation[]>((resolve) => {
          try {
            const tx = db.transaction(STORE_QUEUE, 'readonly');
            const req = tx.objectStore(STORE_QUEUE).getAll();
            req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
            req.onerror = () => resolve([]);
          } catch {
            resolve([]);
          }
        });
      }

      // Merge any fallback localStorage entries (e.g. from private mode / prior run)
      const lsQueue = loadStoredArray<OfflineQueuedOperation>(LS_QUEUE_KEY, []);
      if (loadedQueue.length === 0 && lsQueue.length > 0) {
        loadedQueue = lsQueue;
      } else if (lsQueue.length > 0) {
        const byKey = new Map<string, OfflineQueuedOperation>();
        for (const item of [...loadedQueue, ...lsQueue]) {
          const prev = byKey.get(item.idempotencyKey);
          if (!prev || item.updatedAt >= prev.updatedAt) {
            byKey.set(item.idempotencyKey, item);
          }
        }
        loadedQueue = Array.from(byKey.values());
      }

      // Crash/restart recovery: reset interrupted 'syncing' items back to 'pending'
      let recovered = false;
      this.queue = loadedQueue
        .filter((item) => item && typeof item.id === 'string' && typeof item.idempotencyKey === 'string')
        .map((item) => {
          if (item.status === 'syncing') {
            recovered = true;
            return { ...item, status: 'pending' as const, nextRetryAt: 0 };
          }
          return item;
        })
        .sort((a, b) => a.createdAt - b.createdAt)
        .slice(-MAX_QUEUE_ITEMS);

      this.ackRegistry = loadStoredArray<string>(LS_ACK_KEY, []).slice(-MAX_ACK_ENTRIES);
      this.hydrated = true;

      if (recovered) {
        await this.persistQueue();
      }

      // Prune stale caches silently in the background
      void this.pruneExpiredCaches();
    })();

    return this.hydratePromise;
  }

  private async persistQueue(): Promise<void> {
    const snapshot = this.queue.slice(-MAX_QUEUE_ITEMS);
    saveStoredValue(LS_QUEUE_KEY, snapshot);

    const db = await this.openDatabase();
    if (!db) return;

    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_QUEUE, 'readwrite');
        const store = tx.objectStore(STORE_QUEUE);
        store.clear();
        for (const item of snapshot) {
          store.put(item);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  private persistAckRegistry(): void {
    saveStoredValue(LS_ACK_KEY, this.ackRegistry.slice(-MAX_ACK_ENTRIES));
  }

  private acquireCrossTabLock(): boolean {
    if (typeof window === 'undefined') return true;
    const now = Date.now();
    try {
      const raw = window.localStorage.getItem(LS_LOCK_KEY);
      if (raw) {
        const existing = JSON.parse(raw) as StoredLock;
        if (existing && existing.ownerId !== this.ownerId && existing.expiresAt > now) {
          return false;
        }
      }
      const nextLock: StoredLock = { ownerId: this.ownerId, expiresAt: now + LOCK_TTL_MS };
      window.localStorage.setItem(LS_LOCK_KEY, JSON.stringify(nextLock));
      return true;
    } catch {
      return true;
    }
  }

  private releaseCrossTabLock(): void {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(LS_LOCK_KEY);
      if (!raw) return;
      const existing = JSON.parse(raw) as StoredLock;
      if (existing?.ownerId === this.ownerId) {
        window.localStorage.removeItem(LS_LOCK_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }

  private clearRetryTimer(): void {
    if (this.retryTimer !== null) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }

  private scheduleNextRetry(): void {
    this.clearRetryTimer();
    if (!this.handlers || !this.handlers.isOnline()) return;

    const now = Date.now();
    const candidates = this.queue.filter(
      (item) => item.status === 'pending' && this.handlers!.canExecute(item)
    );
    if (candidates.length === 0) return;

    const soonest = Math.min(...candidates.map((c) => c.nextRetryAt));
    const delay = Math.max(250, soonest - now);

    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      void this.flush();
    }, delay);
  }

  private handleOnline = (): void => {
    void this.flush();
  };

  private handleOffline = (): void => {
    this.clearRetryTimer();
  };

  private handleVisibilityChange = (): void => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      void this.flush();
    }
  };

  private handlePageHide = (): void => {
    this.clearRetryTimer();
    this.releaseCrossTabLock();
    // Ensure latest queue snapshot is synchronously persisted in localStorage
    saveStoredValue(LS_QUEUE_KEY, this.queue.slice(-MAX_QUEUE_ITEMS));
  };

  private attachLifecycleListeners(): void {
    if (this.listenersAttached || typeof window === 'undefined') return;
    this.listenersAttached = true;

    window.addEventListener('online', this.handleOnline);
    window.addEventListener('offline', this.handleOffline);
    window.addEventListener('pagehide', this.handlePageHide);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }

    // Reuse existing BroadcastChannel bus for cross-tab queue coordination
    this.unsubscribeBus = realTimeSync.subscribe((payload) => {
      if (payload.type === 'QUEUE_SYNC_SIGNAL') {
        void this.reloadFromStorage();
      }
    });
  }

  private async reloadFromStorage(): Promise<void> {
    this.hydrated = false;
    this.hydratePromise = null;
    await this.ensureHydrated();
  }

  /**
   * Registers background sync handlers and attaches network/lifecycle listeners.
   * Safe to call multiple times (updates handlers cleanly).
   */
  public configure(handlers: OfflineSyncHandlers): void {
    this.handlers = handlers;
    this.attachLifecycleListeners();
    void this.ensureHydrated().then(() => {
      if (this.handlers?.isOnline()) {
        void this.flush();
      }
    });
  }

  /**
   * Detaches event listeners and stops any pending backoff timer.
   */
  public teardown(): void {
    this.clearRetryTimer();
    this.releaseCrossTabLock();
    if (typeof window !== 'undefined' && this.listenersAttached) {
      window.removeEventListener('online', this.handleOnline);
      window.removeEventListener('offline', this.handleOffline);
      window.removeEventListener('pagehide', this.handlePageHide);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', this.handleVisibilityChange);
      }
    }
    if (this.unsubscribeBus) {
      this.unsubscribeBus();
      this.unsubscribeBus = null;
    }
    this.listenersAttached = false;
  }

  /**
   * Enqueues a sanitized, idempotent mutation locally and triggers silent
   * background synchronization immediately when connectivity and session allow.
   */
  public async enqueue<T extends Record<string, unknown>>(params: {
    opType: OfflineOpType;
    hotelId: string;
    entityId: string;
    payload: T;
    baseUpdatedAt?: number;
    actorRole?: string;
    actorId?: string;
  }): Promise<OfflineQueuedOperation<T>> {
    await this.ensureHydrated();

    const now = Date.now();
    const idempotencyKey = buildIdempotencyKey(params.opType, params.hotelId, params.entityId);
    const cleanPayload = sanitizePayload(params.payload);

    // Prevent duplicate create submissions that already received server confirmation
    if (
      params.opType === 'record_create' &&
      this.ackRegistry.includes(idempotencyKey)
    ) {
      return {
        id: `ack_${params.entityId}`,
        idempotencyKey,
        opType: params.opType,
        hotelId: params.hotelId,
        entityId: params.entityId,
        payload: cleanPayload,
        baseUpdatedAt: params.baseUpdatedAt ?? now,
        createdAt: now,
        updatedAt: now,
        attempts: 0,
        nextRetryAt: 0,
        status: 'pending',
      };
    }

    const existingIdx = this.queue.findIndex((q) => q.idempotencyKey === idempotencyKey);
    let record: OfflineQueuedOperation<T>;

    if (existingIdx >= 0) {
      const existing = this.queue[existingIdx];
      // Coalesce repeated updates for the same entity (preserve original baseUpdatedAt for conflict detection)
      const mergedPayload =
        params.opType === 'record_create'
          ? (existing.payload as T)
          : ({ ...(existing.payload as Record<string, unknown>), ...cleanPayload } as T);

      record = {
        ...existing,
        payload: mergedPayload,
        updatedAt: now,
        nextRetryAt: 0,
        status: 'pending',
        actorRole: params.actorRole ?? existing.actorRole,
        actorId: params.actorId ?? existing.actorId,
      };
      this.queue[existingIdx] = record as OfflineQueuedOperation;
    } else {
      record = {
        id: `oq_${now}_${Math.random().toString(36).slice(2, 8)}`,
        idempotencyKey,
        opType: params.opType,
        hotelId: params.hotelId,
        entityId: params.entityId,
        payload: cleanPayload,
        baseUpdatedAt: params.baseUpdatedAt ?? now,
        createdAt: now,
        updatedAt: now,
        attempts: 0,
        nextRetryAt: 0,
        status: 'pending',
        actorRole: params.actorRole,
        actorId: params.actorId,
      };
      this.queue.push(record as OfflineQueuedOperation);
      if (this.queue.length > MAX_QUEUE_ITEMS) {
        this.queue = this.queue.slice(-MAX_QUEUE_ITEMS);
      }
    }

    await this.persistQueue();
    realTimeSync.broadcast('QUEUE_SYNC_SIGNAL', { hotelId: params.hotelId, count: this.queue.length });

    // Attempt immediate silent flush when online and session allows
    if (this.handlers?.isOnline() && this.handlers.canExecute(record as OfflineQueuedOperation)) {
      void this.flush();
    }

    return record;
  }

  /**
   * Unparks any operations held for session/auth once authentication becomes ready.
   */
  public async resumeAuthParkedOperations(): Promise<void> {
    await this.ensureHydrated();
    let changed = false;
    this.queue = this.queue.map((item) => {
      if (item.status === 'parked' && item.lastErrorCode === 'auth') {
        changed = true;
        return { ...item, status: 'pending' as const, nextRetryAt: 0 };
      }
      return item;
    });
    if (changed) {
      await this.persistQueue();
    }
    if (this.handlers?.isOnline()) {
      void this.flush();
    }
  }

  /**
   * Removes all queued operations belonging to a deleted hotel tenant.
   */
  public async clearTenantQueue(hotelId: string): Promise<void> {
    await this.ensureHydrated();
    const safeHotel = (hotelId || '').trim().toLowerCase();
    const before = this.queue.length;
    this.queue = this.queue.filter((q) => q.hotelId.trim().toLowerCase() !== safeHotel);
    if (this.queue.length !== before) {
      await this.persistQueue();
      realTimeSync.broadcast('QUEUE_SYNC_SIGNAL', { hotelId, count: this.queue.length });
    }
  }

  /**
   * Processes eligible pending operations in FIFO order while holding a
   * cross-tab lease lock. Only removes an item after explicit server acknowledgement.
   */
  public async flush(): Promise<{ synced: number; remaining: number }> {
    await this.ensureHydrated();
    if (this.flushing || !this.handlers || !this.handlers.isOnline()) {
      return { synced: 0, remaining: this.queue.length };
    }
    if (this.queue.length === 0) {
      return { synced: 0, remaining: 0 };
    }
    if (!this.acquireCrossTabLock()) {
      return { synced: 0, remaining: this.queue.length };
    }

    this.flushing = true;
    this.clearRetryTimer();
    let syncedCount = 0;

    try {
      const now = Date.now();
      const eligible = this.queue.filter(
        (item) =>
          item.status === 'pending' &&
          item.nextRetryAt <= now &&
          this.handlers!.canExecute(item)
      );

      for (const op of eligible) {
        if (!this.handlers.isOnline()) break;

        // Mark in-flight so crashes/reloads recover cleanly
        const currentIdx = this.queue.findIndex((q) => q.id === op.id);
        if (currentIdx === -1) continue;
        this.queue[currentIdx] = { ...this.queue[currentIdx], status: 'syncing' };
        await this.persistQueue();

        let result: OfflineDispatchResult;
        try {
          result = await this.handlers.execute(this.queue[currentIdx]);
        } catch (error) {
          const kind = classifySyncError(error);
          result =
            kind === 'auth'
              ? 'parked_auth'
              : kind === 'permanent'
              ? 'parked_permanent'
              : 'retry';
        }

        const latestIdx = this.queue.findIndex((q) => q.id === op.id);
        if (latestIdx === -1) continue;
        const latest = this.queue[latestIdx];

        if (result === 'synced' || result === 'conflict_resolved') {
          const ackTs = Date.now();
          if (latest.opType === 'record_create') {
            if (!this.ackRegistry.includes(latest.idempotencyKey)) {
              this.ackRegistry.push(latest.idempotencyKey);
              this.ackRegistry = this.ackRegistry.slice(-MAX_ACK_ENTRIES);
              this.persistAckRegistry();
            }
          }
          // Only drop if no newer update coalesced into this item while in-flight
          if (latest.updatedAt === op.updatedAt) {
            this.queue.splice(latestIdx, 1);
          } else {
            this.queue[latestIdx] = { ...latest, status: 'pending', attempts: 0, nextRetryAt: 0 };
          }
          syncedCount += 1;
          this.handlers.onServerAck?.(latest, ackTs);
        } else if (result === 'parked_auth') {
          this.queue[latestIdx] = {
            ...latest,
            status: 'parked',
            lastErrorCode: 'auth',
          };
        } else if (result === 'parked_permanent') {
          this.queue[latestIdx] = {
            ...latest,
            status: 'parked',
            lastErrorCode: 'permanent',
          };
        } else {
          const nextAttempts = latest.attempts + 1;
          if (nextAttempts >= MAX_RETRY_ATTEMPTS) {
            this.queue[latestIdx] = {
              ...latest,
              status: 'parked',
              attempts: nextAttempts,
              lastErrorCode: 'max_retries',
            };
          } else {
            this.queue[latestIdx] = {
              ...latest,
              status: 'pending',
              attempts: nextAttempts,
              nextRetryAt: Date.now() + computeBackoffDelay(nextAttempts),
              lastErrorCode: 'transient',
            };
          }
        }

        await this.persistQueue();
      }

      if (syncedCount > 0) {
        realTimeSync.broadcast('QUEUE_SYNC_SIGNAL', { count: this.queue.length });
      }
    } finally {
      this.flushing = false;
      this.releaseCrossTabLock();
      this.scheduleNextRetry();
    }

    return { synced: syncedCount, remaining: this.queue.length };
  }

  /**
   * Silent background snapshot persistence in IndexedDB (with no main-thread blocking).
   */
  public async saveSnapshot<T>(key: string, data: T): Promise<void> {
    const db = await this.openDatabase();
    if (!db) return;
    const record: SnapshotRecord<T> = { key, data, updatedAt: Date.now() };
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_SNAPSHOTS, 'readwrite');
        tx.objectStore(STORE_SNAPSHOTS).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  public async loadSnapshot<T>(key: string): Promise<T | null> {
    const db = await this.openDatabase();
    if (!db) return null;
    return new Promise<T | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_SNAPSHOTS, 'readonly');
        const req = tx.objectStore(STORE_SNAPSHOTS).get(key);
        req.onsuccess = () => {
          const rec = req.result as SnapshotRecord<T> | undefined;
          resolve(rec ? rec.data : null);
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  /**
   * Silent draft preservation for forms (sanitized automatically).
   */
  public async saveDraft<T>(key: string, data: T): Promise<void> {
    const clean = sanitizePayload(data);
    const db = await this.openDatabase();
    const record: DraftRecord<T> = { key, data: clean, updatedAt: Date.now() };
    if (db) {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(STORE_DRAFTS, 'readwrite');
          tx.objectStore(STORE_DRAFTS).put(record);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
    }
    try {
      const existing = loadStoredArray<DraftRecord>(LS_DRAFTS_KEY, []);
      const filtered = existing.filter((d) => d.key !== key);
      filtered.push(record);
      saveStoredValue(LS_DRAFTS_KEY, filtered.slice(-50));
    } catch {
      // Ignore fallback quota issues
    }
  }

  public async loadDraft<T>(key: string): Promise<T | null> {
    const db = await this.openDatabase();
    if (db) {
      const fromIdb = await new Promise<T | null>((resolve) => {
        try {
          const tx = db.transaction(STORE_DRAFTS, 'readonly');
          const req = tx.objectStore(STORE_DRAFTS).get(key);
          req.onsuccess = () => {
            const rec = req.result as DraftRecord<T> | undefined;
            resolve(rec ? rec.data : null);
          };
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
      if (fromIdb !== null) return fromIdb;
    }
    const fallback = loadStoredArray<DraftRecord<T>>(LS_DRAFTS_KEY, []);
    return fallback.find((d) => d.key === key)?.data ?? null;
  }

  public async clearDraft(key: string): Promise<void> {
    const db = await this.openDatabase();
    if (db) {
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(STORE_DRAFTS, 'readwrite');
          tx.objectStore(STORE_DRAFTS).delete(key);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });
    }
    const fallback = loadStoredArray<DraftRecord>(LS_DRAFTS_KEY, []);
    saveStoredValue(
      LS_DRAFTS_KEY,
      fallback.filter((d) => d.key !== key)
    );
  }

  /**
   * Automatically removes expired snapshots and drafts to keep device storage lean.
   */
  public async pruneExpiredCaches(): Promise<void> {
    const now = Date.now();
    const db = await this.openDatabase();
    if (!db) return;

    const pruneStore = (storeName: string, maxAgeMs: number) =>
      new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(storeName, 'readwrite');
          const store = tx.objectStore(storeName);
          const req = store.openCursor();
          req.onsuccess = () => {
            const cursor = req.result;
            if (!cursor) return;
            const value = cursor.value as { updatedAt?: number };
            if (typeof value?.updatedAt === 'number' && now - value.updatedAt > maxAgeMs) {
              cursor.delete();
            }
            cursor.continue();
          };
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch {
          resolve();
        }
      });

    await Promise.all([
      pruneStore(STORE_SNAPSHOTS, MAX_SNAPSHOT_AGE_MS),
      pruneStore(STORE_DRAFTS, MAX_DRAFT_AGE_MS),
    ]);
  }

  /**
   * Non-PII counts for automated verification only (never rendered in UI).
   */
  public async getInternalDiagnostics(): Promise<{
    hydrated: boolean;
    pendingCount: number;
    syncingCount: number;
    parkedCount: number;
    ackCount: number;
  }> {
    await this.ensureHydrated();
    return {
      hydrated: this.hydrated,
      pendingCount: this.queue.filter((q) => q.status === 'pending').length,
      syncingCount: this.queue.filter((q) => q.status === 'syncing').length,
      parkedCount: this.queue.filter((q) => q.status === 'parked').length,
      ackCount: this.ackRegistry.length,
    };
  }
}

export const offlineEngine = new OfflineFirstEngine();
