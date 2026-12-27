import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { MigrationReport, SeedOrgInput, runUasMigrations } from '../src/uas/storageSchema';
import { UasDatabaseState, UasReceiptMimeType } from '../src/uas/types';

export const MAX_RECEIPT_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_MIME_EXT: Record<UasReceiptMimeType, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

/**
 * Verifies actual file magic bytes match the declared MIME type.
 */
export function verifyReceiptMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (!buffer || buffer.length < 12) return false;
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (mimeType === 'application/pdf') {
    return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  return false;
}

export function isAllowedReceiptMime(mimeType: string): mimeType is UasReceiptMimeType {
  return Object.prototype.hasOwnProperty.call(ALLOWED_MIME_EXT, mimeType);
}

export function sanitizeReceiptFileName(originalName: string): string {
  const base = path.basename(String(originalName || 'receipt'));
  const cleaned = base.replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^\.+/, '');
  return (cleaned || 'receipt').slice(0, 120);
}

export interface UasStoreOptions {
  dataDir?: string;
}

export class UasStore {
  public readonly dataDir: string;
  public readonly dbFilePath: string;
  public readonly receiptsDir: string;
  private lockChain: Promise<void> = Promise.resolve();

  constructor(options: UasStoreOptions = {}) {
    this.dataDir = path.resolve(options.dataDir || path.join(process.cwd(), '.data'));
    this.dbFilePath = path.join(this.dataDir, 'uas-db.json');
    this.receiptsDir = path.join(this.dataDir, 'uas-receipts');
    this.ensureDirs();
  }

  private ensureDirs(): void {
    fs.mkdirSync(this.dataDir, { recursive: true, mode: 0o700 });
    fs.mkdirSync(this.receiptsDir, { recursive: true, mode: 0o700 });
  }

  /**
   * Serializes state mutations inside this process to guarantee atomic
   * duplicate-approval and idempotent renewal protection.
   */
  public async withLock<T>(fn: () => Promise<T> | T): Promise<T> {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const prev = this.lockChain;
    this.lockChain = prev.then(() => gate);
    await prev;
    try {
      return await fn();
    } finally {
      release();
    }
  }

  public readState(): UasDatabaseState {
    this.ensureDirs();
    if (!fs.existsSync(this.dbFilePath)) {
      const { state } = runUasMigrations(null);
      this.writeState(state);
      return state;
    }
    const raw = fs.readFileSync(this.dbFilePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<UasDatabaseState>;
    if (!parsed.schemaVersion || parsed.schemaVersion < 1) {
      const { state } = runUasMigrations(parsed);
      this.writeState(state);
      return state;
    }
    return parsed as UasDatabaseState;
  }

  public writeState(state: UasDatabaseState): void {
    this.ensureDirs();
    const tmpPath = path.join(
      this.dataDir,
      `uas-db.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`
    );
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmpPath, this.dbFilePath);
  }

  public async migrate(
    nowUtc: string = new Date().toISOString(),
    additionalSeedOrgs: SeedOrgInput[] = []
  ): Promise<MigrationReport> {
    return this.withLock(() => {
      this.ensureDirs();
      let existing: Partial<UasDatabaseState> | null = null;
      if (fs.existsSync(this.dbFilePath)) {
        existing = JSON.parse(fs.readFileSync(this.dbFilePath, 'utf8')) as Partial<UasDatabaseState>;
      }
      const { state, report } = runUasMigrations(existing, nowUtc, additionalSeedOrgs);
      this.writeState(state);
      return report;
    });
  }

  /**
   * Resolves a receipt file safely inside `this.receiptsDir` preventing path traversal.
   */
  public resolveReceiptPath(storedFileName: string): string {
    const safeName = path.basename(storedFileName);
    if (!safeName || safeName !== storedFileName || safeName.includes('..') || safeName.includes('\0')) {
      throw new Error('Invalid receipt storage path.');
    }
    const resolvedDir = path.resolve(this.receiptsDir);
    const resolvedFile = path.resolve(resolvedDir, safeName);
    if (!resolvedFile.startsWith(resolvedDir + path.sep)) {
      throw new Error('Receipt path escapes storage directory.');
    }
    return resolvedFile;
  }

  public saveReceiptBinary(params: {
    receiptId: string;
    mimeType: string;
    dataBase64: string;
  }): { storedFileName: string; sizeBytes: number; sha256: string; mimeType: UasReceiptMimeType } {
    if (!isAllowedReceiptMime(params.mimeType)) {
      throw new Error('Unsupported receipt file type. Only PNG, JPEG, WebP, and PDF are allowed.');
    }
    const rawBase64 = String(params.dataBase64 || '').trim();
    if (!rawBase64) {
      throw new Error('Receipt file content is required.');
    }
    const buffer = Buffer.from(rawBase64, 'base64');
    if (buffer.length === 0) {
      throw new Error('Receipt file is empty.');
    }
    if (buffer.length > MAX_RECEIPT_BYTES) {
      throw new Error('Receipt file exceeds the 5 MB limit.');
    }
    if (!verifyReceiptMagicBytes(buffer, params.mimeType)) {
      throw new Error('Receipt file content does not match the declared file type.');
    }

    const ext = ALLOWED_MIME_EXT[params.mimeType];
    const safeReceiptId = params.receiptId.replace(/[^a-zA-Z0-9_-]/g, '');
    const storedFileName = `${safeReceiptId}${ext}`;
    const targetPath = this.resolveReceiptPath(storedFileName);
    this.ensureDirs();
    fs.writeFileSync(targetPath, buffer, { mode: 0o600 });

    const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
    return {
      storedFileName,
      sizeBytes: buffer.length,
      sha256,
      mimeType: params.mimeType,
    };
  }

  public readReceiptBinary(storedFileName: string): Buffer {
    const targetPath = this.resolveReceiptPath(storedFileName);
    if (!fs.existsSync(targetPath)) {
      throw new Error('Receipt file not found.');
    }
    return fs.readFileSync(targetPath);
  }
}
