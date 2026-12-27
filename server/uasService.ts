import crypto from 'node:crypto';
import {
  UAS_APP_ADAPTERS,
  UAS_APP_IDS,
  getUasAdapter,
  isValidUasAppId,
} from '../src/uas/adapters';
import {
  computeRenewalDates,
  evaluateSubscriptionState,
  makeSubscriptionId,
  toUtcIso,
} from '../src/uas/dateEngine';
import { createOrgSubscriptionRecord } from '../src/uas/storageSchema';
import {
  UasAdminOverviewResponse,
  UasAppId,
  UasAuditLog,
  UasBankDetails,
  UasCurrencyCode,
  UasDatabaseState,
  UasHistoryEntry,
  UasNotification,
  UasNotificationEvent,
  UasOrganizationSubscription,
  UasPaymentRequest,
  UasRoleSummaryResponse,
} from '../src/uas/types';
import { UasVerifiedSession } from './uasAuth';
import { UasStore, sanitizeReceiptFileName } from './uasStore';

export class UasHttpError extends Error {
  public readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

const VALID_CURRENCIES: UasCurrencyCode[] = ['NGN', 'USD', 'EUR', 'GBP'];

function newId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(8).toString('hex')}`;
}

export function isBankConfigured(bank: UasBankDetails | undefined): boolean {
  if (!bank) return false;
  const bankName = String(bank.bankName || '').trim().toLowerCase();
  const accountNumber = String(bank.accountNumber || '').trim();
  if (!bankName || !accountNumber) return false;
  if (bankName.includes('configure bank name')) return false;
  if (/^0+$/.test(accountNumber)) return false;
  return true;
}

export interface UasServiceOptions {
  store: UasStore;
  now?: () => string;
}

export class UasService {
  private readonly store: UasStore;
  private readonly now: () => string;

  constructor(options: UasServiceOptions) {
    this.store = options.store;
    this.now = options.now || (() => new Date().toISOString());
  }

  private assertSuperAdmin(session: UasVerifiedSession): void {
    if (session.role !== 'SUPER_ADMIN') {
      throw new UasHttpError(403, 'Forbidden: Super Admin privileges required.');
    }
  }

  private assertOrgAdmin(session: UasVerifiedSession): { appId: UasAppId; orgId: string } {
    if (session.role === 'SUPER_ADMIN') {
      throw new UasHttpError(400, 'Use Super Admin endpoints for cross-organization operations.');
    }
    const adapter = getUasAdapter(session.appId);
    if (!adapter.adminRoles.includes(session.role.toLowerCase())) {
      throw new UasHttpError(403, 'Forbidden: Organization administrator privileges required.');
    }
    if (!session.orgId) {
      throw new UasHttpError(400, 'Missing organization scope on session.');
    }
    return { appId: session.appId, orgId: session.orgId };
  }

  private emitNotification(
    state: UasDatabaseState,
    params: {
      appId: UasAppId;
      orgId: string;
      event: UasNotificationEvent;
      title: string;
      message: string;
      audience: 'org_admin' | 'super_admin' | 'both';
      severity: 'info' | 'warning' | 'critical' | 'success';
      dedupeKey: string;
      createdAt: string;
    }
  ): UasNotification | null {
    const exists = state.notifications.some((n) => n.dedupeKey === params.dedupeKey);
    if (exists) return null;
    const notif: UasNotification = {
      id: newId('notif'),
      appId: params.appId,
      orgId: params.orgId,
      event: params.event,
      title: params.title,
      message: params.message,
      audience: params.audience,
      severity: params.severity,
      dedupeKey: params.dedupeKey,
      readBy: [],
      createdAt: params.createdAt,
    };
    state.notifications.unshift(notif);
    return notif;
  }

  private appendAudit(
    state: UasDatabaseState,
    params: {
      appId: UasAppId | 'all';
      orgId: string | null;
      actorId: string;
      actorRole: string;
      action: string;
      summary: string;
      metadata?: Record<string, string | number | boolean | null>;
      createdAt: string;
    }
  ): UasAuditLog {
    const entry: UasAuditLog = {
      id: newId('audit'),
      appId: params.appId,
      orgId: params.orgId,
      actorId: params.actorId,
      actorRole: params.actorRole,
      action: params.action,
      summary: params.summary,
      metadata: params.metadata,
      createdAt: params.createdAt,
    };
    state.auditLogs.unshift(entry);
    return entry;
  }

  private syncLifecycleNotifications(
    state: UasDatabaseState,
    sub: UasOrganizationSubscription,
    nowUtc: string
  ): boolean {
    const computed = evaluateSubscriptionState(sub, nowUtc);
    let mutated = false;
    const periodKey = sub.expiryDate || sub.registrationPeriodEndsAt;

    if (sub.latestStatus !== computed.status) {
      sub.latestStatus = computed.status;
      sub.updatedAt = nowUtc;
      mutated = true;
    }

    if (computed.isExpiringSoon && !computed.isGracePeriod && sub.expiryDate) {
      const created = this.emitNotification(state, {
        appId: sub.appId,
        orgId: sub.orgId,
        event: 'expiry_approaching',
        title: 'Annual Subscription Expiring Soon',
        message: `${sub.orgName} (${sub.appName}) expires in ${computed.daysRemaining} day(s) on ${sub.expiryDate.slice(0, 10)} UTC.`,
        audience: 'both',
        severity: 'warning',
        dedupeKey: `expiry_approaching:${sub.id}:${periodKey}`,
        createdAt: nowUtc,
      });
      if (created) mutated = true;
    }

    if (computed.isGracePeriod && sub.expiryDate) {
      const expCreated = this.emitNotification(state, {
        appId: sub.appId,
        orgId: sub.orgId,
        event: 'subscription_expired',
        title: 'Annual Subscription Expired',
        message: `${sub.orgName} (${sub.appName}) annual subscription expired on ${sub.expiryDate.slice(0, 10)} UTC.`,
        audience: 'both',
        severity: 'warning',
        dedupeKey: `subscription_expired:${sub.id}:${periodKey}`,
        createdAt: nowUtc,
      });
      const graceCreated = this.emitNotification(state, {
        appId: sub.appId,
        orgId: sub.orgId,
        event: 'grace_period_started',
        title: '15-Day Grace Period Started',
        message: `${sub.orgName} (${sub.appName}) has ${computed.graceDaysRemaining} day(s) remaining in the grace period before administrator access is restricted.`,
        audience: 'both',
        severity: 'warning',
        dedupeKey: `grace_period_started:${sub.id}:${periodKey}`,
        createdAt: nowUtc,
      });
      if (expCreated || graceCreated) mutated = true;

      if (computed.shouldWarnGraceEnding) {
        const endingCreated = this.emitNotification(state, {
          appId: sub.appId,
          orgId: sub.orgId,
          event: 'grace_period_ending',
          title: 'Grace Period Ending Soon',
          message: `${sub.orgName} (${sub.appName}) grace period ends in ${computed.graceDaysRemaining} day(s). Renew now to prevent admin restriction.`,
          audience: 'both',
          severity: 'critical',
          dedupeKey: `grace_period_ending:${sub.id}:${periodKey}`,
          createdAt: nowUtc,
        });
        if (endingCreated) mutated = true;
      }
    }

    if (computed.adminRestricted) {
      const restrictNotif = this.emitNotification(state, {
        appId: sub.appId,
        orgId: sub.orgId,
        event: 'admin_access_restricted',
        title: 'Administrator Access Restricted',
        message: `${sub.orgName} (${sub.appName}) administrator access is restricted pending Super Admin activation/renewal. Ordinary users retain access.`,
        audience: 'both',
        severity: 'critical',
        dedupeKey: `admin_access_restricted:${sub.id}:${periodKey}`,
        createdAt: nowUtc,
      });
      if (restrictNotif) {
        state.history.unshift({
          id: newId('hist'),
          appId: sub.appId,
          appName: sub.appName,
          orgId: sub.orgId,
          orgName: sub.orgName,
          subscriptionId: sub.id,
          action: 'ADMIN_RESTRICTED',
          renewalRule: null,
          previousStartDate: sub.startDate,
          previousExpiryDate: sub.expiryDate,
          newStartDate: null,
          newExpiryDate: null,
          amount: null,
          currency: null,
          paymentRequestId: null,
          idempotencyKey: `restrict:${sub.id}:${periodKey}`,
          actorId: 'system_scheduler',
          actorRole: 'system',
          reason: sub.expiryDate
            ? '15-day grace period elapsed without Super Admin renewal.'
            : '15-day registration period elapsed without Super Admin activation.',
          createdAt: nowUtc,
        });
        mutated = true;
      }
    }

    return mutated;
  }

  private ensureOrgExistsLocked(
    state: UasDatabaseState,
    appId: UasAppId,
    orgId: string,
    orgName: string | null,
    nowUtc: string
  ): UasOrganizationSubscription {
    const adapter = getUasAdapter(appId);
    const resolved = adapter.resolveOrganization({ orgId, orgName: orgName || orgId });
    const subId = makeSubscriptionId(appId, resolved.orgId);
    let sub = state.subscriptions[subId];
    if (!sub) {
      sub = createOrgSubscriptionRecord(
        { appId, orgId: resolved.orgId, orgName: resolved.orgName, registeredAt: nowUtc },
        nowUtc
      );
      state.subscriptions[subId] = sub;
      state.history.unshift({
        id: newId('hist'),
        appId,
        appName: adapter.appName,
        orgId: resolved.orgId,
        orgName: resolved.orgName,
        subscriptionId: subId,
        action: 'ORG_REGISTERED',
        renewalRule: null,
        previousStartDate: null,
        previousExpiryDate: null,
        newStartDate: null,
        newExpiryDate: null,
        amount: null,
        currency: null,
        paymentRequestId: null,
        idempotencyKey: `register:${subId}`,
        actorId: 'system_onboarding',
        actorRole: 'system',
        reason: 'New organization registered with 15-day registration period.',
        createdAt: nowUtc,
      });
    }
    return sub;
  }

  public async getMySubscriptionSummary(
    session: UasVerifiedSession,
    options: { includeBank?: boolean } = {}
  ): Promise<UasRoleSummaryResponse> {
    return this.store.withLock(() => {
      const nowUtc = this.now();
      const state = this.store.readState();
      const appId = session.appId;
      const adapter = getUasAdapter(appId);
      const targetOrgId = session.orgId || 'br-1';

      const sub = this.ensureOrgExistsLocked(
        state,
        appId,
        targetOrgId,
        session.orgName,
        nowUtc
      );

      const mutated = this.syncLifecycleNotifications(state, sub, nowUtc);
      if (mutated) {
        this.store.writeState(state);
      }

      const computed = evaluateSubscriptionState(sub, nowUtc);
      const restriction = adapter.mapAccessRestrictions(computed, session.role);
      const config = state.configs[appId];

      const orgRequests = Object.values(state.paymentRequests)
        .filter((r) => r.appId === appId && r.orgId === sub.orgId)
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

      const pendingRequestCount = orgRequests.filter((r) => r.status === 'pending').length;
      const isOrgAdminOrSuper =
        session.role === 'SUPER_ADMIN' || adapter.adminRoles.includes(session.role.toLowerCase());

      // Bank details are protected: NEVER sent to ordinary users, and only sent to org admin
      // when they explicitly open the subscription/payment page (`includeBank = true`).
      const bankDetails =
        options.includeBank && isOrgAdminOrSuper ? config.bankDetails : undefined;

      return {
        access: computed,
        plan: {
          appId: config.appId,
          appName: config.appName,
          planName: 'Annual Subscription',
          durationMonths: 12,
          unlimitedUsers: true,
          annualPrice: config.annualPrice,
          currency: config.currency,
          supportContactName: config.supportContactName,
          supportContactEmail: config.supportContactEmail,
          supportContactPhone: config.supportContactPhone,
          bankConfigured: isBankConfigured(config.bankDetails),
          updatedAt: config.updatedAt,
        },
        pendingRequestCount,
        latestPaymentRequest: isOrgAdminOrSuper ? orgRequests[0] || null : null,
        bankDetails,
        restriction,
      };
    });
  }

  public async getProtectedBankDetails(
    session: UasVerifiedSession,
    requestedAppId?: string,
    requestedOrgId?: string
  ): Promise<{
    bankDetails: UasBankDetails;
    annualPrice: number;
    currency: UasCurrencyCode;
    bankConfigured: boolean;
    supportContactName: string;
    supportContactEmail: string;
    supportContactPhone: string;
    updatedAt: string;
  }> {
    const state = this.store.readState();
    let appId: UasAppId = session.appId;

    if (session.role === 'SUPER_ADMIN') {
      if (requestedAppId && isValidUasAppId(requestedAppId)) {
        appId = requestedAppId;
      }
    } else {
      const scope = this.assertOrgAdmin(session);
      appId = scope.appId;
      if (requestedAppId && requestedAppId !== scope.appId) {
        throw new UasHttpError(403, 'Cross-application access denied.');
      }
      if (requestedOrgId && requestedOrgId !== scope.orgId) {
        throw new UasHttpError(403, 'Cross-tenant access denied.');
      }
    }

    const config = state.configs[appId];
    return {
      bankDetails: config.bankDetails,
      annualPrice: config.annualPrice,
      currency: config.currency,
      bankConfigured: isBankConfigured(config.bankDetails),
      supportContactName: config.supportContactName,
      supportContactEmail: config.supportContactEmail,
      supportContactPhone: config.supportContactPhone,
      updatedAt: config.updatedAt,
    };
  }

  public async submitPaymentRequest(
    session: UasVerifiedSession,
    input: {
      transactionReference: string;
      paymentDate: string;
      notes?: string;
      receipt: { fileName: string; mimeType: string; dataBase64: string };
      // Deliberately untrusted client fields are ignored:
      amount?: unknown;
      currency?: unknown;
      status?: unknown;
      appId?: unknown;
      orgId?: unknown;
    }
  ): Promise<UasPaymentRequest> {
    const { appId, orgId } = this.assertOrgAdmin(session);
    const txRef = String(input.transactionReference || '').trim();
    if (txRef.length < 3 || txRef.length > 120) {
      throw new UasHttpError(400, 'Transaction reference must be between 3 and 120 characters.');
    }

    let paymentDateIso: string;
    try {
      paymentDateIso = toUtcIso(input.paymentDate);
    } catch {
      throw new UasHttpError(400, 'Valid payment date is required.');
    }

    if (!input.receipt || typeof input.receipt.dataBase64 !== 'string') {
      throw new UasHttpError(400, 'Payment receipt upload is required.');
    }

    return this.store.withLock(() => {
      const nowUtc = this.now();
      const state = this.store.readState();
      const config = state.configs[appId];
      const sub = this.ensureOrgExistsLocked(state, appId, orgId, session.orgName, nowUtc);

      const requestId = newId('payreq');
      const receiptId = newId('rcpt');

      let savedReceipt: ReturnType<UasStore['saveReceiptBinary']>;
      try {
        savedReceipt = this.store.saveReceiptBinary({
          receiptId,
          mimeType: input.receipt.mimeType,
          dataBase64: input.receipt.dataBase64,
        });
      } catch (err) {
        throw new UasHttpError(400, err instanceof Error ? err.message : 'Invalid receipt file.');
      }

      const originalFileName = sanitizeReceiptFileName(input.receipt.fileName);

      state.receipts[receiptId] = {
        id: receiptId,
        appId,
        orgId: sub.orgId,
        paymentRequestId: requestId,
        originalFileName,
        storedFileName: savedReceipt.storedFileName,
        mimeType: savedReceipt.mimeType,
        sizeBytes: savedReceipt.sizeBytes,
        sha256: savedReceipt.sha256,
        uploadedBy: session.actorId,
        uploadedAt: nowUtc,
      };

      // Server ALWAYS stamps authoritative configured price, currency, and 'pending' status.
      // Never trusts client-provided price, currency, status, appId, or orgId.
      const paymentRequest: UasPaymentRequest = {
        id: requestId,
        appId,
        appName: config.appName,
        orgId: sub.orgId,
        orgName: sub.orgName,
        subscriptionId: sub.id,
        expectedAmount: config.annualPrice,
        currency: config.currency,
        transactionReference: txRef,
        paymentDate: paymentDateIso,
        receiptId,
        receiptFileName: originalFileName,
        receiptMimeType: savedReceipt.mimeType,
        receiptSizeBytes: savedReceipt.sizeBytes,
        status: 'pending',
        submittedBy: session.actorId,
        submittedByRole: session.role,
        submittedAt: nowUtc,
        reviewedBy: null,
        reviewedAt: null,
        rejectionReason: null,
        notes: input.notes ? String(input.notes).trim().slice(0, 500) : undefined,
        renewalRuleApplied: null,
        resultingStartDate: null,
        resultingExpiryDate: null,
      };

      state.paymentRequests[requestId] = paymentRequest;

      this.emitNotification(state, {
        appId,
        orgId: sub.orgId,
        event: 'payment_request_submitted',
        title: 'Payment Request Submitted',
        message: `${sub.orgName} (${config.appName}) submitted manual bank transfer receipt (Ref: ${txRef}, ${config.currency} ${config.annualPrice.toLocaleString()}). Awaiting Super Admin verification.`,
        audience: 'both',
        severity: 'info',
        dedupeKey: `payment_request_submitted:${requestId}`,
        createdAt: nowUtc,
      });

      this.appendAudit(state, {
        appId,
        orgId: sub.orgId,
        actorId: session.actorId,
        actorRole: session.role,
        action: 'PAYMENT_REQUEST_SUBMITTED',
        summary: `Manual transfer request submitted for ${sub.orgName} (${txRef}).`,
        metadata: {
          requestId,
          expectedAmount: config.annualPrice,
          currency: config.currency,
          receiptId,
        },
        createdAt: nowUtc,
      });

      this.store.writeState(state);
      return paymentRequest;
    });
  }

  public async listMyPaymentRequests(session: UasVerifiedSession): Promise<UasPaymentRequest[]> {
    const { appId, orgId } = this.assertOrgAdmin(session);
    const state = this.store.readState();
    return Object.values(state.paymentRequests)
      .filter((r) => r.appId === appId && r.orgId === orgId)
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  }

  public async getReceiptForDownload(
    session: UasVerifiedSession,
    receiptId: string
  ): Promise<{ buffer: Buffer; mimeType: string; fileName: string }> {
    const state = this.store.readState();
    const meta = state.receipts[receiptId];
    if (!meta) {
      throw new UasHttpError(404, 'Receipt not found.');
    }

    if (session.role !== 'SUPER_ADMIN') {
      const scope = this.assertOrgAdmin(session);
      if (meta.appId !== scope.appId || meta.orgId !== scope.orgId) {
        throw new UasHttpError(403, 'Forbidden: Cannot access another organization’s receipt.');
      }
    }

    try {
      const buffer = this.store.readReceiptBinary(meta.storedFileName);
      return {
        buffer,
        mimeType: meta.mimeType,
        fileName: meta.originalFileName,
      };
    } catch {
      throw new UasHttpError(404, 'Receipt binary is unavailable.');
    }
  }

  public async listNotifications(session: UasVerifiedSession): Promise<UasNotification[]> {
    const state = this.store.readState();
    if (session.role === 'SUPER_ADMIN') {
      return state.notifications.filter(
        (n) => n.audience === 'super_admin' || n.audience === 'both'
      );
    }

    const adapter = getUasAdapter(session.appId);
    if (!adapter.adminRoles.includes(session.role.toLowerCase())) {
      // Ordinary users do not receive billing/subscription notifications.
      return [];
    }

    return state.notifications.filter(
      (n) =>
        n.appId === session.appId &&
        n.orgId === session.orgId &&
        (n.audience === 'org_admin' || n.audience === 'both')
    );
  }

  public async markNotificationRead(
    session: UasVerifiedSession,
    notificationId: string
  ): Promise<void> {
    return this.store.withLock(() => {
      const state = this.store.readState();
      const notif = state.notifications.find((n) => n.id === notificationId);
      if (!notif) {
        throw new UasHttpError(404, 'Notification not found.');
      }
      if (session.role !== 'SUPER_ADMIN') {
        const scope = this.assertOrgAdmin(session);
        if (notif.appId !== scope.appId || notif.orgId !== scope.orgId) {
          throw new UasHttpError(403, 'Forbidden.');
        }
      }
      if (!notif.readBy.includes(session.actorId)) {
        notif.readBy.push(session.actorId);
        this.store.writeState(state);
      }
    });
  }

  public async getAdminOverview(
    session: UasVerifiedSession,
    filters: { appId?: string; status?: string; search?: string } = {}
  ): Promise<UasAdminOverviewResponse> {
    this.assertSuperAdmin(session);

    return this.store.withLock(() => {
      const nowUtc = this.now();
      const state = this.store.readState();
      let mutated = false;

      for (const sub of Object.values(state.subscriptions)) {
        if (this.syncLifecycleNotifications(state, sub, nowUtc)) {
          mutated = true;
        }
      }
      if (mutated) {
        this.store.writeState(state);
      }

      const search = (filters.search || '').trim().toLowerCase();
      const allRequests = Object.values(state.paymentRequests).sort((a, b) =>
        b.submittedAt.localeCompare(a.submittedAt)
      );

      const subscriptions = Object.values(state.subscriptions)
        .map((sub) => {
          const computed = evaluateSubscriptionState(sub, nowUtc);
          const pendingPaymentCount = allRequests.filter(
            (r) => r.appId === sub.appId && r.orgId === sub.orgId && r.status === 'pending'
          ).length;
          return { ...sub, computed, pendingPaymentCount };
        })
        .filter((sub) => {
          if (filters.appId && filters.appId !== 'all' && sub.appId !== filters.appId) {
            return false;
          }
          if (filters.status && filters.status !== 'all' && sub.computed.status !== filters.status) {
            return false;
          }
          if (search) {
            return (
              sub.orgName.toLowerCase().includes(search) ||
              sub.orgId.toLowerCase().includes(search) ||
              sub.appName.toLowerCase().includes(search)
            );
          }
          return true;
        })
        .sort((a, b) => a.appName.localeCompare(b.appName) || a.orgName.localeCompare(b.orgName));

      return {
        schemaVersion: state.schemaVersion,
        configs: UAS_APP_IDS.map((id) => state.configs[id]),
        subscriptions,
        paymentRequests: allRequests,
        history: state.history.slice(0, 250),
        auditLogs: state.auditLogs.slice(0, 250),
        notifications: state.notifications.filter(
          (n) => n.audience === 'super_admin' || n.audience === 'both'
        ).slice(0, 150),
        adapters: UAS_APP_IDS.map((id) => {
          const a = UAS_APP_ADAPTERS[id];
          return {
            appId: a.appId,
            appName: a.appName,
            workspaceIntegrated: a.workspaceIntegrated,
            integrationNote: a.integrationNote,
            adminRoles: a.adminRoles,
            ordinaryUserRoles: a.ordinaryUserRoles,
          };
        }),
      };
    });
  }

  public async updatePlanConfig(
    session: UasVerifiedSession,
    appIdInput: string,
    payload: {
      annualPrice: number;
      currency: string;
      bankDetails: {
        bankName: string;
        accountName: string;
        accountNumber: string;
        branchOrSwift?: string;
        paymentInstructions?: string;
      };
      supportContactName?: string;
      supportContactEmail?: string;
      supportContactPhone?: string;
      knownOrgs?: Array<{ orgId: string; orgName: string }>;
    }
  ) {
    this.assertSuperAdmin(session);
    if (!isValidUasAppId(appIdInput)) {
      throw new UasHttpError(400, 'Unsupported application ID.');
    }

    const price = Number(payload.annualPrice);
    if (!Number.isFinite(price) || price <= 0 || price > 1_000_000_000) {
      throw new UasHttpError(400, 'Annual price must be a positive number.');
    }

    const currency = String(payload.currency || '').toUpperCase() as UasCurrencyCode;
    if (!VALID_CURRENCIES.includes(currency)) {
      throw new UasHttpError(400, `Currency must be one of: ${VALID_CURRENCIES.join(', ')}.`);
    }

    const bankName = String(payload.bankDetails?.bankName || '').trim();
    const accountName = String(payload.bankDetails?.accountName || '').trim();
    const accountNumber = String(payload.bankDetails?.accountNumber || '').trim();
    if (!bankName || !accountName || !accountNumber) {
      throw new UasHttpError(400, 'Bank name, account name, and account number are required.');
    }

    return this.store.withLock(() => {
      const nowUtc = this.now();
      const state = this.store.readState();
      const existing = state.configs[appIdInput];

      // Ensure all registered organizations (e.g. newly added hotels) exist before broadcasting
      let syncedOrgsCount = 0;
      if (Array.isArray(payload.knownOrgs)) {
        for (const org of payload.knownOrgs) {
          const cleanName = String(org?.orgName || '').trim();
          const cleanId = String(org?.orgId || '').trim();
          if (!cleanName) continue;
          const adapter = getUasAdapter(appIdInput);
          const resolved = adapter.resolveOrganization({ orgId: cleanId, orgName: cleanName });
          const subId = makeSubscriptionId(appIdInput, resolved.orgId);
          const existed = Boolean(state.subscriptions[subId]);
          const sub = this.ensureOrgExistsLocked(state, appIdInput, resolved.orgId, resolved.orgName, nowUtc);
          if (!existed) {
            syncedOrgsCount++;
          } else if (sub.orgName !== resolved.orgName) {
            sub.orgName = resolved.orgName;
            sub.updatedAt = nowUtc;
          }
        }
      }

      const updated = {
        ...existing,
        annualPrice: Math.round(price * 100) / 100,
        currency,
        bankDetails: {
          bankName: bankName.slice(0, 120),
          accountName: accountName.slice(0, 120),
          accountNumber: accountNumber.slice(0, 40),
          branchOrSwift:
            typeof payload.bankDetails?.branchOrSwift === 'string'
              ? payload.bankDetails.branchOrSwift.trim().slice(0, 60)
              : existing.bankDetails.branchOrSwift || '',
          paymentInstructions:
            typeof payload.bankDetails?.paymentInstructions === 'string'
              ? payload.bankDetails.paymentInstructions.trim().slice(0, 500)
              : existing.bankDetails.paymentInstructions || '',
          updatedAt: nowUtc,
          updatedBy: session.actorId,
        },
        supportContactName:
          typeof payload.supportContactName === 'string' && payload.supportContactName.trim()
            ? payload.supportContactName.trim().slice(0, 120)
            : existing.supportContactName,
        supportContactEmail:
          typeof payload.supportContactEmail === 'string' && payload.supportContactEmail.trim()
            ? payload.supportContactEmail.trim().slice(0, 160)
            : existing.supportContactEmail,
        supportContactPhone:
          typeof payload.supportContactPhone === 'string' && payload.supportContactPhone.trim()
            ? payload.supportContactPhone.trim().slice(0, 40)
            : existing.supportContactPhone,
        updatedAt: nowUtc,
        updatedBy: session.actorId,
      };

      state.configs[appIdInput] = updated;

      // Push updated pricing & bank details directly to every registered organization for this app
      const targetSubs = Object.values(state.subscriptions).filter((s) => s.appId === appIdInput);
      let notifiedCount = 0;
      const versionStamp = `${nowUtc}-${crypto.randomBytes(3).toString('hex')}`;
      const priceText = `${currency} ${updated.annualPrice.toLocaleString()}`;
      for (const sub of targetSubs) {
        const created = this.emitNotification(state, {
          appId: appIdInput,
          orgId: sub.orgId,
          event: 'config_updated',
          title: 'Subscription Pricing & Bank Details Updated',
          message: `Annual plan fee is now ${priceText}. Bank: ${updated.bankDetails.bankName} · Acct: ${updated.bankDetails.accountNumber} (${updated.bankDetails.accountName}). Open Subscription to view full payment details.`,
          audience: 'org_admin',
          severity: 'info',
          dedupeKey: `config_updated:${appIdInput}:${sub.orgId}:${versionStamp}`,
          createdAt: nowUtc,
        });
        if (created) notifiedCount++;
      }

      this.appendAudit(state, {
        appId: appIdInput,
        orgId: null,
        actorId: session.actorId,
        actorRole: session.role,
        action: 'PLAN_CONFIG_UPDATED',
        summary: `Updated ${existing.appName} annual price to ${priceText} and bank details (${updated.bankDetails.bankName} / ${updated.bankDetails.accountNumber}). Pushed directly to ${notifiedCount} organization(s).`,
        metadata: {
          annualPrice: updated.annualPrice,
          currency,
          bankName: updated.bankDetails.bankName,
          notifiedCount,
          syncedOrgsCount,
        },
        createdAt: nowUtc,
      });

      this.store.writeState(state);
      return {
        config: updated,
        notifiedCount,
        syncedOrgsCount,
      };
    });
  }

  public async syncOrganizations(
    session: UasVerifiedSession,
    appIdInput: string,
    orgs: Array<{ orgId: string; orgName: string }>
  ): Promise<{ syncedCount: number; totalForApp: number }> {
    this.assertSuperAdmin(session);
    if (!isValidUasAppId(appIdInput)) {
      throw new UasHttpError(400, 'Invalid application ID.');
    }
    if (!Array.isArray(orgs)) {
      throw new UasHttpError(400, 'Organizations array is required.');
    }

    return this.store.withLock(() => {
      const nowUtc = this.now();
      const state = this.store.readState();
      const adapter = getUasAdapter(appIdInput);
      let syncedCount = 0;

      for (const org of orgs) {
        const cleanName = String(org?.orgName || '').trim();
        const cleanId = String(org?.orgId || '').trim();
        if (!cleanName) continue;
        const resolved = adapter.resolveOrganization({ orgId: cleanId, orgName: cleanName });
        const subId = makeSubscriptionId(appIdInput, resolved.orgId);
        const existed = Boolean(state.subscriptions[subId]);
        const sub = this.ensureOrgExistsLocked(state, appIdInput, resolved.orgId, resolved.orgName, nowUtc);
        if (!existed) {
          syncedCount++;
        } else if (sub.orgName !== resolved.orgName) {
          sub.orgName = resolved.orgName;
          sub.updatedAt = nowUtc;
        }
      }

      if (syncedCount > 0) {
        this.store.writeState(state);
      }

      const totalForApp = Object.values(state.subscriptions).filter((s) => s.appId === appIdInput).length;
      return { syncedCount, totalForApp };
    });
  }

  public async registerOrganization(
    session: UasVerifiedSession,
    input: { appId: string; orgId: string; orgName: string; registeredAt?: string }
  ): Promise<UasOrganizationSubscription> {
    this.assertSuperAdmin(session);
    if (!isValidUasAppId(input.appId)) {
      throw new UasHttpError(400, 'Invalid application ID.');
    }
    if (!String(input.orgName || '').trim()) {
      throw new UasHttpError(400, 'Organization name is required.');
    }

    return this.store.withLock(() => {
      const nowUtc = this.now();
      const state = this.store.readState();
      const adapter = getUasAdapter(input.appId as UasAppId);
      const resolved = adapter.resolveOrganization({ orgId: input.orgId, orgName: input.orgName });
      const id = makeSubscriptionId(input.appId, resolved.orgId);
      if (state.subscriptions[id]) {
        return state.subscriptions[id];
      }
      const created = createOrgSubscriptionRecord(
        {
          appId: input.appId as UasAppId,
          orgId: resolved.orgId,
          orgName: resolved.orgName,
          registeredAt: input.registeredAt || nowUtc,
        },
        nowUtc
      );
      state.subscriptions[id] = created;
      state.history.unshift({
        id: newId('hist'),
        appId: created.appId,
        appName: created.appName,
        orgId: created.orgId,
        orgName: created.orgName,
        subscriptionId: created.id,
        action: 'ORG_REGISTERED',
        renewalRule: null,
        previousStartDate: null,
        previousExpiryDate: null,
        newStartDate: null,
        newExpiryDate: null,
        amount: null,
        currency: null,
        paymentRequestId: null,
        idempotencyKey: `register:${created.id}`,
        actorId: session.actorId,
        actorRole: session.role,
        reason: 'Organization registered with 15-day registration period.',
        createdAt: nowUtc,
      });
      this.appendAudit(state, {
        appId: created.appId,
        orgId: created.orgId,
        actorId: session.actorId,
        actorRole: session.role,
        action: 'ORG_REGISTERED',
        summary: `Registered ${created.orgName} under ${created.appName}.`,
        createdAt: nowUtc,
      });
      this.store.writeState(state);
      return created;
    });
  }

  public async approvePaymentRequest(
    session: UasVerifiedSession,
    requestId: string,
    payload: { paymentVerified: boolean; note?: string; idempotencyKey?: string }
  ): Promise<{ paymentRequest: UasPaymentRequest; subscription: UasOrganizationSubscription; alreadyProcessed?: boolean }> {
    this.assertSuperAdmin(session);
    if (payload.paymentVerified !== true) {
      throw new UasHttpError(
        400,
        'Super Admin must explicitly confirm independent payment verification before approval.'
      );
    }

    return this.store.withLock(() => {
      const nowUtc = this.now();
      const state = this.store.readState();
      const req = state.paymentRequests[requestId];
      if (!req) {
        throw new UasHttpError(404, 'Payment request not found.');
      }

      const idempotencyKey = (payload.idempotencyKey || `approve:${requestId}`).trim();

      // Prevent duplicate approval cleanly (idempotent replay check vs conflict).
      if (req.status === 'approved') {
        const sub = state.subscriptions[req.subscriptionId];
        if (payload.idempotencyKey && state.usedIdempotencyKeys[idempotencyKey]?.resourceId === requestId) {
          return { paymentRequest: req, subscription: sub, alreadyProcessed: true };
        }
        throw new UasHttpError(409, 'Payment request has already been approved.');
      }
      if (req.status === 'rejected') {
        throw new UasHttpError(409, 'Cannot approve a rejected payment request.');
      }
      if (state.usedIdempotencyKeys[idempotencyKey]) {
        throw new UasHttpError(409, 'Duplicate approval detected for this idempotency key.');
      }

      const sub = this.ensureOrgExistsLocked(state, req.appId, req.orgId, req.orgName, nowUtc);
      const prevComputed = evaluateSubscriptionState(sub, nowUtc);
      const prevStart = sub.startDate;
      const prevExpiry = sub.expiryDate;
      const wasInitial = !sub.expiryDate;

      const renewal = computeRenewalDates(sub, nowUtc);

      sub.startDate = renewal.newStartDate;
      sub.expiryDate = renewal.newExpiryDate;
      sub.gracePeriodEndsAt = renewal.newGracePeriodEndsAt;
      sub.lastRenewedAt = nowUtc;
      sub.lastRenewalRule = renewal.renewalRule;
      sub.totalActivations += 1;
      sub.latestStatus = evaluateSubscriptionState(sub, nowUtc).status;
      sub.updatedAt = nowUtc;

      req.status = 'approved';
      req.reviewedBy = session.actorId;
      req.reviewedAt = nowUtc;
      req.rejectionReason = null;
      req.renewalRuleApplied = renewal.renewalRule;
      req.resultingStartDate = renewal.newStartDate;
      req.resultingExpiryDate = renewal.newExpiryDate;
      req.idempotencyKey = idempotencyKey;

      state.usedIdempotencyKeys[idempotencyKey] = {
        action: 'PAYMENT_APPROVED',
        resourceId: req.id,
        createdAt: nowUtc,
      };

      const historyAction: UasHistoryEntry['action'] = wasInitial
        ? 'SUBSCRIPTION_ACTIVATED'
        : 'SUBSCRIPTION_RENEWED';

      state.history.unshift({
        id: newId('hist'),
        appId: sub.appId,
        appName: sub.appName,
        orgId: sub.orgId,
        orgName: sub.orgName,
        subscriptionId: sub.id,
        action: historyAction,
        renewalRule: renewal.renewalRule,
        previousStartDate: prevStart,
        previousExpiryDate: prevExpiry,
        newStartDate: renewal.newStartDate,
        newExpiryDate: renewal.newExpiryDate,
        amount: req.expectedAmount,
        currency: req.currency,
        paymentRequestId: req.id,
        idempotencyKey,
        actorId: session.actorId,
        actorRole: session.role,
        reason: payload.note?.trim().slice(0, 400) || `Approved transfer Ref: ${req.transactionReference}`,
        createdAt: nowUtc,
      });

      if (prevComputed.adminRestricted) {
        state.history.unshift({
          id: newId('hist'),
          appId: sub.appId,
          appName: sub.appName,
          orgId: sub.orgId,
          orgName: sub.orgName,
          subscriptionId: sub.id,
          action: 'ADMIN_RESTORED',
          renewalRule: renewal.renewalRule,
          previousStartDate: prevStart,
          previousExpiryDate: prevExpiry,
          newStartDate: renewal.newStartDate,
          newExpiryDate: renewal.newExpiryDate,
          amount: null,
          currency: null,
          paymentRequestId: req.id,
          idempotencyKey: `restore:${req.id}`,
          actorId: session.actorId,
          actorRole: session.role,
          reason: 'Administrator access restored after Super Admin approval.',
          createdAt: nowUtc,
        });
      }

      this.emitNotification(state, {
        appId: sub.appId,
        orgId: sub.orgId,
        event: 'payment_approved',
        title: 'Payment Approved',
        message: `Transfer Ref ${req.transactionReference} (${req.currency} ${req.expectedAmount.toLocaleString()}) was verified and approved by Super Admin.`,
        audience: 'both',
        severity: 'success',
        dedupeKey: `payment_approved:${req.id}`,
        createdAt: nowUtc,
      });

      this.emitNotification(state, {
        appId: sub.appId,
        orgId: sub.orgId,
        event: wasInitial ? 'subscription_activated' : 'subscription_renewed',
        title: wasInitial ? 'Annual Subscription Activated' : 'Annual Subscription Renewed',
        message: `${sub.orgName} (${sub.appName}) is active until ${renewal.newExpiryDate.slice(0, 10)} UTC (rule: ${renewal.renewalRule}).`,
        audience: 'both',
        severity: 'success',
        dedupeKey: `${wasInitial ? 'activated' : 'renewed'}:${req.id}`,
        createdAt: nowUtc,
      });

      this.appendAudit(state, {
        appId: sub.appId,
        orgId: sub.orgId,
        actorId: session.actorId,
        actorRole: session.role,
        action: wasInitial ? 'PAYMENT_APPROVED_ACTIVATED' : 'PAYMENT_APPROVED_RENEWED',
        summary: `Approved ${req.id} for ${sub.orgName}; expiry set to ${renewal.newExpiryDate.slice(0, 10)} UTC (${renewal.renewalRule}).`,
        metadata: {
          requestId: req.id,
          amount: req.expectedAmount,
          currency: req.currency,
          renewalRule: renewal.renewalRule,
          newExpiryDate: renewal.newExpiryDate,
        },
        createdAt: nowUtc,
      });

      this.store.writeState(state);
      return { paymentRequest: req, subscription: sub };
    });
  }

  public async rejectPaymentRequest(
    session: UasVerifiedSession,
    requestId: string,
    payload: { reason: string }
  ): Promise<UasPaymentRequest> {
    this.assertSuperAdmin(session);
    const reason = String(payload.reason || '').trim();
    if (reason.length < 3) {
      throw new UasHttpError(400, 'A rejection reason (at least 3 characters) is required.');
    }

    return this.store.withLock(() => {
      const nowUtc = this.now();
      const state = this.store.readState();
      const req = state.paymentRequests[requestId];
      if (!req) {
        throw new UasHttpError(404, 'Payment request not found.');
      }
      if (req.status === 'approved') {
        throw new UasHttpError(409, 'Cannot reject an already approved payment request.');
      }
      if (req.status === 'rejected') {
        throw new UasHttpError(409, 'Payment request is already rejected.');
      }

      req.status = 'rejected';
      req.reviewedBy = session.actorId;
      req.reviewedAt = nowUtc;
      req.rejectionReason = reason.slice(0, 500);

      state.history.unshift({
        id: newId('hist'),
        appId: req.appId,
        appName: req.appName,
        orgId: req.orgId,
        orgName: req.orgName,
        subscriptionId: req.subscriptionId,
        action: 'PAYMENT_REJECTED',
        renewalRule: null,
        previousStartDate: null,
        previousExpiryDate: null,
        newStartDate: null,
        newExpiryDate: null,
        amount: req.expectedAmount,
        currency: req.currency,
        paymentRequestId: req.id,
        idempotencyKey: `reject:${req.id}`,
        actorId: session.actorId,
        actorRole: session.role,
        reason: req.rejectionReason,
        createdAt: nowUtc,
      });

      this.emitNotification(state, {
        appId: req.appId,
        orgId: req.orgId,
        event: 'payment_rejected',
        title: 'Payment Request Rejected',
        message: `Transfer Ref ${req.transactionReference} was rejected: ${req.rejectionReason}`,
        audience: 'both',
        severity: 'critical',
        dedupeKey: `payment_rejected:${req.id}`,
        createdAt: nowUtc,
      });

      this.appendAudit(state, {
        appId: req.appId,
        orgId: req.orgId,
        actorId: session.actorId,
        actorRole: session.role,
        action: 'PAYMENT_REJECTED',
        summary: `Rejected ${req.id} for ${req.orgName}: ${req.rejectionReason}`,
        metadata: { requestId: req.id },
        createdAt: nowUtc,
      });

      this.store.writeState(state);
      return req;
    });
  }

  public async renewSubscriptionDirect(
    session: UasVerifiedSession,
    appIdInput: string,
    orgIdInput: string,
    payload: { idempotencyKey: string; note?: string }
  ) {
    this.assertSuperAdmin(session);
    if (!isValidUasAppId(appIdInput)) {
      throw new UasHttpError(400, 'Unsupported application ID.');
    }
    const idempotencyKey = String(payload.idempotencyKey || '').trim();
    if (idempotencyKey.length < 4) {
      throw new UasHttpError(400, 'A unique idempotencyKey is required for renewal.');
    }

    return this.store.withLock(() => {
      const nowUtc = this.now();
      const state = this.store.readState();
      if (state.usedIdempotencyKeys[idempotencyKey]) {
        throw new UasHttpError(409, 'Duplicate renewal prevented: idempotency key already used.');
      }

      const subId = makeSubscriptionId(appIdInput, orgIdInput);
      const sub = state.subscriptions[subId];
      if (!sub) {
        throw new UasHttpError(404, 'Organization subscription not found.');
      }

      const config = state.configs[appIdInput];
      const prevComputed = evaluateSubscriptionState(sub, nowUtc);
      const prevStart = sub.startDate;
      const prevExpiry = sub.expiryDate;
      const wasInitial = !sub.expiryDate;
      const renewal = computeRenewalDates(sub, nowUtc);

      sub.startDate = renewal.newStartDate;
      sub.expiryDate = renewal.newExpiryDate;
      sub.gracePeriodEndsAt = renewal.newGracePeriodEndsAt;
      sub.lastRenewedAt = nowUtc;
      sub.lastRenewalRule = renewal.renewalRule;
      sub.totalActivations += 1;
      sub.latestStatus = evaluateSubscriptionState(sub, nowUtc).status;
      sub.updatedAt = nowUtc;

      state.usedIdempotencyKeys[idempotencyKey] = {
        action: 'DIRECT_RENEWAL',
        resourceId: sub.id,
        createdAt: nowUtc,
      };

      state.history.unshift({
        id: newId('hist'),
        appId: sub.appId,
        appName: sub.appName,
        orgId: sub.orgId,
        orgName: sub.orgName,
        subscriptionId: sub.id,
        action: wasInitial ? 'SUBSCRIPTION_ACTIVATED' : 'SUBSCRIPTION_RENEWED',
        renewalRule: renewal.renewalRule,
        previousStartDate: prevStart,
        previousExpiryDate: prevExpiry,
        newStartDate: renewal.newStartDate,
        newExpiryDate: renewal.newExpiryDate,
        amount: config.annualPrice,
        currency: config.currency,
        paymentRequestId: null,
        idempotencyKey,
        actorId: session.actorId,
        actorRole: session.role,
        reason: payload.note?.trim().slice(0, 400) || 'Manual Super Admin activation/renewal.',
        createdAt: nowUtc,
      });

      if (prevComputed.adminRestricted) {
        state.history.unshift({
          id: newId('hist'),
          appId: sub.appId,
          appName: sub.appName,
          orgId: sub.orgId,
          orgName: sub.orgName,
          subscriptionId: sub.id,
          action: 'ADMIN_RESTORED',
          renewalRule: renewal.renewalRule,
          previousStartDate: prevStart,
          previousExpiryDate: prevExpiry,
          newStartDate: renewal.newStartDate,
          newExpiryDate: renewal.newExpiryDate,
          amount: null,
          currency: null,
          paymentRequestId: null,
          idempotencyKey: `restore:${idempotencyKey}`,
          actorId: session.actorId,
          actorRole: session.role,
          reason: 'Administrator access restored following Super Admin renewal.',
          createdAt: nowUtc,
        });
      }

      this.emitNotification(state, {
        appId: sub.appId,
        orgId: sub.orgId,
        event: wasInitial ? 'subscription_activated' : 'subscription_renewed',
        title: wasInitial ? 'Annual Subscription Activated' : 'Annual Subscription Renewed',
        message: `${sub.orgName} (${sub.appName}) is active until ${renewal.newExpiryDate.slice(0, 10)} UTC (rule: ${renewal.renewalRule}).`,
        audience: 'both',
        severity: 'success',
        dedupeKey: `${wasInitial ? 'activated' : 'renewed'}:${idempotencyKey}`,
        createdAt: nowUtc,
      });

      this.appendAudit(state, {
        appId: sub.appId,
        orgId: sub.orgId,
        actorId: session.actorId,
        actorRole: session.role,
        action: wasInitial ? 'SUBSCRIPTION_ACTIVATED_MANUAL' : 'SUBSCRIPTION_RENEWED_MANUAL',
        summary: `Renewed ${sub.orgName} until ${renewal.newExpiryDate.slice(0, 10)} UTC (${renewal.renewalRule}).`,
        metadata: {
          renewalRule: renewal.renewalRule,
          idempotencyKey,
          newExpiryDate: renewal.newExpiryDate,
        },
        createdAt: nowUtc,
      });

      this.store.writeState(state);
      return {
        subscription: sub,
        renewalRule: renewal.renewalRule,
        newStartDate: renewal.newStartDate,
        newExpiryDate: renewal.newExpiryDate,
      };
    });
  }
}
