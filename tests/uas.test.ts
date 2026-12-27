import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createUasExpressApp } from '../server';
import { BOOTSTRAPPED_SUPER_ADMIN_EMAIL } from '../server/uasAuth';
import { UasStore } from '../server/uasStore';
import {
  addCalendarDaysUTC,
  addCalendarMonthsUTC,
  computeRenewalDates,
  evaluateSubscriptionState,
} from '../src/uas/dateEngine';
import { ALL_UAS_NOTIFICATION_EVENTS } from '../src/uas/adapters';
import { createOrgSubscriptionRecord } from '../src/uas/storageSchema';

// Minimal valid 1x1 PNG header + body bytes for receipt upload tests
const VALID_PNG_BYTES = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);
const VALID_PNG_BASE64 = VALID_PNG_BYTES.toString('base64');

const VALID_PDF_BASE64 = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF\n', 'ascii').toString(
  'base64'
);

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed++;
    console.log(`PASS  ${name}`);
  } catch (err) {
    failed++;
    console.error(`FAIL  ${name}`);
    console.error(err);
  }
}

async function apiRequest(
  baseUrl: string,
  route: string,
  options: { method?: string; token?: string; body?: unknown } = {}
): Promise<{ status: number; json: any; headers: Headers }> {
  const headers: Record<string, string> = {};
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${baseUrl}${route}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  let json: any = null;
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    json = await res.json();
  }
  return { status: res.status, json, headers: res.headers };
}

