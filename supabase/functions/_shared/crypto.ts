const UNAMBIGUOUS_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function sha256Hex(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return bytesToHex(new Uint8Array(digest));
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

export async function getClientIpHash(req: Request): Promise<string> {
  const forwarded = req.headers.get('x-forwarded-for');
  const rawIp =
    (forwarded ? forwarded.split(',')[0].trim() : '') ||
    req.headers.get('cf-connecting-ip') ||
    req.headers.get('x-real-ip') ||
    'unknown-ip';
  return sha256Hex(`ip:${rawIp}`);
}
