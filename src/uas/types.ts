export type UasAppId = 'm2_hotels' | 'm2_schools' | 'm2_ledgerbook';

export type UasSubscriptionStatus =
  | 'registration_period'
  | 'active'
  | 'expiring_soon'
  | 'grace_period'
  | 'restricted';

export type UasPaymentRequestStatus = 'pending' | 'approved' | 'rejected';

export type UasRenewalRule =
  | 'initial_activation'
  | 'early_renewal'
  | 'grace_renewal'
  | 'post_grace_renewal';

export type UasBadgeTone = 'green' | 'amber' | 'red';

export type UasCurrencyCode = 'NGN' | 'USD' | 'EUR' | 'GBP';

export type UasNotificationEvent =
  | 'subscription_activated'
  | 'expiry_approaching'
  | 'subscription_expired'
  | 'grace_period_started'
  | 'grace_period_ending'
  | 'admin_access_restricted'
  | 'payment_request_submitted'
  | 'payment_approved'
  | 'payment_rejected'
  | 'subscription_renewed'
  | 'config_updated';

export type UasReceiptMimeType =
  | 'image/png'
  | 'image/jpeg'
  | 'image/webp'
  | 'application/pdf';

export interface UasBankDetails {
  bankName: string;
  accountName: string;
  accountNumber: string;
  branchOrSwift?: string;
  paymentInstructions?: string;
  updatedAt: string;
  updatedBy: string;
}

export interface UasPlanConfig {
  appId: UasAppId;
  appName: string;
  planName: 'Annual Subscription';
  durationMonths: 12;
  unlimitedUsers: true;
  registrationPeriodDays: 15;
  gracePeriodDays: 15;
  annualPrice: number;
  currency: UasCurrencyCode;
  bankDetails: UasBankDetails;
  supportContactName: string;
  supportContactEmail: string;
  supportContactPhone: string;
  updatedAt: string;
  updatedBy: string;
}

export interface UasOrganizationSubscription {
  id: string; // `${appId}__${orgId}`
  appId: UasAppId;
  appName: string;
  orgId: string;
  orgName: string;
  planName: 'Annual Subscription';
  durationMonths: 12;
  unlimitedUsers: true;
  registeredAt: string; // UTC ISO
  registrationPeriodEndsAt: string; // registeredAt + 15 calendar days UTC
  startDate: string | null; // Current paid term start UTC ISO
  expiryDate: string | null; // Current paid term expiry UTC ISO
  gracePeriodEndsAt: string | null; // expiryDate + 15 calendar days UTC
  lastRenewedAt: string | null;
  lastRenewalRule: UasRenewalRule | null;
  totalActivations: number;
  latestStatus: UasSubscriptionStatus;
  updatedAt: string;
}

