import { UAS_APP_ADAPTERS, UAS_APP_IDS } from './adapters';
import {
  UAS_ANNUAL_MONTHS,
  UAS_GRACE_PERIOD_DAYS,
  UAS_REGISTRATION_PERIOD_DAYS,
  addCalendarDaysUTC,
  evaluateSubscriptionState,
  makeSubscriptionId,
  toUtcIso,
} from './dateEngine';
import {
  UasAppId,
  UasDatabaseState,
  UasOrganizationSubscription,
  UasPlanConfig,
} from './types';

export const UAS_SCHEMA_VERSION = 1;

export interface SeedOrgInput {
  appId: UasAppId;
  orgId: string;
  orgName: string;
  registeredAt?: string;
}

/**
 * Default M2 Hotels organizations aligned with INITIAL_BRANCHES in src/data/initialData.ts.
 */
export const DEFAULT_M2_HOTELS_ORGS: SeedOrgInput[] = [
  { appId: 'm2_hotels', orgId: 'br-1', orgName: 'M2 Grand Victoria (Lagos Island)' },
  { appId: 'm2_hotels', orgId: 'br-2', orgName: 'M2 Diplomatic Vista (Abuja)' },
  { appId: 'm2_hotels', orgId: 'br-3', orgName: 'M2 Waterfront Towers (Port Harcourt)' },
  { appId: 'm2_hotels', orgId: 'br-4', orgName: 'M2 Central Palms (Ikeja GRA)' },
];

export function createDefaultPlanConfig(appId: UasAppId, nowUtc: string): UasPlanConfig {
  const adapter = UAS_APP_ADAPTERS[appId];
  return {
    appId,
    appName: adapter.appName,
    planName: 'Annual Subscription',
    durationMonths: UAS_ANNUAL_MONTHS,
    unlimitedUsers: true,
    registrationPeriodDays: UAS_REGISTRATION_PERIOD_DAYS,
    gracePeriodDays: UAS_GRACE_PERIOD_DAYS,
    annualPrice: adapter.defaultAnnualPrice,
    currency: adapter.defaultCurrency,
    bankDetails: {
      bankName: 'Configure Bank Name (Super Admin)',
      accountName: 'M2 Universal Subscriptions',
      accountNumber: '0000000000',
      branchOrSwift: '',
      paymentInstructions: 'Transfer the exact annual fee and upload your receipt with the bank transaction reference.',
      updatedAt: nowUtc,
      updatedBy: 'system_migration',
    },
    supportContactName: 'M2 Super Admin Desk',
    supportContactEmail: 'm2premium.bus@gmail.com',
    supportContactPhone: '+234 800 000 0000',
    updatedAt: nowUtc,
    updatedBy: 'system_migration',
  };
}

export function createOrgSubscriptionRecord(
  input: SeedOrgInput,
  nowUtc: string
): UasOrganizationSubscription {
  const adapter = UAS_APP_ADAPTERS[input.appId];
  const resolved = adapter.resolveOrganization({ orgId: input.orgId, orgName: input.orgName });
  const registeredAt = toUtcIso(input.registeredAt || nowUtc);
  const registrationPeriodEndsAt = addCalendarDaysUTC(
    registeredAt,
    UAS_REGISTRATION_PERIOD_DAYS
  );
  const id = makeSubscriptionId(input.appId, resolved.orgId);

  const base: UasOrganizationSubscription = {
    id,
    appId: input.appId,
    appName: adapter.appName,
    orgId: resolved.orgId,
    orgName: resolved.orgName,
    planName: 'Annual Subscription',
    durationMonths: UAS_ANNUAL_MONTHS,
    unlimitedUsers: true,
    registeredAt,
    registrationPeriodEndsAt,
    startDate: null,
    expiryDate: null,
    gracePeriodEndsAt: null,
    lastRenewedAt: null,
    lastRenewalRule: null,
    totalActivations: 0,
    latestStatus: 'registration_period',
    updatedAt: nowUtc,
  };

  const computed = evaluateSubscriptionState(base, nowUtc);
  return { ...base, latestStatus: computed.status };
}

