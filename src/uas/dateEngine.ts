import {
  UasBadgeTone,
  UasComputedAccess,
  UasOrganizationSubscription,
  UasRenewalRule,
  UasSubscriptionStatus,
} from './types';

export const UAS_ANNUAL_MONTHS = 12;
export const UAS_REGISTRATION_PERIOD_DAYS = 15;
export const UAS_GRACE_PERIOD_DAYS = 15;
export const UAS_EXPIRY_WARNING_DAYS = 14;
export const UAS_GRACE_WARNING_DAYS = 5;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Ensures an ISO timestamp is parsed strictly as UTC.
 */
export function parseUtcDate(input: string | Date): Date {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) {
      throw new Error('Invalid UTC Date instance');
    }
    return new Date(input.getTime());
  }
  const trimmed = String(input).trim();
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (dateOnlyMatch) {
    const [, y, m, d] = dateOnlyMatch;
    return new Date(Date.UTC(Number(y), Number(m) - 1, Number(d), 0, 0, 0, 0));
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid UTC date string: ${trimmed}`);
  }
  return parsed;
}

export function toUtcIso(input: string | Date): string {
  return parseUtcDate(input).toISOString();
}

/**
 * Returns the number of days in a given UTC month (month is 0-indexed: 0=Jan..11=Dec).
 */
export function daysInUtcMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

/**
 * Adds calendar months strictly in UTC, clamping day-of-month if target month is shorter
 * (e.g., 2024-02-29 + 12 months => 2025-02-28; 2025-01-31 + 12 months => 2026-01-31).
 */
export function addCalendarMonthsUTC(isoDate: string | Date, months: number): string {
  if (!Number.isInteger(months) || months < 0) {
    throw new Error(`months must be a non-negative integer, received ${months}`);
  }
  const d = parseUtcDate(isoDate);
  const year = d.getUTCFullYear();
  const month = d.getUTCMonth();
  const day = d.getUTCDate();
  const hours = d.getUTCHours();
  const minutes = d.getUTCMinutes();
  const seconds = d.getUTCSeconds();
  const ms = d.getUTCMilliseconds();

  const totalMonths = year * 12 + month + months;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = totalMonths % 12;
  const maxDay = daysInUtcMonth(targetYear, targetMonth);
  const targetDay = Math.min(day, maxDay);

  return new Date(Date.UTC(targetYear, targetMonth, targetDay, hours, minutes, seconds, ms)).toISOString();
}

/**
 * Adds calendar days strictly in UTC.
 */
export function addCalendarDaysUTC(isoDate: string | Date, days: number): string {
  const d = parseUtcDate(isoDate);
  return new Date(
    Date.UTC(
      d.getUTCFullYear(),
      d.getUTCMonth(),
      d.getUTCDate() + days,
      d.getUTCHours(),
      d.getUTCMinutes(),
      d.getUTCSeconds(),
      d.getUTCMilliseconds()
    )
  ).toISOString();
}

/**
 * Remaining calendar days until target timestamp (ceiling for positive deltas, 0 if elapsed).
 */
export function remainingDaysUTC(fromIso: string | Date, toIso: string | Date): number {
  const fromMs = parseUtcDate(fromIso).getTime();
  const toMs = parseUtcDate(toIso).getTime();
  const diffMs = toMs - fromMs;
  if (diffMs <= 0) return 0;
  return Math.ceil(diffMs / MS_PER_DAY);
}

export interface ComputedRenewalTerm {
  renewalRule: UasRenewalRule;
  newStartDate: string;
  newExpiryDate: string;
  newGracePeriodEndsAt: string;
}

/**
 * Authoritative renewal date calculator (all UTC calendar months):
 * 1. Initial activation (no prior expiryDate): start = nowUtc, expiry = nowUtc + 12 months.
 * 2. Early renewal (nowUtc < expiryDate): extend from existing expiryDate (+12 months).
 * 3. Grace-period renewal (expiryDate <= nowUtc < expiryDate + 15 days): extend from previous expiryDate (+12 months).
 * 4. Post-grace renewal (nowUtc >= expiryDate + 15 days): start fresh 12 months from nowUtc.
 */
export function computeRenewalDates(
  existingSub: Pick<UasOrganizationSubscription, 'expiryDate' | 'gracePeriodEndsAt'>,
  activationNowUtc: string | Date = new Date().toISOString()
): ComputedRenewalTerm {
  const nowDate = parseUtcDate(activationNowUtc);
  const nowIso = nowDate.toISOString();

  if (!existingSub.expiryDate) {
    const newExpiryDate = addCalendarMonthsUTC(nowIso, UAS_ANNUAL_MONTHS);
    return {
      renewalRule: 'initial_activation',
      newStartDate: nowIso,
      newExpiryDate,
      newGracePeriodEndsAt: addCalendarDaysUTC(newExpiryDate, UAS_GRACE_PERIOD_DAYS),
    };
  }

  const expiryDate = parseUtcDate(existingSub.expiryDate);
  const graceEndIso =
    existingSub.gracePeriodEndsAt || addCalendarDaysUTC(expiryDate, UAS_GRACE_PERIOD_DAYS);
  const graceEndDate = parseUtcDate(graceEndIso);

  if (nowDate.getTime() < expiryDate.getTime()) {
    const newExpiryDate = addCalendarMonthsUTC(expiryDate, UAS_ANNUAL_MONTHS);
    return {
      renewalRule: 'early_renewal',
      newStartDate: expiryDate.toISOString(),
      newExpiryDate,
      newGracePeriodEndsAt: addCalendarDaysUTC(newExpiryDate, UAS_GRACE_PERIOD_DAYS),
    };
  }

  if (nowDate.getTime() < graceEndDate.getTime()) {
    const newExpiryDate = addCalendarMonthsUTC(expiryDate, UAS_ANNUAL_MONTHS);
    return {
      renewalRule: 'grace_renewal',
      newStartDate: expiryDate.toISOString(),
      newExpiryDate,
      newGracePeriodEndsAt: addCalendarDaysUTC(newExpiryDate, UAS_GRACE_PERIOD_DAYS),
    };
  }

  const newExpiryDate = addCalendarMonthsUTC(nowIso, UAS_ANNUAL_MONTHS);
  return {
    renewalRule: 'post_grace_renewal',
    newStartDate: nowIso,
    newExpiryDate,
    newGracePeriodEndsAt: addCalendarDaysUTC(newExpiryDate, UAS_GRACE_PERIOD_DAYS),
  };
}

export function getStatusLabel(status: UasSubscriptionStatus): string {
  switch (status) {
    case 'active':
      return 'Active';
    case 'expiring_soon':
      return 'Expiring Soon';
    case 'registration_period':
      return 'Registration Period (15-Day)';
    case 'grace_period':
      return 'Grace Period';
    case 'restricted':
      return 'Expired / Restricted';
  }
}

export function getBadgeTone(status: UasSubscriptionStatus): UasBadgeTone {
  switch (status) {
    case 'active':
      return 'green';
    case 'registration_period':
    case 'expiring_soon':
    case 'grace_period':
      return 'amber';
    case 'restricted':
      return 'red';
  }
}

/**
 * Computes live subscription access state strictly from authoritative UTC timestamps.
 */
export function evaluateSubscriptionState(
  sub: UasOrganizationSubscription,
  nowUtc: string | Date = new Date().toISOString()
): UasComputedAccess {
  const nowDate = parseUtcDate(nowUtc);
  const nowMs = nowDate.getTime();
  const registrationEndsIso =
    sub.registrationPeriodEndsAt ||
    addCalendarDaysUTC(sub.registeredAt, UAS_REGISTRATION_PERIOD_DAYS);
  const registrationEndsMs = parseUtcDate(registrationEndsIso).getTime();

  // Case A: Organization has never been activated with a paid annual subscription
  if (!sub.expiryDate) {
    const regDays = remainingDaysUTC(nowDate, registrationEndsIso);
    const inRegistration = nowMs < registrationEndsMs;
    const status: UasSubscriptionStatus = inRegistration ? 'registration_period' : 'restricted';

    return {
      appId: sub.appId,
      orgId: sub.orgId,
      orgName: sub.orgName,
      appName: sub.appName,
      status,
      badgeTone: getBadgeTone(status),
      statusLabel: getStatusLabel(status),
      registeredAt: sub.registeredAt,
      registrationPeriodEndsAt: registrationEndsIso,
      startDate: null,
      expiryDate: null,
      gracePeriodEndsAt: null,
      daysRemaining: regDays,
      registrationDaysRemaining: regDays,
      graceDaysRemaining: 0,
      isRegistrationPeriod: inRegistration,
      isGracePeriod: false,
      isExpiringSoon: false,
      adminRestricted: !inRegistration,
      ordinaryUsersAllowed: true,
      requiresRecoveryPortal: !inRegistration,
      shouldWarnExpiry: inRegistration && regDays <= 5,
      shouldWarnGraceEnding: false,
    };
  }

  // Case B: Organization has a paid annual term (active, expiring_soon, grace_period, or restricted)
  const expiryIso = toUtcIso(sub.expiryDate);
  const expiryMs = parseUtcDate(expiryIso).getTime();
  const graceEndsIso =
    sub.gracePeriodEndsAt || addCalendarDaysUTC(expiryIso, UAS_GRACE_PERIOD_DAYS);
  const graceEndsMs = parseUtcDate(graceEndsIso).getTime();

  if (nowMs < expiryMs) {
    const daysLeft = remainingDaysUTC(nowDate, expiryIso);
    const expiringSoon = daysLeft <= UAS_EXPIRY_WARNING_DAYS;
    const status: UasSubscriptionStatus = expiringSoon ? 'expiring_soon' : 'active';

    return {
      appId: sub.appId,
      orgId: sub.orgId,
      orgName: sub.orgName,
      appName: sub.appName,
      status,
      badgeTone: getBadgeTone(status),
      statusLabel: getStatusLabel(status),
      registeredAt: sub.registeredAt,
      registrationPeriodEndsAt: registrationEndsIso,
      startDate: sub.startDate,
      expiryDate: expiryIso,
      gracePeriodEndsAt: graceEndsIso,
      daysRemaining: daysLeft,
      registrationDaysRemaining: 0,
      graceDaysRemaining: UAS_GRACE_PERIOD_DAYS,
      isRegistrationPeriod: false,
      isGracePeriod: false,
      isExpiringSoon: expiringSoon,
      adminRestricted: false,
      ordinaryUsersAllowed: true,
      requiresRecoveryPortal: false,
      shouldWarnExpiry: expiringSoon,
      shouldWarnGraceEnding: false,
    };
  }

  if (nowMs < graceEndsMs) {
    const graceLeft = remainingDaysUTC(nowDate, graceEndsIso);
    const status: UasSubscriptionStatus = 'grace_period';

    return {
      appId: sub.appId,
      orgId: sub.orgId,
      orgName: sub.orgName,
      appName: sub.appName,
      status,
      badgeTone: getBadgeTone(status),
      statusLabel: getStatusLabel(status),
      registeredAt: sub.registeredAt,
      registrationPeriodEndsAt: registrationEndsIso,
      startDate: sub.startDate,
      expiryDate: expiryIso,
      gracePeriodEndsAt: graceEndsIso,
      daysRemaining: graceLeft,
      registrationDaysRemaining: 0,
      graceDaysRemaining: graceLeft,
      isRegistrationPeriod: false,
      isGracePeriod: true,
      isExpiringSoon: true,
      adminRestricted: false,
      ordinaryUsersAllowed: true,
      requiresRecoveryPortal: false,
      shouldWarnExpiry: true,
      shouldWarnGraceEnding: graceLeft <= UAS_GRACE_WARNING_DAYS,
    };
  }

  const status: UasSubscriptionStatus = 'restricted';
  return {
    appId: sub.appId,
    orgId: sub.orgId,
    orgName: sub.orgName,
    appName: sub.appName,
    status,
    badgeTone: getBadgeTone(status),
    statusLabel: getStatusLabel(status),
    registeredAt: sub.registeredAt,
    registrationPeriodEndsAt: registrationEndsIso,
    startDate: sub.startDate,
    expiryDate: expiryIso,
    gracePeriodEndsAt: graceEndsIso,
    daysRemaining: 0,
    registrationDaysRemaining: 0,
    graceDaysRemaining: 0,
    isRegistrationPeriod: false,
    isGracePeriod: false,
    isExpiringSoon: false,
    adminRestricted: true,
    ordinaryUsersAllowed: true,
    requiresRecoveryPortal: true,
    shouldWarnExpiry: true,
    shouldWarnGraceEnding: false,
  };
}

export function formatUtcDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toISOString().slice(0, 10) + ' UTC';
}

export function makeSubscriptionId(appId: string, orgId: string): string {
  return `${appId}__${orgId}`;
}
