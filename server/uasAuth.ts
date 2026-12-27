import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { UasAppId } from '../src/uas/types';

export const BOOTSTRAPPED_SUPER_ADMIN_EMAIL = 'm2premium.bus@gmail.com';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

export type UasSessionRole = 'SUPER_ADMIN' | 'manager' | 'reception' | 'user';

export interface UasVerifiedSession {
  sub: string;
  actorId: string;
  actorName: string;
  email?: string;
  role: UasSessionRole;
  appId: UasAppId;
  orgId: string | null;
  orgName: string | null;
  authMode: 'firebase_verified' | 'm2_portal_scoped';
  iat: number;
  exp: number;
}

export interface FirebaseVerifiedIdentity {
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName?: string;
}

export type FirebaseTokenVerifier = (idToken: string) => Promise<FirebaseVerifiedIdentity | null>;

function readFirebaseWebApiKey(): string | null {
  if (process.env.FIREBASE_WEB_API_KEY) {
    return process.env.FIREBASE_WEB_API_KEY.trim();
  }
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { apiKey?: string };
      return parsed.apiKey || null;
    }
  } catch {
    // ignore missing config
  }
  return null;
}

/**
 * Verifies a Firebase ID token directly against Google Identity Toolkit REST API
 * using the project's public web API key (no firebase-admin service account required).
 */
export async function defaultVerifyFirebaseIdToken(
  idToken: string
): Promise<FirebaseVerifiedIdentity | null> {
  const token = String(idToken || '').trim();
  if (!token || token.length < 20) return null;
  const apiKey = readFirebaseWebApiKey();
  if (!apiKey) return null;

  const url = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: token }),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as {
    users?: Array<{
      localId?: string;
      email?: string;
      emailVerified?: boolean;
      displayName?: string;
    }>;
  };
  const user = data.users?.[0];
  if (!user?.localId || !user?.email) return null;

  return {
    uid: user.localId,
    email: user.email.toLowerCase(),
    emailVerified: user.emailVerified === true,
    displayName: user.displayName,
  };
}

export class UasTokenManager {
  private readonly secret: Buffer;

  constructor(secretInput?: string) {
    const configured = (secretInput || process.env.UAS_SESSION_SECRET || '').trim();
    if (configured) {
      this.secret = Buffer.from(configured, 'utf8');
      return;
    }
    try {
      const dataDir = path.resolve(process.cwd(), '.data');
      const secretPath = path.join(dataDir, '.uas-session-secret');
      fs.mkdirSync(dataDir, { recursive: true, mode: 0o700 });
      if (fs.existsSync(secretPath)) {
        const stored = fs.readFileSync(secretPath, 'utf8').trim();
        if (stored.length >= 32) {
          this.secret = Buffer.from(stored, 'hex');
          return;
        }
      }
      const generated = crypto.randomBytes(32);
      fs.writeFileSync(secretPath, generated.toString('hex'), { encoding: 'utf8', mode: 0o600 });
      this.secret = generated;
    } catch {
      this.secret = crypto.randomBytes(32);
    }
  }

  public sign(payload: Omit<UasVerifiedSession, 'iat' | 'exp'>, ttlMs = SESSION_TTL_MS): {
    token: string;
    expiresAt: string;
  } {
    const now = Date.now();
    const session: UasVerifiedSession = {
      ...payload,
      iat: now,
      exp: now + ttlMs,
    };
    const encoded = Buffer.from(JSON.stringify(session), 'utf8').toString('base64url');
    const signature = crypto
      .createHmac('sha256', this.secret)
      .update(encoded)
      .digest('base64url');
    return {
      token: `${encoded}.${signature}`,
      expiresAt: new Date(session.exp).toISOString(),
    };
  }

  public verify(token: string | null | undefined): UasVerifiedSession | null {
    if (!token || typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, providedSig] = parts;
    if (!encoded || !providedSig) return null;

    const expectedSig = crypto
      .createHmac('sha256', this.secret)
      .update(encoded)
      .digest('base64url');

    const providedBuf = Buffer.from(providedSig, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (providedBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

    try {
      const parsed = JSON.parse(
        Buffer.from(encoded, 'base64url').toString('utf8')
      ) as UasVerifiedSession;
      if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
        return null;
      }
      if (!parsed.actorId || !parsed.role || !parsed.appId) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }
}

export function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader || typeof authHeader !== 'string') return null;
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  return match ? match[1].trim() : null;
}
