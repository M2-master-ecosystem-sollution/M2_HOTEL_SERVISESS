import { ManagerAccount, ManagerPermission, PortalType, UserRole } from '../types';

export const PBKDF2_ITERATIONS = 120000;
export const MAX_FAILED_LOGIN_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes
export const DEFAULT_ROLE_PASSWORD = '12345';
export const SUPER_ADMIN_PASSWORD_STORAGE_KEY = 'm2_super_admin_password_v1';

export interface StoredSuperAdminPassword {
  passwordHash: string;
  passwordSalt: string;
  passwordAlgo: 'PBKDF2-SHA256';
  passwordIterations: number;
  updatedAt: string;
}

export function getStoredSuperAdminPassword(): StoredSuperAdminPassword | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(SUPER_ADMIN_PASSWORD_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSuperAdminPassword>;
    if (
      typeof parsed.passwordHash === 'string' &&
      typeof parsed.passwordSalt === 'string' &&
      parsed.passwordAlgo === 'PBKDF2-SHA256' &&
      typeof parsed.passwordIterations === 'number'
    ) {
      return {
        passwordHash: parsed.passwordHash,
        passwordSalt: parsed.passwordSalt,
        passwordAlgo: 'PBKDF2-SHA256',
        passwordIterations: parsed.passwordIterations,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString()
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSuperAdminPassword(record: StoredSuperAdminPassword): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(SUPER_ADMIN_PASSWORD_STORAGE_KEY, JSON.stringify(record));
}

/**
 * Official 4-role canonical mapping for M2 Hotel Services.
 */
export const OFFICIAL_ROLES = ['USER', 'RECEPTION', 'MANAGER', 'SUPER_ADMIN'] as const;
export type OfficialRole = (typeof OFFICIAL_ROLES)[number];

export function toOfficialRole(role: UserRole): OfficialRole {
  switch (role) {
    case 'admin':
      return 'SUPER_ADMIN';
    case 'manager':
      return 'MANAGER';
    case 'reception':
      return 'RECEPTION';
    default:
      return 'USER';
  }
}

export function portalToUserRole(portal: PortalType): UserRole {
  switch (portal) {
    case 'super_admin':
      return 'admin';
    case 'manager':
      return 'manager';
    case 'reception':
      return 'reception';
    default:
      return 'guest';
  }
}

export function userRoleToPortal(role: UserRole): PortalType {
  switch (role) {
    case 'admin':
      return 'super_admin';
    case 'manager':
      return 'manager';
    case 'reception':
      return 'reception';
    default:
      return 'user';
  }
}

/**
 * Strict RBAC Permission Matrix enforcing Manager operational authority
 * without weakening Super Admin global ownership.
 */
const ROLE_PERMISSIONS: Record<UserRole, ReadonlySet<ManagerPermission>> = {
  admin: new Set<ManagerPermission>([
    'manage_hotel_ops',
    'supervise_reception',
    'view_branch_financials',
    'monitor_bookings',
    'manage_housekeeping',
    'manage_dining_spa_services',
    'view_branch_reports',
    'view_branch_analytics',
    'manage_super_admins',
    'manage_managers',
    'change_global_config',
    'change_auth_architecture',
    'assign_super_admin',
    'modify_security_settings',
    'access_other_branch',
    'manage_global_modules'
  ]),
  manager: new Set<ManagerPermission>([
    'manage_hotel_ops',
    'supervise_reception',
    'view_branch_financials',
    'monitor_bookings',
    'manage_housekeeping',
    'manage_dining_spa_services',
    'view_branch_reports',
    'view_branch_analytics'
  ]),
  reception: new Set<ManagerPermission>([
    'monitor_bookings',
    'manage_housekeeping',
    'manage_dining_spa_services'
  ]),
  guest: new Set<ManagerPermission>([])
};

export function hasPermission(role: UserRole, permission: ManagerPermission): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

export const MANAGER_PERMISSION_SUMMARY: Array<{
  permission: ManagerPermission;
  label: string;
  allowed: boolean;
}> = [
  { permission: 'manage_hotel_ops', label: 'Manage assigned hotel operations', allowed: true },
  { permission: 'supervise_reception', label: 'Supervise Reception staff & attendance', allowed: true },
  { permission: 'view_branch_financials', label: 'View assigned hotel financial reports', allowed: true },
  { permission: 'monitor_bookings', label: 'Monitor bookings & room availability', allowed: true },
  { permission: 'manage_housekeeping', label: 'Manage housekeeping & maintenance tasks', allowed: true },
  { permission: 'manage_dining_spa_services', label: 'Manage dining, spa & hotel services', allowed: true },
  { permission: 'view_branch_reports', label: 'Generate operational & revenue reports', allowed: true },
  { permission: 'view_branch_analytics', label: 'View branch operational analytics', allowed: true },
  { permission: 'manage_super_admins', label: 'Create or modify Super Admin accounts', allowed: false },
  { permission: 'manage_managers', label: 'Create, suspend, or reset Manager accounts', allowed: false },
  { permission: 'change_global_config', label: 'Change global application configuration', allowed: false },
  { permission: 'change_auth_architecture', label: 'Change authentication architecture', allowed: false },
  { permission: 'assign_super_admin', label: 'Assign Super Admin privileges', allowed: false },
  { permission: 'modify_security_settings', label: 'Modify global security settings', allowed: false },
  { permission: 'access_other_branch', label: "Access another hotel branch's private data", allowed: false },
  { permission: 'manage_global_modules', label: 'Change application-wide modules or ownership', allowed: false }
];

function getCrypto(): Crypto {
  if (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.subtle) {
    return globalThis.crypto;
  }
  throw new Error('Web Crypto API is unavailable in this environment.');
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function getBranchCodePrefix(branch: string): string {
  const lower = branch.toLowerCase();
  if (lower.includes('lagos') || lower.includes('victoria')) return 'LAG';
  if (lower.includes('abuja') || lower.includes('diplomatic')) return 'ABJ';
  if (lower.includes('port') || lower.includes('waterfront')) return 'PHC';
  if (lower.includes('ikeja')) return 'IKJ';
  if (lower.includes('kano')) return 'KAN';
  if (lower.includes('lekki')) return 'LEK';
  const alpha = branch.replace(/[^a-zA-Z]/g, '').toUpperCase();
  return (alpha.slice(0, 3) || 'HQX').padEnd(3, 'X');
}

/**
 * Generates a unique, cryptographically randomized M2-prefixed Manager UID.
 * Format: M2-MGR-<BRANCH>-<6 ALPHANUMERIC>
 */
export function generateManagerUid(branch: string, existingUids: string[]): string {
  const existingSet = new Set(existingUids.map(u => u.trim().toUpperCase()));
  const prefix = getBranchCodePrefix(branch);
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const cryptoObj = getCrypto();

  for (let attempt = 0; attempt < 100; attempt++) {
    const randBytes = new Uint8Array(6);
    cryptoObj.getRandomValues(randBytes);
    let suffix = '';
    for (let i = 0; i < randBytes.length; i++) {
      suffix += alphabet[randBytes[i] % alphabet.length];
    }
    const candidate = `M2-MGR-${prefix}-${suffix}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
  }

  // Fallback with timestamp entropy
  return `M2-MGR-${prefix}-${Date.now().toString(36).toUpperCase().slice(-6)}`;
}

/**
 * Generates a cryptographically strong temporary password (guaranteed upper, lower, digit, symbol).
 * Excludes ambiguous characters like 0/O and 1/l/I for clean credential delivery.
 */
export function generateTemporaryPassword(length = 14): string {
  const safeLen = Math.max(12, Math.min(32, length));
  const uppers = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lowers = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%&*?-_+=';
  const all = uppers + lowers + digits + symbols;

  const cryptoObj = getCrypto();
  const pick = (pool: string): string => {
    const buf = new Uint32Array(1);
    cryptoObj.getRandomValues(buf);
    return pool[buf[0] % pool.length];
  };

  const chars: string[] = [pick(uppers), pick(lowers), pick(digits), pick(symbols)];
  while (chars.length < safeLen) {
    chars.push(pick(all));
  }

  // Fisher-Yates shuffle using CSPRNG
  for (let i = chars.length - 1; i > 0; i--) {
    const buf = new Uint32Array(1);
    cryptoObj.getRandomValues(buf);
    const j = buf[0] % (i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join('');
}

export function validatePasswordStrength(password: string): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  if (password.length < 8) errors.push('At least 8 characters required');
  if (!/[A-Z]/.test(password)) errors.push('Include an uppercase letter (A-Z)');
  if (!/[a-z]/.test(password)) errors.push('Include a lowercase letter (a-z)');
  if (!/[0-9]/.test(password)) errors.push('Include a number (0-9)');
  if (!/[^A-Za-z0-9]/.test(password)) errors.push('Include a special symbol (!@#$%...)');
  return { valid: errors.length === 0, errors };
}

/**
 * Hashes a password with salted PBKDF2-SHA256 using Web Crypto API.
 * Plaintext passwords are never stored or returned.
 */
export async function hashPasswordPBKDF2(
  password: string,
  saltHex?: string,
  iterations = PBKDF2_ITERATIONS
): Promise<{
  hash: string;
  salt: string;
  algo: 'PBKDF2-SHA256';
  iterations: number;
}> {
  const cryptoObj = getCrypto();
  const encoder = new TextEncoder();

  const saltBytes = saltHex
    ? hexToBytes(saltHex)
    : (() => {
        const buf = new Uint8Array(16);
        cryptoObj.getRandomValues(buf);
        return buf;
      })();

  const baseKey = await cryptoObj.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const saltBuffer = new ArrayBuffer(saltBytes.byteLength);
  new Uint8Array(saltBuffer).set(saltBytes);

  const derivedBits = await cryptoObj.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBuffer,
      iterations,
      hash: 'SHA-256'
    },
    baseKey,
    256
  );

  return {
    hash: bytesToHex(new Uint8Array(derivedBits)),
    salt: bytesToHex(saltBytes),
    algo: 'PBKDF2-SHA256',
    iterations
  };
}

/**
 * Verifies a candidate password against a stored PBKDF2-SHA256 hash using constant-time comparison.
 */
export async function verifyPasswordPBKDF2(
  password: string,
  storedHash: string,
  saltHex: string,
  iterations = PBKDF2_ITERATIONS
): Promise<boolean> {
  if (!password || !storedHash || !saltHex) return false;
  const computed = await hashPasswordPBKDF2(password, saltHex, iterations);
  return constantTimeEqualHex(computed.hash, storedHash.toLowerCase());
}

export function checkAccountLockout(account: Pick<ManagerAccount, 'lockedUntil'>): {
  locked: boolean;
  remainingMinutes: number;
} {
  if (!account.lockedUntil) return { locked: false, remainingMinutes: 0 };
  const unlockMs = Date.parse(account.lockedUntil);
  if (!Number.isFinite(unlockMs)) return { locked: false, remainingMinutes: 0 };
  const diff = unlockMs - Date.now();
  if (diff <= 0) return { locked: false, remainingMinutes: 0 };
  return { locked: true, remainingMinutes: Math.max(1, Math.ceil(diff / 60000)) };
}

export function isManagerUidFormat(uid: string): boolean {
  return /^M2-MGR-[A-Z0-9_-]{3,40}$/.test(uid.trim().toUpperCase());
}

/**
 * Generates a unique, cryptographically randomized M2-prefixed Reception Staff UID.
 * Format: M2-REC-<BRANCH>-<6 ALPHANUMERIC>
 */
export function generateReceptionUid(branch: string, existingUids: string[]): string {
  const existingSet = new Set(existingUids.map(u => u.trim().toUpperCase()));
  const prefix = getBranchCodePrefix(branch);
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const cryptoObj = getCrypto();

  for (let attempt = 0; attempt < 100; attempt++) {
    const randBytes = new Uint8Array(6);
    cryptoObj.getRandomValues(randBytes);
    let suffix = '';
    for (let i = 0; i < randBytes.length; i++) {
      suffix += alphabet[randBytes[i] % alphabet.length];
    }
    const candidate = `M2-REC-${prefix}-${suffix}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
  }

  return `M2-REC-${prefix}-${Date.now().toString(36).toUpperCase().slice(-6)}`;
}

export function isReceptionUidFormat(uid: string): boolean {
  return /^M2-REC-[A-Z0-9_-]{3,40}$/.test(uid.trim().toUpperCase());
}

