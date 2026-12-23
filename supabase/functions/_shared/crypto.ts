const UNAMBIGUOUS_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateSecureToken(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

export async function sha256Hex(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return bytesToHex(new Uint8Array(digest));
}

export async function hashRecoveryPin(
  pin: string,
  providedSalt?: string
): Promise<{ salt: string; hash: string }> {
  const salt = providedSalt ?? generateSecureToken(16);
  const hash = await sha256Hex(`${salt}:${pin.trim()}`);
  return { salt, hash };
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function generateRegistrationCode(prefix: string): string {
  const randomBytes = new Uint8Array(6);
  crypto.getRandomValues(randomBytes);
  let suffix = '';
  for (let i = 0; i < randomBytes.length; i += 1) {
    suffix += UNAMBIGUOUS_ALPHABET[randomBytes[i] % UNAMBIGUOUS_ALPHABET.length];
  }
  return `${prefix.trim().toUpperCase()}-${suffix}`;
}

export function buildQrPayload(rawToken: string): string {
  return `SSNP1:${rawToken}`;
}

export function extractTokenFromQrPayload(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('SSNP1:')) {
    const token = trimmed.slice(6).trim();
    return /^[a-f0-9]{64}$/i.test(token) ? token.toLowerCase() : null;
  }

  try {
    const url = new URL(trimmed);
    const paramToken = url.searchParams.get('t') || url.searchParams.get('token');
    if (paramToken && /^[a-f0-9]{64}$/i.test(paramToken.trim())) {
      return paramToken.trim().toLowerCase();
    }
  } catch {
    // Not a URL; continue check
  }

  if (/^[a-f0-9]{64}$/i.test(trimmed)) {
    return trimmed.toLowerCase();
  }

  return null;
}

export async function getClientIpHash(req: Request): Promise<string> {
  const forwarded = req.headers.get('x-forwarded-for');
  const rawIp =
    (forwarded ? forwarded.split(',')[0].trim() : '') ||
    req.headers.get('cf-connecting-ip') ||
    req.headers.get('x-real-ip') ||
    'unknown-ip';
  return sha256Hex(`ip:${rawIp}`);
}