export function createEmptyUasState(nowUtc: string = new Date().toISOString()): UasDatabaseState {
  const configs = {} as Record<UasAppId, UasPlanConfig>;
  for (const appId of UAS_APP_IDS) {
    configs[appId] = createDefaultPlanConfig(appId, nowUtc);
  }
  return {
    schemaVersion: 0,
    migratedAt: nowUtc,
    configs,
    subscriptions: {},
    paymentRequests: {},
    receipts: {},
    history: [],
    auditLogs: [],
    notifications: [],
    usedIdempotencyKeys: {},
  };
}

export interface MigrationReport {
  previousVersion: number;
  currentVersion: number;
  seededConfigs: number;
  seededSubscriptions: number;
  migratedAt: string;
}

/**
 * Idempotent schema migration that guarantees all application configurations and
 * default M2 Hotels organization subscriptions exist without overwriting live data.
 */
export function runUasMigrations(
  existing: Partial<UasDatabaseState> | null | undefined,
  nowUtc: string = new Date().toISOString(),
  additionalSeedOrgs: SeedOrgInput[] = []
): { state: UasDatabaseState; report: MigrationReport } {
  const previousVersion = existing?.schemaVersion ?? 0;
  const base = createEmptyUasState(nowUtc);

  const state: UasDatabaseState = {
    schemaVersion: UAS_SCHEMA_VERSION,
    migratedAt: nowUtc,
    configs: { ...base.configs, ...(existing?.configs || {}) },
    subscriptions: { ...(existing?.subscriptions || {}) },
    paymentRequests: { ...(existing?.paymentRequests || {}) },
    receipts: { ...(existing?.receipts || {}) },
    history: Array.isArray(existing?.history) ? [...existing.history] : [],
    auditLogs: Array.isArray(existing?.auditLogs) ? [...existing.auditLogs] : [],
    notifications: Array.isArray(existing?.notifications) ? [...existing.notifications] : [],
    usedIdempotencyKeys: { ...(existing?.usedIdempotencyKeys || {}) },
  };

  let seededConfigs = 0;
  for (const appId of UAS_APP_IDS) {
    if (!existing?.configs?.[appId]) {
      state.configs[appId] = createDefaultPlanConfig(appId, nowUtc);
      seededConfigs++;
    }
  }

  let seededSubscriptions = 0;
  const allSeeds = [...DEFAULT_M2_HOTELS_ORGS, ...additionalSeedOrgs];
  for (const seed of allSeeds) {
    const adapter = UAS_APP_ADAPTERS[seed.appId];
    const resolved = adapter.resolveOrganization({ orgId: seed.orgId, orgName: seed.orgName });
    const id = makeSubscriptionId(seed.appId, resolved.orgId);
    if (!state.subscriptions[id]) {
      const created = createOrgSubscriptionRecord(
        { appId: seed.appId, orgId: resolved.orgId, orgName: resolved.orgName, registeredAt: seed.registeredAt },
        nowUtc
      );
      state.subscriptions[id] = created;
      state.history.push({
        id: `hist-seed-${id}`,
        appId: seed.appId,
        appName: adapter.appName,
        orgId: resolved.orgId,
        orgName: resolved.orgName,
        subscriptionId: id,
        action: 'ORG_REGISTERED',
        renewalRule: null,
        previousStartDate: null,
        previousExpiryDate: null,
        newStartDate: null,
        newExpiryDate: null,
        amount: null,
        currency: null,
        paymentRequestId: null,
        idempotencyKey: `seed:${id}`,
        actorId: 'system_migration',
        actorRole: 'system',
        reason: 'Initial 15-day registration period provisioned by UAS schema migration v1',
        createdAt: nowUtc,
      });
      seededSubscriptions++;
    }
  }

  return {
    state,
    report: {
      previousVersion,
      currentVersion: UAS_SCHEMA_VERSION,
      seededConfigs,
      seededSubscriptions,
      migratedAt: nowUtc,
    },
  };
}
