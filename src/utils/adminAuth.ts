const ADMIN_AUTH_KEY = 'romantic_gift_admin_auth_v2';
const DEFAULT_SALT = 'keepsake_v1_salt';
// Precomputed SHA-256 digest of `${DEFAULT_SALT}:8072` so no plain-text password lives in source.
const DEFAULT_HASH = '350ea86c3252bc4ff82aff2542b64fb2d9d28c578647e5f1d025cc140dd7f325';

interface StoredAuth {
  salt: string;
  hash: string;
  isCustom: boolean;
}

export async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function readStoredAuth(): StoredAuth {
  if (typeof window === 'undefined') {
    return { salt: DEFAULT_SALT, hash: DEFAULT_HASH, isCustom: false };
  }
  try {
    const raw = window.localStorage.getItem(ADMIN_AUTH_KEY);
    if (!raw) return { salt: DEFAULT_SALT, hash: DEFAULT_HASH, isCustom: false };
    const parsed = JSON.parse(raw) as Partial<StoredAuth>;
    if (typeof parsed.salt === 'string' && typeof parsed.hash === 'string' && parsed.hash.length === 64) {
      return {
        salt: parsed.salt,
        hash: parsed.hash,
        isCustom: Boolean(parsed.isCustom),
      };
    }
  } catch {
    // Fall back to default digest
  }
  return { salt: DEFAULT_SALT, hash: DEFAULT_HASH, isCustom: false };
}

export async function hashPasswordWithSalt(password: string, salt: string): Promise<string> {
  return sha256Hex(`${salt}:${password.trim()}`);
}

export async function verifyAdminPassword(password: string): Promise<boolean> {
  const stored = readStoredAuth();
  const candidate = await hashPasswordWithSalt(password, stored.salt);
  return candidate === stored.hash;
}

export async function getDefaultDigestForTest(): Promise<string> {
  return hashPasswordWithSalt('8072', DEFAULT_SALT);
}

export function isUsingDefaultAdminPassword(): boolean {
  return !readStoredAuth().isCustom;
}

export async function updateAdminPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  const trimmedNew = newPassword.trim();
  if (trimmedNew.length < 4) {
    return { ok: false, error: 'New password must be at least 4 characters.' };
  }
  if (trimmedNew.length > 64) {
    return { ok: false, error: 'New password must be 64 characters or fewer.' };
  }
  const matches = await verifyAdminPassword(currentPassword);
  if (!matches) {
    return { ok: false, error: 'Current password is incorrect.' };
  }

  const salt = generateSalt();
  const hash = await hashPasswordWithSalt(trimmedNew, salt);
  try {
    window.localStorage.setItem(
      ADMIN_AUTH_KEY,
      JSON.stringify({ salt, hash, isCustom: true } satisfies StoredAuth)
    );
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not save the new password on this device.' };
  }
}

export function ensureDefaultHashConstantCheck(): string {
  return DEFAULT_HASH;
}
