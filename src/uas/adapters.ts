import {
  UasAppAdapter,
  UasAppId,
  UasComputedAccess,
  UasNotificationEvent,
} from './types';

export const ALL_UAS_NOTIFICATION_EVENTS: UasNotificationEvent[] = [
  'subscription_activated',
  'expiry_approaching',
  'subscription_expired',
  'grace_period_started',
  'grace_period_ending',
  'admin_access_restricted',
  'payment_request_submitted',
  'payment_approved',
  'payment_rejected',
  'subscription_renewed',
  'config_updated',
];

function sanitizeOrgId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'default-org';
}

function buildRestrictionMapper(appName: string, adminRoles: string[]) {
  return (computed: UasComputedAccess, role: string) => {
    const normalizedRole = role.trim().toLowerCase();
    const isOrgAdmin = adminRoles.includes(normalizedRole);

    if (!isOrgAdmin) {
      // Ordinary authorized users and Super Admin are NEVER blocked by org subscription expiry.
      return {
        restricted: false,
        redirectToRecovery: false,
        preserveData: true as const,
        reason: null,
      };
    }

    if (computed.adminRestricted) {
      const reason = computed.expiryDate
        ? `Your ${appName} annual subscription and 15-day grace period have expired. Administrator access is restricted until Super Admin renews your subscription.`
        : `Your 15-day registration period for ${appName} has ended. Please submit manual bank payment for Super Admin activation.`;

      return {
        restricted: true,
        redirectToRecovery: true,
        preserveData: true as const,
        reason,
      };
    }

    return {
      restricted: false,
      redirectToRecovery: false,
      preserveData: true as const,
      reason: null,
    };
  };
}

export const UAS_APP_ADAPTERS: Record<UasAppId, UasAppAdapter> = {
  m2_hotels: {
    appId: 'm2_hotels',
    appName: 'M2 Hotels',
    workspaceIntegrated: true,
    integrationNote: 'Fully integrated into M2 Hotel Services workspace (Manager, Reception, Guest, and Super Admin portals).',
    adminRoles: ['manager'],
    ordinaryUserRoles: ['reception', 'guest', 'user'],
    defaultAnnualPrice: 250000,
    defaultCurrency: 'NGN',
    resolveOrganization: ({ orgId, orgName }) => {
      const resolvedName = (orgName || 'M2 Hotel Branch').trim();
      const resolvedId = sanitizeOrgId(orgId || resolvedName);
      return { orgId: resolvedId, orgName: resolvedName };
    },
    mapAccessRestrictions: buildRestrictionMapper('M2 Hotels', ['manager']),
    notificationEvents: ALL_UAS_NOTIFICATION_EVENTS,
  },
  m2_schools: {
    appId: 'm2_schools',
    appName: 'M2 Schools',
    workspaceIntegrated: false,
    integrationNote: 'Adapter ready in shared engine. Source code for M2 Schools is not present in this workspace.',
    adminRoles: ['school_admin', 'manager', 'principal'],
    ordinaryUserRoles: ['teacher', 'student', 'parent', 'staff', 'user'],
    defaultAnnualPrice: 200000,
    defaultCurrency: 'NGN',
    resolveOrganization: ({ orgId, orgName }) => {
      const resolvedName = (orgName || 'M2 School').trim();
      const resolvedId = sanitizeOrgId(orgId || resolvedName);
      return { orgId: resolvedId, orgName: resolvedName };
    },
    mapAccessRestrictions: buildRestrictionMapper('M2 Schools', ['school_admin', 'manager', 'principal']),
    notificationEvents: ALL_UAS_NOTIFICATION_EVENTS,
  },
  m2_ledgerbook: {
    appId: 'm2_ledgerbook',
    appName: 'M2 LedgerBook',
    workspaceIntegrated: false,
    integrationNote: 'Adapter ready in shared engine. Source code for M2 LedgerBook is not present in this workspace.',
    adminRoles: ['team_admin', 'org_admin', 'manager'],
    ordinaryUserRoles: ['accountant', 'cashier', 'clerk', 'staff', 'user'],
    defaultAnnualPrice: 180000,
    defaultCurrency: 'NGN',
    resolveOrganization: ({ orgId, orgName }) => {
      const resolvedName = (orgName || 'M2 LedgerBook Organization').trim();
      const resolvedId = sanitizeOrgId(orgId || resolvedName);
      return { orgId: resolvedId, orgName: resolvedName };
    },
    mapAccessRestrictions: buildRestrictionMapper('M2 LedgerBook', ['team_admin', 'org_admin', 'manager']),
    notificationEvents: ALL_UAS_NOTIFICATION_EVENTS,
  },
};

export const UAS_APP_IDS: UasAppId[] = ['m2_hotels', 'm2_schools', 'm2_ledgerbook'];

export function isValidUasAppId(value: string): value is UasAppId {
  return value === 'm2_hotels' || value === 'm2_schools' || value === 'm2_ledgerbook';
}

export function getUasAdapter(appId: UasAppId): UasAppAdapter {
  const adapter = UAS_APP_ADAPTERS[appId];
  if (!adapter) {
    throw new Error(`Unsupported UAS application adapter: ${appId}`);
  }
  return adapter;
}

export function isOrgAdminRole(appId: UasAppId, role: string): boolean {
  const adapter = getUasAdapter(appId);
  return adapter.adminRoles.includes(role.trim().toLowerCase());
}

export function isOrdinaryUserRole(appId: UasAppId, role: string): boolean {
  const adapter = getUasAdapter(appId);
  return adapter.ordinaryUserRoles.includes(role.trim().toLowerCase());
}

export function isSuperAdminRole(role: string): boolean {
  const normalized = role.trim().toLowerCase();
  return normalized === 'super_admin' || normalized === 'admin';
}
