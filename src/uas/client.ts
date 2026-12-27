import {
  UasAdminOverviewResponse,
  UasAppId,
  UasBankDetails,
  UasCurrencyCode,
  UasNotification,
  UasPaymentRequest,
  UasPlanConfig,
  UasReceiptMimeType,
  UasRoleSummaryResponse,
} from './types';

export const ALLOWED_RECEIPT_MIME_TYPES: UasReceiptMimeType[] = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
];

export const MAX_RECEIPT_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

// Token lives strictly in JS memory (never localStorage or URL query string).
let inMemorySessionToken: string | null = null;

export function setUasSessionToken(token: string | null): void {
  inMemorySessionToken = token;
}

export function getUasSessionToken(): string | null {
  return inMemorySessionToken;
}

async function uasFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers || {});
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemorySessionToken) {
    headers.set('Authorization', `Bearer ${inMemorySessionToken}`);
  }

  const res = await fetch(path, {
    ...init,
    headers,
    credentials: 'same-origin',
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const payload = await res.json();
      if (payload && typeof payload.error === 'string') {
        message = payload.error;
      }
    } catch {
      // ignore non-JSON body
    }
    const err = new Error(message) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }

  return res.json() as Promise<T>;
}

export interface SessionExchangeInput {
  firebaseIdToken?: string;
  portal: 'super_admin' | 'manager' | 'reception' | 'user';
  appId?: UasAppId;
  orgId?: string;
  orgName?: string;
  actorId?: string;
  actorName?: string;
}

export interface SessionExchangeResponse {
  token: string;
  role: 'SUPER_ADMIN' | 'manager' | 'reception' | 'user';
  appId: UasAppId;
  orgId: string | null;
  actorId: string;
  expiresAt: string;
  authMode: 'firebase_verified' | 'm2_portal_scoped';
}

export async function createUasSession(
  input: SessionExchangeInput
): Promise<SessionExchangeResponse> {
  const result = await uasFetch<SessionExchangeResponse>('/api/uas/auth/session', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  setUasSessionToken(result.token);
  return result;
}

export async function fetchMySubscriptionSummary(
  includeBank = false
): Promise<UasRoleSummaryResponse> {
  const qs = includeBank ? '?includeBank=1' : '';
  return uasFetch<UasRoleSummaryResponse>(`/api/uas/me/subscription${qs}`);
}

export interface ProtectedBankDetailsResponse {
  bankDetails: UasBankDetails;
  annualPrice: number;
  currency: UasCurrencyCode;
  bankConfigured?: boolean;
  supportContactName?: string;
  supportContactEmail?: string;
  supportContactPhone?: string;
  updatedAt?: string;
}

export async function fetchProtectedBankDetails(
  appId?: UasAppId,
  orgId?: string
): Promise<ProtectedBankDetailsResponse> {
  const params = new URLSearchParams();
  if (appId) params.set('appId', appId);
  if (orgId) params.set('orgId', orgId);
  const qs = params.toString() ? `?${params.toString()}` : '';
  return uasFetch<ProtectedBankDetailsResponse>(`/api/uas/me/bank-details${qs}`);
}

export async function fetchMyPaymentRequests(): Promise<{ requests: UasPaymentRequest[] }> {
  return uasFetch('/api/uas/payments/mine');
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read receipt file'));
    reader.readAsDataURL(file);
  });
}

export async function submitPaymentRequest(params: {
  transactionReference: string;
  paymentDate: string;
  file: File;
  notes?: string;
}): Promise<{ paymentRequest: UasPaymentRequest }> {
  if (!ALLOWED_RECEIPT_MIME_TYPES.includes(params.file.type as UasReceiptMimeType)) {
    throw new Error('Only PNG, JPEG, WebP images or PDF receipts are allowed.');
  }
  if (params.file.size <= 0 || params.file.size > MAX_RECEIPT_SIZE_BYTES) {
    throw new Error('Receipt file must be non-empty and no larger than 5 MB.');
  }
  const receiptBase64 = await fileToBase64(params.file);
  return uasFetch('/api/uas/payments', {
    method: 'POST',
    body: JSON.stringify({
      transactionReference: params.transactionReference.trim(),
      paymentDate: params.paymentDate,
      notes: params.notes?.trim() || undefined,
      receipt: {
        fileName: params.file.name,
        mimeType: params.file.type,
        dataBase64: receiptBase64,
      },
    }),
  });
}

