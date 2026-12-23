import QRCode from 'qrcode';

export async function generateQrDataUrl(qrPayload: string): Promise<string> {
  return QRCode.toDataURL(qrPayload, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 420,
    color: {
      dark: '#1F0B0E',
      light: '#FFF8ED',
    },
  });
}

export function extractQrToken(rawInput: string): string | null {
  const trimmed = rawInput.trim();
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
    // Ignore non-URL payloads
  }

  if (/^[a-f0-9]{64}$/i.test(trimmed)) {
    return trimmed.toLowerCase();
  }

  return null;
}

export function isValidQrPayload(rawInput: string): boolean {
  return extractQrToken(rawInput) !== null;
}