async function main() {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'm2-uas-test-'));

  try {
    // 1. Date engine tests
    await test('Calendar-month UTC math handles standard, month-end, and leap year', () => {
      assert.equal(
        addCalendarMonthsUTC('2026-01-15T10:30:00.000Z', 12),
        '2027-01-15T10:30:00.000Z'
      );
      assert.equal(
        addCalendarMonthsUTC('2024-02-29T00:00:00.000Z', 12),
        '2025-02-28T00:00:00.000Z'
      );
      assert.equal(
        addCalendarMonthsUTC('2025-01-31T23:59:59.000Z', 12),
        '2026-01-31T23:59:59.000Z'
      );
    });

    await test('15-day registration period transitions accurately to restricted', () => {
      const sub = createOrgSubscriptionRecord(
        { appId: 'm2_hotels', orgId: 't-reg', orgName: 'Trial Hotel', registeredAt: '2026-03-01T00:00:00.000Z' },
        '2026-03-01T00:00:00.000Z'
      );

      const day0 = evaluateSubscriptionState(sub, '2026-03-01T00:00:00.000Z');
      assert.equal(day0.status, 'registration_period');
      assert.equal(day0.registrationDaysRemaining, 15);
      assert.equal(day0.adminRestricted, false);
      assert.equal(day0.ordinaryUsersAllowed, true);

      const day14 = evaluateSubscriptionState(sub, '2026-03-15T23:59:00.000Z');
      assert.equal(day14.status, 'registration_period');
      assert.equal(day14.adminRestricted, false);

      const day15 = evaluateSubscriptionState(sub, '2026-03-16T00:00:00.000Z');
      assert.equal(day15.status, 'restricted');
      assert.equal(day15.adminRestricted, true);
      assert.equal(day15.requiresRecoveryPortal, true);
      assert.equal(day15.ordinaryUsersAllowed, true);
    });

    await test('15-day post-expiry grace period transitions accurately to restricted', () => {
      const sub = createOrgSubscriptionRecord(
        { appId: 'm2_hotels', orgId: 't-grace', orgName: 'Grace Hotel', registeredAt: '2025-01-01T00:00:00.000Z' },
        '2025-01-01T00:00:00.000Z'
      );
      sub.startDate = '2025-01-01T00:00:00.000Z';
      sub.expiryDate = '2026-01-01T00:00:00.000Z';
      sub.gracePeriodEndsAt = addCalendarDaysUTC(sub.expiryDate, 15);

      const active = evaluateSubscriptionState(sub, '2025-09-01T00:00:00.000Z');
      assert.equal(active.status, 'active');
      assert.equal(active.badgeTone, 'green');

      const soon = evaluateSubscriptionState(sub, '2025-12-25T00:00:00.000Z');
      assert.equal(soon.status, 'expiring_soon');
      assert.equal(soon.badgeTone, 'amber');

      const inGrace = evaluateSubscriptionState(sub, '2026-01-05T00:00:00.000Z');
      assert.equal(inGrace.status, 'grace_period');
      assert.equal(inGrace.isGracePeriod, true);
      assert.equal(inGrace.adminRestricted, false);
      assert.equal(inGrace.ordinaryUsersAllowed, true);

      const postGrace = evaluateSubscriptionState(sub, '2026-01-16T00:00:00.000Z');
      assert.equal(postGrace.status, 'restricted');
      assert.equal(postGrace.badgeTone, 'red');
      assert.equal(postGrace.adminRestricted, true);
      assert.equal(postGrace.ordinaryUsersAllowed, true);
    });

    await test('Renewal date rules: initial, early, grace-period, and post-grace', () => {
      const initial = computeRenewalDates(
        { expiryDate: null, gracePeriodEndsAt: null },
        '2026-04-01T00:00:00.000Z'
      );
      assert.equal(initial.renewalRule, 'initial_activation');
      assert.equal(initial.newStartDate, '2026-04-01T00:00:00.000Z');
      assert.equal(initial.newExpiryDate, '2027-04-01T00:00:00.000Z');

      const early = computeRenewalDates(
        { expiryDate: '2027-04-01T00:00:00.000Z', gracePeriodEndsAt: '2027-04-16T00:00:00.000Z' },
        '2027-03-10T00:00:00.000Z'
      );
      assert.equal(early.renewalRule, 'early_renewal');
      assert.equal(early.newStartDate, '2027-04-01T00:00:00.000Z');
      assert.equal(early.newExpiryDate, '2028-04-01T00:00:00.000Z');

      const grace = computeRenewalDates(
        { expiryDate: '2027-04-01T00:00:00.000Z', gracePeriodEndsAt: '2027-04-16T00:00:00.000Z' },
        '2027-04-10T00:00:00.000Z'
      );
      assert.equal(grace.renewalRule, 'grace_renewal');
      assert.equal(grace.newStartDate, '2027-04-01T00:00:00.000Z');
      assert.equal(grace.newExpiryDate, '2028-04-01T00:00:00.000Z');

      const postGrace = computeRenewalDates(
        { expiryDate: '2027-04-01T00:00:00.000Z', gracePeriodEndsAt: '2027-04-16T00:00:00.000Z' },
        '2027-05-20T00:00:00.000Z'
      );
      assert.equal(postGrace.renewalRule, 'post_grace_renewal');
      assert.equal(postGrace.newStartDate, '2027-05-20T00:00:00.000Z');
      assert.equal(postGrace.newExpiryDate, '2028-05-20T00:00:00.000Z');
    });

    // 2. Migration idempotency & receipt path confinement
    await test('Database migration is idempotent and seeds configs + M2 Hotels orgs', async () => {
      const store = new UasStore({ dataDir: path.join(tmpRoot, 'mig') });
      const first = await store.migrate('2026-01-01T00:00:00.000Z');
      assert.equal(first.currentVersion, 1);
      assert.equal(first.seededConfigs, 3);
      assert.equal(first.seededSubscriptions, 4);

      const second = await store.migrate('2026-01-02T00:00:00.000Z');
      assert.equal(second.previousVersion, 1);
      assert.equal(second.seededConfigs, 0);
      assert.equal(second.seededSubscriptions, 0);
    });

    await test('Receipt storage prevents path traversal and rejects invalid magic bytes', () => {
      const store = new UasStore({ dataDir: path.join(tmpRoot, 'sec') });
      assert.throws(() => store.resolveReceiptPath('../uas-db.json'));
      assert.throws(() => store.resolveReceiptPath('../../etc/passwd'));
      assert.throws(() =>
        store.saveReceiptBinary({
          receiptId: 'bad-png',
          mimeType: 'image/png',
          dataBase64: Buffer.from('<script>alert(1)</script>').toString('base64'),
        })
      );
      assert.throws(() =>
        store.saveReceiptBinary({
          receiptId: 'bad-mime',
          mimeType: 'text/html',
          dataBase64: Buffer.from('<html></html>').toString('base64'),
        })
      );
      const saved = store.saveReceiptBinary({
        receiptId: 'ok-pdf',
        mimeType: 'application/pdf',
        dataBase64: VALID_PDF_BASE64,
      });
      assert.ok(saved.sizeBytes > 10);
      assert.equal(saved.mimeType, 'application/pdf');
    });

    // 3. Live HTTP Integration Tests with controllable UTC clock
    let currentClock = '2026-05-01T00:00:00.000Z';
    const { app, store } = createUasExpressApp({
      dataDir: path.join(tmpRoot, 'http'),
      sessionSecret: 'test-only-ephemeral-secret-for-uas-suite',
      now: () => currentClock,
      verifyFirebaseIdToken: async (token) => {
        if (token === 'valid-super-admin-token') {
          return {
            uid: 'fb-admin-1',
            email: BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
            emailVerified: true,
            displayName: 'M2 Super Admin',
          };
        }
        return null;
      },
    });
    await store.migrate(currentClock);

    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const address = server.address();
    assert.ok(address && typeof address === 'object');
    const baseUrl = `http://127.0.0.1:${address.port}`;

    try {
      await test('Unauthenticated access to protected UAS endpoints returns 401', async () => {
        const res = await apiRequest(baseUrl, '/api/uas/me/subscription');
        assert.equal(res.status, 401);
        const adminRes = await apiRequest(baseUrl, '/api/uas/admin/overview');
        assert.equal(adminRes.status, 401);
      });

      await test('Super Admin session rejects missing or invalid Firebase ID token', async () => {
        const missing = await apiRequest(baseUrl, '/api/uas/auth/session', {
          method: 'POST',
          body: { portal: 'super_admin', appId: 'm2_hotels' },
        });
        assert.equal(missing.status, 401);

        const forged = await apiRequest(baseUrl, '/api/uas/auth/session', {
          method: 'POST',
          body: {
            portal: 'super_admin',
            appId: 'm2_hotels',
            firebaseIdToken: 'forged-token',
          },
        });
        assert.equal(forged.status, 403);
      });

      const superRes = await apiRequest(baseUrl, '/api/uas/auth/session', {
        method: 'POST',
        body: {
          portal: 'super_admin',
          appId: 'm2_hotels',
          firebaseIdToken: 'valid-super-admin-token',
        },
      });
      assert.equal(superRes.status, 200);
      const superToken = superRes.json.token as string;

      const mgr1Res = await apiRequest(baseUrl, '/api/uas/auth/session', {
        method: 'POST',
        body: {
          portal: 'manager',
          appId: 'm2_hotels',
          orgId: 'br-1',
          orgName: 'M2 Grand Victoria (Lagos Island)',
          actorId: 'M2-MGR-001',
        },
      });
      const mgr1Token = mgr1Res.json.token as string;

      const mgr2Res = await apiRequest(baseUrl, '/api/uas/auth/session', {
        method: 'POST',
        body: {
          portal: 'manager',
          appId: 'm2_hotels',
          orgId: 'br-2',
          orgName: 'M2 Diplomatic Vista (Abuja)',
          actorId: 'M2-MGR-002',
        },
      });
      const mgr2Token = mgr2Res.json.token as string;

      const rec1Res = await apiRequest(baseUrl, '/api/uas/auth/session', {
        method: 'POST',
        body: {
          portal: 'reception',
          appId: 'm2_hotels',
          orgId: 'br-1',
          orgName: 'M2 Grand Victoria (Lagos Island)',
          actorId: 'M2-REC-001',
        },
      });
      const rec1Token = rec1Res.json.token as string;

      const schoolMgrRes = await apiRequest(baseUrl, '/api/uas/auth/session', {
        method: 'POST',
        body: {
          portal: 'manager',
          appId: 'm2_schools',
          orgId: 'sch-1',
          orgName: 'M2 Academy',
          actorId: 'SCH-ADM-1',
        },
      });
      const schoolMgrToken = schoolMgrRes.json.token as string;

      await test('Super Admin configures annual price, currency, and bank details', async () => {
        const cfg = await apiRequest(baseUrl, '/api/uas/admin/config/m2_hotels', {
          method: 'PUT',
          token: superToken,
          body: {
            annualPrice: 300000,
            currency: 'NGN',
            bankDetails: {
              bankName: 'First Bank of Nigeria',
              accountName: 'M2 Universal Ltd',
              accountNumber: '2012345678',
            },
          },
        });
        assert.equal(cfg.status, 200);
        assert.equal(cfg.json.config.annualPrice, 300000);
      });

      await test('Org Admin and ordinary user cannot access Super Admin endpoints', async () => {
        assert.equal(
          (await apiRequest(baseUrl, '/api/uas/admin/overview', { token: mgr1Token })).status,
          403
        );
        assert.equal(
          (await apiRequest(baseUrl, '/api/uas/admin/overview', { token: rec1Token })).status,
          403
        );
      });

      await test('Bank details are hidden from default summary & ordinary users', async () => {
        const summaryDefault = await apiRequest(baseUrl, '/api/uas/me/subscription', {
          token: mgr1Token,
        });
        assert.equal(summaryDefault.status, 200);
        assert.equal(summaryDefault.json.bankDetails, undefined);

        const summaryWithBank = await apiRequest(baseUrl, '/api/uas/me/subscription?includeBank=1', {
          token: mgr1Token,
        });
        assert.equal(summaryWithBank.json.bankDetails.accountNumber, '2012345678');

        const recBank = await apiRequest(baseUrl, '/api/uas/me/bank-details', {
          token: rec1Token,
        });
        assert.equal(recBank.status, 403);
      });

      let submittedRequestId = '';
      let submittedReceiptId = '';

      await test('Payment submission ignores tampered client price/status/orgId', async () => {
        const res = await apiRequest(baseUrl, '/api/uas/payments', {
          method: 'POST',
          token: mgr1Token,
          body: {
            transactionReference: 'TRF-M2-9001',
            paymentDate: '2026-05-01',
            // Tampered fields must be ignored server-side:
            expectedAmount: 1,
            amount: 1,
            currency: 'USD',
            status: 'approved',
            orgId: 'br-2',
            appId: 'm2_schools',
            receipt: {
              fileName: '../../evil.png',
              mimeType: 'image/png',
              dataBase64: VALID_PNG_BASE64,
            },
          },
        });
        assert.equal(res.status, 201);
        const pr = res.json.paymentRequest;
        assert.equal(pr.expectedAmount, 300000);
        assert.equal(pr.currency, 'NGN');
        assert.equal(pr.status, 'pending');
        assert.equal(pr.orgId, 'br-1');
        assert.equal(pr.appId, 'm2_hotels');
        assert.equal(pr.receiptFileName, 'evil.png');
        submittedRequestId = pr.id;
        submittedReceiptId = pr.receiptId;
      });

      await test('Cross-tenant & cross-app isolation blocks unauthorized receipt and bank access', async () => {
        const mgr2Receipt = await apiRequest(baseUrl, `/api/uas/receipts/${submittedReceiptId}`, {
          token: mgr2Token,
        });
        assert.equal(mgr2Receipt.status, 403);

        const schoolReceipt = await apiRequest(baseUrl, `/api/uas/receipts/${submittedReceiptId}`, {
          token: schoolMgrToken,
        });
        assert.equal(schoolReceipt.status, 403);

        const crossTenantBank = await apiRequest(
          baseUrl,
          '/api/uas/me/bank-details?appId=m2_hotels&orgId=br-2',
          { token: mgr1Token }
        );
        assert.equal(crossTenantBank.status, 403);

        const crossAppBank = await apiRequest(
          baseUrl,
          '/api/uas/me/bank-details?appId=m2_schools&orgId=br-1',
          { token: mgr1Token }
        );
        assert.equal(crossAppBank.status, 403);
      });

      await test('Manual approval requires paymentVerified=true and prevents duplicate approval', async () => {
        const unverified = await apiRequest(
          baseUrl,
          `/api/uas/admin/payments/${submittedRequestId}/approve`,
          {
            method: 'POST',
            token: superToken,
            body: { paymentVerified: false },
          }
        );
        assert.equal(unverified.status, 400);

        const approved = await apiRequest(
          baseUrl,
          `/api/uas/admin/payments/${submittedRequestId}/approve`,
          {
            method: 'POST',
            token: superToken,
            body: { paymentVerified: true, idempotencyKey: 'idem-approve-1' },
          }
        );
        assert.equal(approved.status, 200);
        assert.equal(approved.json.paymentRequest.status, 'approved');
        assert.equal(approved.json.subscription.expiryDate, '2027-05-01T00:00:00.000Z');

        const dupConflict = await apiRequest(
          baseUrl,
          `/api/uas/admin/payments/${submittedRequestId}/approve`,
          {
            method: 'POST',
            token: superToken,
            body: { paymentVerified: true, idempotencyKey: 'idem-approve-2' },
          }
        );
        assert.equal(dupConflict.status, 409);
      });

      await test('Rejection enforces mandatory reason and emits payment_rejected notification', async () => {
        const pay2 = await apiRequest(baseUrl, '/api/uas/payments', {
          method: 'POST',
          token: mgr2Token,
          body: {
            transactionReference: 'TRF-M2-REJ1',
            paymentDate: '2026-05-01',
            receipt: {
              fileName: 'slip.pdf',
              mimeType: 'application/pdf',
              dataBase64: VALID_PDF_BASE64,
            },
          },
        });
        assert.equal(pay2.status, 201);
        const badRej = await apiRequest(
          baseUrl,
          `/api/uas/admin/payments/${pay2.json.paymentRequest.id}/reject`,
          {
            method: 'POST',
            token: superToken,
            body: { reason: '' },
          }
        );
        assert.equal(badRej.status, 400);

        const okRej = await apiRequest(
          baseUrl,
          `/api/uas/admin/payments/${pay2.json.paymentRequest.id}/reject`,
          {
            method: 'POST',
            token: superToken,
            body: { reason: 'Transfer amount does not match bank statement.' },
          }
        );
        assert.equal(okRej.status, 200);
        assert.equal(okRej.json.paymentRequest.status, 'rejected');
      });

      await test('Expiry, grace, restriction (admin only), ordinary-user continuity, and renewal restoration', async () => {
        // Expiring soon (2027-04-25)
        currentClock = '2027-04-25T00:00:00.000Z';
        const soon = await apiRequest(baseUrl, '/api/uas/me/subscription', { token: mgr1Token });
        assert.equal(soon.json.access.status, 'expiring_soon');

        // Grace period started (2027-05-05)
        currentClock = '2027-05-05T00:00:00.000Z';
        const grace = await apiRequest(baseUrl, '/api/uas/me/subscription', { token: mgr1Token });
        assert.equal(grace.json.access.status, 'grace_period');
        assert.equal(grace.json.restriction.restricted, false);

        // Grace period ending (2027-05-14)
        currentClock = '2027-05-14T00:00:00.000Z';
        const ending = await apiRequest(baseUrl, '/api/uas/me/subscription', { token: mgr1Token });
        assert.equal(ending.json.access.shouldWarnGraceEnding, true);

        // Post-grace restricted (2027-05-20)
        currentClock = '2027-05-20T00:00:00.000Z';
        const restrictedMgr = await apiRequest(baseUrl, '/api/uas/me/subscription', { token: mgr1Token });
        assert.equal(restrictedMgr.json.access.status, 'restricted');
        assert.equal(restrictedMgr.json.restriction.restricted, true);
        assert.equal(restrictedMgr.json.restriction.preserveData, true);

        // Ordinary user (reception) MUST still have full access!
        const receptionStillAllowed = await apiRequest(baseUrl, '/api/uas/me/subscription', {
          token: rec1Token,
        });
        assert.equal(receptionStillAllowed.json.restriction.restricted, false);
        assert.equal(receptionStillAllowed.json.access.ordinaryUsersAllowed, true);

        // Super Admin renews (post-grace rule => fresh 12 months from 2027-05-20)
        const renewed = await apiRequest(
          baseUrl,
          '/api/uas/admin/subscriptions/m2_hotels/br-1/renew',
          {
            method: 'POST',
            token: superToken,
            body: { idempotencyKey: 'renew-post-grace-1' },
          }
        );
        assert.equal(renewed.status, 200);
        assert.equal(renewed.json.renewalRule, 'post_grace_renewal');
        assert.equal(renewed.json.newExpiryDate, '2028-05-20T00:00:00.000Z');

        // Duplicate renewal prevented
        const dupRenew = await apiRequest(
          baseUrl,
          '/api/uas/admin/subscriptions/m2_hotels/br-1/renew',
          {
            method: 'POST',
            token: superToken,
            body: { idempotencyKey: 'renew-post-grace-1' },
          }
        );
        assert.equal(dupRenew.status, 409);

        // Manager access is restored immediately
        const restoredMgr = await apiRequest(baseUrl, '/api/uas/me/subscription', { token: mgr1Token });
        assert.equal(restoredMgr.json.access.status, 'active');
        assert.equal(restoredMgr.json.restriction.restricted, false);
      });

      await test('All 10 required lifecycle notification events are emitted', async () => {
        const overview = await apiRequest(baseUrl, '/api/uas/admin/overview', { token: superToken });
        const emittedEvents = new Set<string>(
          (overview.json.notifications as Array<{ event: string }>).map((n) => n.event)
        );
        for (const ev of ALL_UAS_NOTIFICATION_EVENTS) {
          assert.ok(emittedEvents.has(ev), `Expected notification event "${ev}" to be emitted`);
        }
      });
    } finally {
      server.close();
    }
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }

  console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Test runner error:', err);
  process.exit(1);
});