export async function fetchAuthorizedReceiptBlobUrl(receiptId: string): Promise<{
  blobUrl: string;
  mimeType: string;
}> {
  const headers = new Headers();
  if (inMemorySessionToken) {
    headers.set('Authorization', `Bearer ${inMemorySessionToken}`);
  }
  const res = await fetch(`/api/uas/receipts/${encodeURIComponent(receiptId)}`, {
    method: 'GET',
    headers,
    credentials: 'same-origin',
  });
  if (!res.ok) {
    throw new Error(`Unable to load receipt preview (${res.status})`);
  }
  const blob = await res.blob();
  return {
    blobUrl: URL.createObjectURL(blob),
    mimeType: res.headers.get('Content-Type') || blob.type || 'application/octet-stream',
  };
}

export async function fetchUasNotifications(): Promise<{ notifications: UasNotification[] }> {
  return uasFetch('/api/uas/notifications');
}

export async function markUasNotificationRead(notificationId: string): Promise<void> {
  await uasFetch(`/api/uas/notifications/${encodeURIComponent(notificationId)}/read`, {
    method: 'POST',
  });
}

export async function fetchAdminOverview(filters?: {
  appId?: string;
  status?: string;
  search?: string;
}): Promise<UasAdminOverviewResponse> {
  const params = new URLSearchParams();
  if (filters?.appId && filters.appId !== 'all') params.set('appId', filters.appId);
  if (filters?.status && filters.status !== 'all') params.set('status', filters.status);
  if (filters?.search?.trim()) params.set('search', filters.search.trim());
  const qs = params.toString() ? `?${params.toString()}` : '';
  return uasFetch<UasAdminOverviewResponse>(`/api/uas/admin/overview${qs}`);
}

export interface UpdatePlanConfigResponse {
  config: UasPlanConfig;
  notifiedCount?: number;
  syncedOrgsCount?: number;
}

export async function updateAppPlanConfig(
  appId: UasAppId,
  payload: {
    annualPrice: number;
    currency: UasCurrencyCode;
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
): Promise<UpdatePlanConfigResponse> {
  return uasFetch<UpdatePlanConfigResponse>(`/api/uas/admin/config/${encodeURIComponent(appId)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function syncOrganizationsToUas(
  appId: UasAppId,
  orgs: Array<{ orgId: string; orgName: string }>
): Promise<{ syncedCount: number; totalForApp: number }> {
  return uasFetch('/api/uas/admin/organizations/sync', {
    method: 'POST',
    body: JSON.stringify({ appId, orgs }),
  });
}

export async function registerOrganizationSubscription(payload: {
  appId: UasAppId;
  orgId: string;
  orgName: string;
}): Promise<{ subscription: unknown }> {
  return uasFetch('/api/uas/admin/organizations/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function approvePaymentRequest(
  requestId: string,
  payload: { paymentVerified: boolean; note?: string; idempotencyKey: string }
): Promise<{ paymentRequest: UasPaymentRequest; alreadyProcessed?: boolean }> {
  return uasFetch(`/api/uas/admin/payments/${encodeURIComponent(requestId)}/approve`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function rejectPaymentRequest(
  requestId: string,
  payload: { reason: string }
): Promise<{ paymentRequest: UasPaymentRequest }> {
  return uasFetch(`/api/uas/admin/payments/${encodeURIComponent(requestId)}/reject`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function renewOrganizationSubscription(
  appId: UasAppId,
  orgId: string,
  payload: { idempotencyKey: string; note?: string }
): Promise<{ subscription: unknown; renewalRule: string; newStartDate: string; newExpiryDate: string }> {
  return uasFetch(
    `/api/uas/admin/subscriptions/${encodeURIComponent(appId)}/${encodeURIComponent(orgId)}/renew`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}
