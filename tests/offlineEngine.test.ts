import assert from 'node:assert/strict';

// Minimal in-memory localStorage mock for Node test environment (no IndexedDB)
const store = new Map<string, string>();
const mockLocalStorage = {
  getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
  setItem: (k: string, v: string) => { store.set(k, v); },
  removeItem: (k: string) => { store.delete(k); },
  clear: () => { store.clear(); },
};

(globalThis as unknown as { window: unknown }).window = {
  localStorage: mockLocalStorage,
  addEventListener: () => {},
  removeEventListener: () => {},
};
Object.defineProperty(globalThis, 'navigator', {
  value: { onLine: false },
  configurable: true,
});

async function run() {
  const {
    offlineEngine,
    sanitizePayload,
    buildIdempotencyKey,
    computeBackoffDelay,
    classifySyncError,
  } = await import('../src/services/offlineEngine');

  // 1. Sensitive data stripping
  const dirty = {
    title: 'Deluxe Room',
    price: 55000,
    password: 'secret-password',
    apiKey: 'AIzaTestKey',
    sessionToken: 'tok_123',
    bvn: '12345678901',
    nin: '98765432109',
    accountNumber: '0123456789',
    nested: { authorization: 'Bearer xyz', ok: true },
    bigBlob: `data:image/jpeg;base64,${'A'.repeat(260000)}`,
  };
  const cleaned = sanitizePayload(dirty) as Record<string, unknown>;
  assert.equal(cleaned.title, 'Deluxe Room');
  assert.equal(cleaned.price, 55000);
  assert.equal('password' in cleaned, false);
  assert.equal('apiKey' in cleaned, false);
  assert.equal('sessionToken' in cleaned, false);
  assert.equal('bvn' in cleaned, false);
  assert.equal('nin' in cleaned, false);
  assert.equal('accountNumber' in cleaned, false);
  assert.equal('bigBlob' in cleaned, false);
  assert.deepEqual(cleaned.nested, { ok: true });

  // 2. Deterministic idempotency key & tenant isolation
  const k1 = buildIdempotencyKey('room_upsert', 'hotel_alpha', 'room_101');
  const k2 = buildIdempotencyKey('room_upsert', 'hotel_beta', 'room_101');
  assert.notEqual(k1, k2);
  assert.equal(k1, 'room_upsert:hotel_alpha:room_101');

  // 3. Backoff bounds
  const b0 = computeBackoffDelay(0);
  const b5 = computeBackoffDelay(5);
  const b20 = computeBackoffDelay(20);
  assert.ok(b0 >= 2000 && b0 < 3000);
  assert.ok(b5 > b0);
  assert.ok(b20 <= 5 * 60 * 1000 * 1.16);

  // 4. Error classification
  assert.equal(classifySyncError(new Error('FirebaseError: permission-denied')), 'auth');
  assert.equal(classifySyncError(new Error('invalid-argument')), 'permanent');
  assert.equal(classifySyncError(new Error('unavailable: client is offline')), 'retry');

  // 5. Offline enqueue, update coalescing, and tenant isolation
  await offlineEngine.enqueue({
    opType: 'room_upsert',
    hotelId: 'hotel_alpha',
    entityId: 'room_101',
    payload: { branchName: 'Hotel Alpha', room: { id: 'room_101', pricePerNight: 40000 } },
  });
  await offlineEngine.enqueue({
    opType: 'room_upsert',
    hotelId: 'hotel_alpha',
    entityId: 'room_101',
    payload: { branchName: 'Hotel Alpha', room: { id: 'room_101', pricePerNight: 45000 } },
  });
  await offlineEngine.enqueue({
    opType: 'record_create',
    hotelId: 'hotel_alpha',
    entityId: 'ORD-1001',
    payload: { branchName: 'Hotel Alpha', recordId: 'ORD-1001', title: 'Dinner' },
  });
  await offlineEngine.enqueue({
    opType: 'room_upsert',
    hotelId: 'hotel_beta',
    entityId: 'room_202',
    payload: { branchName: 'Hotel Beta', room: { id: 'room_202', pricePerNight: 60000 } },
  });

  const diagOffline = await offlineEngine.getInternalDiagnostics();
  assert.equal(diagOffline.pendingCount, 3, 'Repeated room_101 update must coalesce into 1 item');

  // 6. Permission gating & automatic reconnect flush without duplicates
  const executedIds: string[] = [];
  let online = false;
  offlineEngine.configure({
    isOnline: () => online,
    canExecute: (op) => op.hotelId === 'hotel_alpha',
    execute: async (op) => {
      executedIds.push(`${op.hotelId}:${op.entityId}`);
      return 'synced';
    },
  });

  // Still offline: nothing executes
  const offFlush = await offlineEngine.flush();
  assert.equal(offFlush.synced, 0);
  assert.equal(executedIds.length, 0);

  // Reconnect: only authorized hotel_alpha ops execute & get removed
  online = true;
  const onFlush = await offlineEngine.flush();
  assert.equal(onFlush.synced, 2);
  assert.equal(onFlush.remaining, 1);
  assert.deepEqual(executedIds.sort(), ['hotel_alpha:ORD-1001', 'hotel_alpha:room_101']);

  // Duplicate record_create after server ack must NOT re-enqueue
  await offlineEngine.enqueue({
    opType: 'record_create',
    hotelId: 'hotel_alpha',
    entityId: 'ORD-1001',
    payload: { branchName: 'Hotel Alpha', recordId: 'ORD-1001', title: 'Dinner' },
  });
  const afterDup = await offlineEngine.getInternalDiagnostics();
  assert.equal(afterDup.pendingCount, 1);
  assert.equal(afterDup.ackCount, 1);

  // 7. Tenant cleanup removes remaining hotel_beta queued op
  await offlineEngine.clearTenantQueue('hotel_beta');
  const afterClear = await offlineEngine.getInternalDiagnostics();
  assert.equal(afterClear.pendingCount, 0);

  // 8. Draft preservation strips secrets & survives clear
  await offlineEngine.saveDraft('booking_form_draft', { guestName: 'Amina', pin: '1234' });
  const draft = await offlineEngine.loadDraft<{ guestName: string; pin?: string }>('booking_form_draft');
  assert.equal(draft?.guestName, 'Amina');
  assert.equal(draft?.pin, undefined);
  await offlineEngine.clearDraft('booking_form_draft');
  assert.equal(await offlineEngine.loadDraft('booking_form_draft'), null);

  offlineEngine.teardown();
  console.log('PASS: offlineEngine verification succeeded (8/8 checks)');
}

run().catch((err) => {
  console.error('FAIL:', err);
  process.exit(1);
});