export interface UasReceiptMetadata {
  id: string;
  appId: UasAppId;
  orgId: string;
  paymentRequestId: string;
  originalFileName: string;
  storedFileName: string;
  mimeType: UasReceiptMimeType;
  sizeBytes: number;
  sha256: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface UasPaymentRequest {
  id: string;
  appId: UasAppId;
  appName: string;
  orgId: string;
  orgName: string;
  subscriptionId: string;
  expectedAmount: number; // Stamped exclusively by server from UasPlanConfig
  currency: UasCurrencyCode; // Stamped exclusively by server from UasPlanConfig
  transactionReference: string;
  paymentDate: string; // YYYY-MM-DD or UTC ISO
  receiptId: string;
  receiptFileName: string;
  receiptMimeType: UasReceiptMimeType;
  receiptSizeBytes: number;
  status: UasPaymentRequestStatus;
  submittedBy: string;
  submittedByRole: string;
  submittedAt: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
  notes?: string;
  renewalRuleApplied: UasRenewalRule | null;
  resultingStartDate: string | null;
  resultingExpiryDate: string | null;
  idempotencyKey?: string | null;
}

export interface UasHistoryEntry {
  id: string;
  appId: UasAppId;
  appName: string;
  orgId: string;
  orgName: string;
  subscriptionId: string;
  action:
    | 'ORG_REGISTERED'
    | 'SUBSCRIPTION_ACTIVATED'
    | 'SUBSCRIPTION_RENEWED'
    | 'PAYMENT_REJECTED'
    | 'ADMIN_RESTRICTED'
    | 'ADMIN_RESTORED';
  renewalRule: UasRenewalRule | null;
  previousStartDate: string | null;
  previousExpiryDate: string | null;
  newStartDate: string | null;
  newExpiryDate: string | null;
  amount: number | null;
  currency: UasCurrencyCode | null;
  paymentRequestId: string | null;
  idempotencyKey: string | null;
  actorId: string;
  actorRole: string;
  reason?: string;
  createdAt: string;
}

export interface UasAuditLog {
  id: string;
  appId: UasAppId | 'all';
  orgId: string | null;
  actorId: string;
  actorRole: string;
  action: string;
  summary: string;
  metadata?: Record<string, string | number | boolean | null>;
  createdAt: string;
}

export interface UasNotification {
  id: string;
  appId: UasAppId;
  orgId: string;
  event: UasNotificationEvent;
  title: string;
  message: string;
  audience: 'org_admin' | 'super_admin' | 'both';
  severity: 'info' | 'warning' | 'critical' | 'success';
  dedupeKey: string;
  readBy: string[];
  createdAt: string;
}

export interface UasComputedAccess {
  appId: UasAppId;
  orgId: string;
  orgName: string;
  appName: string;
  status: UasSubscriptionStatus;
  badgeTone: UasBadgeTone;
  statusLabel: string;
  registeredAt: string;
  registrationPeriodEndsAt: string;
  startDate: string | null;
  expiryDate: string | null;
  gracePeriodEndsAt: string | null;
  daysRemaining: number; // Days left in current active phase (reg / active / grace)
  registrationDaysRemaining: number;
  graceDaysRemaining: number;
  isRegistrationPeriod: boolean;
  isGracePeriod: boolean;
  isExpiringSoon: boolean;
  adminRestricted: boolean;
  ordinaryUsersAllowed: true;
  requiresRecoveryPortal: boolean;
  shouldWarnExpiry: boolean;
  shouldWarnGraceEnding: boolean;
}

export interface UasAppAdapter {
  appId: UasAppId;
  appName: string;
  workspaceIntegrated: boolean;
  integrationNote: string;
  adminRoles: string[];
  ordinaryUserRoles: string[];
  defaultAnnualPrice: number;
  defaultCurrency: UasCurrencyCode;
  resolveOrganization: (input: { orgId?: string; orgName?: string }) => {
    orgId: string;
    orgName: string;
  };
  mapAccessRestrictions: (computed: UasComputedAccess, role: string) => {
    restricted: boolean;
    redirectToRecovery: boolean;
    preserveData: true;
    reason: string | null;
  };
  notificationEvents: UasNotificationEvent[];
}

export interface UasDatabaseState {
  schemaVersion: number;
  migratedAt: string;
  configs: Record<UasAppId, UasPlanConfig>;
  subscriptions: Record<string, UasOrganizationSubscription>;
  paymentRequests: Record<string, UasPaymentRequest>;
  receipts: Record<string, UasReceiptMetadata>;
  history: UasHistoryEntry[];
  auditLogs: UasAuditLog[];
  notifications: UasNotification[];
  usedIdempotencyKeys: Record<string, { action: string; resourceId: string; createdAt: string }>;
}

export interface UasRoleSummaryResponse {
  access: UasComputedAccess;
  plan: {
    appId: UasAppId;
    appName: string;
    planName: 'Annual Subscription';
    durationMonths: 12;
    unlimitedUsers: true;
    annualPrice: number;
    currency: UasCurrencyCode;
    supportContactName: string;
    supportContactEmail: string;
    supportContactPhone: string;
    bankConfigured?: boolean;
    updatedAt?: string;
  };
  pendingRequestCount: number;
  latestPaymentRequest: UasPaymentRequest | null;
  bankDetails?: UasBankDetails; // Returned ONLY when explicitly requested by authorized org admin on payment/recovery page
  restriction: {
    restricted: boolean;
    redirectToRecovery: boolean;
    preserveData: true;
    reason: string | null;
  };
}

export interface UasAdminOverviewResponse {
  schemaVersion: number;
  configs: UasPlanConfig[];
  subscriptions: Array<
    UasOrganizationSubscription & {
      computed: UasComputedAccess;
      pendingPaymentCount: number;
    }
  >;
  paymentRequests: UasPaymentRequest[];
  history: UasHistoryEntry[];
  auditLogs: UasAuditLog[];
  notifications: UasNotification[];
  adapters: Array<{
    appId: UasAppId;
    appName: string;
    workspaceIntegrated: boolean;
    integrationNote: string;
    adminRoles: string[];
    ordinaryUserRoles: string[];
  }>;
}
